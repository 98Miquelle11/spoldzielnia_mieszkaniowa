package app

import (
	"context"
	"errors"
	"net/http"
	"time"

	"mirmilowo/backend/internal/announcements"
)

func (a *App) listPublishedAnnouncements(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	items, err := a.announcements.ListPublished(ctx)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (a *App) getPublishedAnnouncement(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	item, err := a.announcements.GetPublishedBySlug(ctx, r.PathValue("slug"))
	if errors.Is(err, announcements.ErrNotFound) {
		fail(w, http.StatusNotFound, "Nie znaleziono opublikowanego ogłoszenia.")
		return
	}
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}
