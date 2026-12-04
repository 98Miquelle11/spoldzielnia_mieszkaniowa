package app

import (
	"context"
	"database/sql"
	"errors"
	"mime"
	"net/http"
	"strconv"
	"time"

	"mirmilowo/backend/internal/accounts"
	"mirmilowo/backend/internal/events"
	"mirmilowo/backend/internal/requests"
)

func requestScope(r *http.Request) requests.Scope {
	user, _ := AuthenticatedUser(r)
	return requests.Scope{UserID: user.ID, Admin: user.Role == accounts.RoleAdmin}
}

func (a *App) createResidentRequest(w http.ResponseWriter, r *http.Request) {
	if r.ContentLength > maxRequestBodyBytes {
		fail(w, http.StatusRequestEntityTooLarge, errUploadSize.Error())
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxRequestBodyBytes)
	input, files, err := readRequestUpload(r)
	if err != nil {
		if errors.Is(err, errUploadSize) {
			fail(w, http.StatusRequestEntityTooLarge, errUploadSize.Error())
			return
		}
		fail(w, http.StatusBadRequest, "Nie udało się odczytać wniosku. "+err.Error())
		return
	}
	if fields := validateRequestInput(&input); len(fields) != 0 {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Popraw pola wniosku.", Fields: fields})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	id, err := a.requests.Create(ctx, requestScope(r).UserID, input, files)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	w.Header().Set("Location", "/api/resident/requests/"+strconv.FormatUint(id, 10))
	writeJSON(w, http.StatusCreated, map[string]any{"id": id, "status": requests.Submitted})
}

func (a *App) listRequests(w http.ResponseWriter, r *http.Request) {
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	items, err := a.requests.List(ctx, requestScope(r), options.Limit+1, (options.Page-1)*options.Limit)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	hasMore := len(items) > options.Limit
	if hasMore {
		items = items[:options.Limit]
	}
	page := events.Pagination{Page: options.Page, Limit: options.Limit, HasMore: hasMore}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "pagination": page})
}

func pathRequestID(w http.ResponseWriter, r *http.Request, name string) (uint64, bool) {
	id, err := strconv.ParseUint(r.PathValue(name), 10, 64)
	if err != nil || id == 0 {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator.")
		return 0, false
	}
	return id, true
}

func (a *App) requestError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, sql.ErrNoRows):
		fail(w, http.StatusNotFound, "Nie znaleziono wniosku lub załącznika.")
	case errors.Is(err, requests.ErrTransition):
		failWithCode(w, http.StatusConflict, "invalid_status_transition", "Ta zmiana statusu wniosku jest niedozwolona.")
	default:
		a.dbError(w, r, err)
	}
}

func (a *App) getRequest(w http.ResponseWriter, r *http.Request) {
	id, ok := pathRequestID(w, r, "id")
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	detail, err := a.requests.Get(ctx, requestScope(r), id)
	if err != nil {
		a.requestError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, detail)
}

func (a *App) changeRequestStatus(w http.ResponseWriter, r *http.Request) {
	id, ok := pathRequestID(w, r, "id")
	if !ok {
		return
	}
	var input struct {
		Status requests.Status `json:"status"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	if err := decodeStrictJSON(r.Body, &input); err != nil ||
		(input.Status != requests.InProgress && input.Status != requests.Closed && input.Status != requests.Rejected) {
		fail(w, http.StatusBadRequest, "Wybierz status in_progress, closed albo rejected.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	if err := a.requests.ChangeStatus(ctx, id, requestScope(r).UserID, input.Status); err != nil {
		a.requestError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"id": id, "status": input.Status})
}

func (a *App) downloadRequestAttachment(w http.ResponseWriter, r *http.Request) {
	id, ok := pathRequestID(w, r, "id")
	if !ok {
		return
	}
	attachmentID, ok := pathRequestID(w, r, "attachment_id")
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	file, err := a.requests.GetAttachment(ctx, requestScope(r), id, attachmentID)
	if err != nil {
		a.requestError(w, r, err)
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Type", file.ContentType)
	w.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": file.Filename}))
	w.Header().Set("Content-Length", strconv.Itoa(file.SizeBytes))
	if r.Method != http.MethodHead {
		_, _ = w.Write(file.Payload)
	}
}
