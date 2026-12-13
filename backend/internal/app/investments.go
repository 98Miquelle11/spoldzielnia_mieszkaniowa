package app

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"time"

	"mirmilowo/backend/internal/investments"
)

func investmentID(w http.ResponseWriter, r *http.Request) (int64, bool) {
	id, err := parseEventID(r.PathValue("id"))
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator inwestycji.")
		return 0, false
	}
	return id, true
}

func (a *App) investmentError(w http.ResponseWriter, r *http.Request, err error) {
	if errors.Is(err, investments.ErrNotFound) {
		fail(w, http.StatusNotFound, "Nie znaleziono inwestycji.")
		return
	}
	a.dbError(w, r, err)
}

// investmentStatusFilter akceptuje najwyżej jeden parametr status z poprawną wartością.
func investmentStatusFilter(w http.ResponseWriter, r *http.Request) (investments.Status, bool) {
	values, present := r.URL.Query()["status"]
	if !present {
		return "", true
	}
	if len(values) == 1 {
		switch status := investments.Status(values[0]); status {
		case investments.StatusPlanning, investments.StatusInProgress, investments.StatusCompleted, investments.StatusOnHold:
			return status, true
		}
	}
	fail(w, http.StatusBadRequest, "Nieznany status. Dozwolone: PLANNING, IN_PROGRESS, COMPLETED, ON_HOLD.")
	return "", false
}

func (a *App) listPublishedInvestments(w http.ResponseWriter, r *http.Request) {
	status, ok := investmentStatusFilter(w, r)
	if !ok {
		return
	}
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	items, err := a.investments.ListPublished(ctx, status, options.Limit+1, (options.Page-1)*options.Limit)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeAnnouncementPage(w, items, options)
}

func (a *App) getPublishedInvestment(w http.ResponseWriter, r *http.Request) {
	id, ok := investmentID(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	item, err := a.investments.GetPublished(ctx, id)
	if err != nil {
		a.investmentError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func (a *App) listAdminInvestments(w http.ResponseWriter, r *http.Request) {
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	items, err := a.investments.ListAdmin(ctx, options.Limit+1, (options.Page-1)*options.Limit)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeAnnouncementPage(w, items, options)
}

func (a *App) getAdminInvestment(w http.ResponseWriter, r *http.Request) {
	id, ok := investmentID(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	item, err := a.investments.GetAdmin(ctx, id)
	if err != nil {
		a.investmentError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func decodeInvestment(w http.ResponseWriter, r *http.Request) (investments.Investment, bool) {
	var input investments.Input
	r.Body = http.MaxBytesReader(w, r.Body, 128*1024)
	if err := decodeStrictJSON(r.Body, &input); err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowe dane inwestycji. Daty podaj jako RRRR-MM-DD, a postęp jako liczbę całkowitą.")
		return investments.Investment{}, false
	}
	item, err := input.Normalize()
	if err != nil {
		var fields investments.ValidationErrors
		errors.As(err, &fields)
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Popraw wskazane pola.", Fields: fields})
		return investments.Investment{}, false
	}
	return item, true
}

func (a *App) createInvestment(w http.ResponseWriter, r *http.Request) {
	item, ok := decodeInvestment(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	id, err := a.investments.Create(ctx, item)
	if err != nil {
		a.investmentError(w, r, err)
		return
	}
	w.Header().Set("Location", fmt.Sprintf("/api/admin/investments/%d", id))
	writeJSON(w, http.StatusCreated, map[string]int64{"id": id})
}

func (a *App) updateInvestment(w http.ResponseWriter, r *http.Request) {
	id, ok := investmentID(w, r)
	if !ok {
		return
	}
	item, ok := decodeInvestment(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	if err := a.investments.Update(ctx, id, item); err != nil {
		a.investmentError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *App) setInvestmentPublication(w http.ResponseWriter, r *http.Request) {
	id, ok := investmentID(w, r)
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
	if err := a.investments.SetPublished(ctx, id, *input.Published); err != nil {
		a.investmentError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
