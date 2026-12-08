package app

import (
	"context"
	"errors"
	"net/http"
	"time"
	_ "time/tzdata"

	"mirmilowo/backend/internal/announcements"
	"mirmilowo/backend/internal/events"
)

func announcementTypeFilter(w http.ResponseWriter, r *http.Request) (announcements.Type, bool) {
	values, present := r.URL.Query()["type"]
	if !present {
		return "", true
	}
	if len(values) == 1 {
		kind := announcements.Type(values[0])
		if kind.Valid() {
			return kind, true
		}
	}
	fail(w, http.StatusBadRequest, "Podaj jeden typ ogłoszenia: TENDER albo RENTAL.")
	return "", false
}

func writeAnnouncementPage[T any](w http.ResponseWriter, items []T, options events.PageOptions) {
	more := len(items) > options.Limit
	if more {
		items = items[:options.Limit]
	}
	writeJSON(w, http.StatusOK, struct {
		Items      []T               `json:"items"`
		Pagination events.Pagination `json:"pagination"`
	}{Items: items, Pagination: events.Pagination{Page: options.Page, Limit: options.Limit, HasMore: more}})
}

func (a *App) listPublishedAnnouncements(w http.ResponseWriter, r *http.Request) {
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

	items, err := a.announcements.ListPublished(ctx, kind, options.Limit+1, (options.Page-1)*options.Limit)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeAnnouncementPage(w, items, options)
}

func (a *App) getPublishedAnnouncement(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	item, err := a.announcements.GetPublishedBySlug(ctx, r.PathValue("slug"))
	a.writePublishedAnnouncement(w, r, item, err)
}

func (a *App) getPublishedAnnouncementByID(w http.ResponseWriter, r *http.Request) {
	id, ok := announcementID(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	item, err := a.announcements.GetPublishedByID(ctx, id)
	a.writePublishedAnnouncement(w, r, item, err)
}

func (a *App) writePublishedAnnouncement(w http.ResponseWriter, r *http.Request, item announcements.PublicDetailsDTO, err error) {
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

var calendarLocation, calendarLocationErr = time.LoadLocation("Europe/Warsaw")

func (a *App) listAnnouncementDeadlines(w http.ResponseWriter, r *http.Request) {
	if calendarLocationErr != nil {
		fail(w, http.StatusInternalServerError, "Nie udało się odczytać strefy kalendarza.")
		return
	}
	query := r.URL.Query()
	if len(query["from"]) != 1 || len(query["to"]) != 1 {
		fail(w, http.StatusBadRequest, "Podaj po jednej dacie from i to w formacie RRRR-MM-DD.")
		return
	}
	from, fromErr := time.ParseInLocation(time.DateOnly, query.Get("from"), calendarLocation)
	to, toErr := time.ParseInLocation(time.DateOnly, query.Get("to"), calendarLocation)
	if fromErr != nil || toErr != nil || !from.Before(to) || to.After(from.AddDate(0, 0, 366)) ||
		from.UTC().Year() < 1000 {
		fail(w, http.StatusBadRequest, "Podaj poprawny przedział o długości do 366 dni, z datą from wcześniejszą niż to.")
		return
	}
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	items, err := a.announcements.ListDeadlines(ctx, from, to, options.Limit+1, (options.Page-1)*options.Limit)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeAnnouncementPage(w, items, options)
}
