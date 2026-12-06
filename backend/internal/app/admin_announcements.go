package app

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/go-sql-driver/mysql"

	"mirmilowo/backend/internal/announcements"
)

func announcementID(w http.ResponseWriter, r *http.Request) (int64, bool) {
	id, err := parseEventID(r.PathValue("id"))
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator ogłoszenia.")
		return 0, false
	}
	return id, true
}

func (a *App) listAdminAnnouncements(w http.ResponseWriter, r *http.Request) {
	kind, ok := announcementTypeFilter(w, r)
	if !ok {
		return
	}
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	items, err := a.announcements.ListAdmin(ctx, kind, options.Limit+1, (options.Page-1)*options.Limit)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeAnnouncementPage(w, items, options)
}

func (a *App) getAdminAnnouncement(w http.ResponseWriter, r *http.Request) {
	id, ok := announcementID(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	item, err := a.announcements.GetAdmin(ctx, id)
	if err != nil {
		a.announcementError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func decodeAnnouncement(w http.ResponseWriter, r *http.Request) (announcements.Announcement, bool) {
	var input announcements.Input
	r.Body = http.MaxBytesReader(w, r.Body, 2*1024*1024)
	if err := decodeStrictJSON(r.Body, &input); err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowe dane ogłoszenia. Termin musi mieć format RFC 3339.")
		return announcements.Announcement{}, false
	}
	item, err := input.Normalize()
	if err != nil {
		var fields announcements.ValidationErrors
		errors.As(err, &fields)
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Popraw wskazane pola.", Fields: fields})
		return announcements.Announcement{}, false
	}
	return item, true
}

func (a *App) createAnnouncement(w http.ResponseWriter, r *http.Request) {
	item, ok := decodeAnnouncement(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	id, err := a.announcements.Create(ctx, item)
	if err != nil {
		a.announcementError(w, r, err)
		return
	}
	w.Header().Set("Location", fmt.Sprintf("/api/admin/announcements/%d", id))
	writeJSON(w, http.StatusCreated, map[string]int64{"id": id})
}

func (a *App) updateAnnouncement(w http.ResponseWriter, r *http.Request) {
	id, ok := announcementID(w, r)
	if !ok {
		return
	}
	item, ok := decodeAnnouncement(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	if err := a.announcements.Update(ctx, id, item); err != nil {
		a.announcementError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *App) setAnnouncementPublication(w http.ResponseWriter, r *http.Request) {
	id, ok := announcementID(w, r)
	if !ok {
		return
	}
	var input struct {
		Published *bool `json:"published"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 1024)
	if err := decodeStrictJSON(r.Body, &input); err != nil || input.Published == nil {
		fail(w, http.StatusBadRequest, "Podaj pole published jako true lub false.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	if err := a.announcements.SetPublished(ctx, id, *input.Published); err != nil {
		a.announcementError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *App) announcementError(w http.ResponseWriter, r *http.Request, err error) {
	var mysqlErr *mysql.MySQLError
	switch {
	case errors.Is(err, announcements.ErrNotFound):
		fail(w, http.StatusNotFound, "Nie znaleziono ogłoszenia.")
	case errors.As(err, &mysqlErr) && mysqlErr.Number == 1062:
		writeJSON(w, http.StatusConflict, errorResponse{
			Error: "Ten adres jest już zajęty.", Code: "announcement_slug_in_use",
			Fields: map[string]string{"slug": "Wybierz inny adres ogłoszenia."},
		})
	default:
		a.dbError(w, r, err)
	}
}
