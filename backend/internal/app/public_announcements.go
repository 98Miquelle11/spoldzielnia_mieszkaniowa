package app

import (
	"context"
	"errors"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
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

func announcementPublicFilters(w http.ResponseWriter, r *http.Request) (announcements.PublicFilters, bool) {
	query := r.URL.Query()
	var filters announcements.PublicFilters
	if raw, present, valid := oneAnnouncementFilter(query, "type"); !valid {
		fail(w, http.StatusBadRequest, "Podaj jeden typ ogłoszenia: TENDER albo RENTAL.")
		return filters, false
	} else if present {
		filters.Type = announcements.Type(raw)
		if !filters.Type.Valid() {
			fail(w, http.StatusBadRequest, "Podaj jeden typ ogłoszenia: TENDER albo RENTAL.")
			return filters, false
		}
	}
	if raw, present, valid := oneAnnouncementFilter(query, "procedure_status"); !valid {
		fail(w, http.StatusBadRequest, "Podaj jeden prawidłowy status postępowania.")
		return filters, false
	} else if present {
		filters.ProcedureStatus = announcements.ProcedureStatus(raw)
		if !filters.ProcedureStatus.Valid() || filters.Type == announcements.TypeRental {
			fail(w, http.StatusBadRequest, "Status postępowania można filtrować wyłącznie dla przetargów.")
			return filters, false
		}
	}
	if raw, present, valid := oneAnnouncementFilter(query, "deadline_status"); !valid {
		fail(w, http.StatusBadRequest, "Podaj deadline_status=ACTIVE albo ARCHIVED.")
		return filters, false
	} else if present {
		filters.DeadlineStatus = raw
		if (raw != "ACTIVE" && raw != "ARCHIVED") || filters.Type == announcements.TypeRental {
			fail(w, http.StatusBadRequest, "Status terminu można filtrować wyłącznie dla przetargów.")
			return filters, false
		}
	}
	if raw, present, valid := oneAnnouncementFilter(query, "rental_type"); !valid {
		fail(w, http.StatusBadRequest, "Podaj jeden prawidłowy rodzaj oferty wynajmu.")
		return filters, false
	} else if present {
		value := announcements.RentalType(raw)
		if !value.Valid() || filters.Type == announcements.TypeTender {
			fail(w, http.StatusBadRequest, "Rodzaj oferty można filtrować wyłącznie dla wynajmu.")
			return filters, false
		}
		filters.RentalType = &value
	}
	var valid bool
	if filters.MinArea, valid = announcementNumberFilter(w, query, "min_area"); !valid {
		return filters, false
	}
	if filters.MaxArea, valid = announcementNumberFilter(w, query, "max_area"); !valid {
		return filters, false
	}
	if filters.MinPrice, valid = announcementNumberFilter(w, query, "min_price"); !valid {
		return filters, false
	}
	if filters.MaxPrice, valid = announcementNumberFilter(w, query, "max_price"); !valid {
		return filters, false
	}
	if filters.MinArea != nil && filters.MaxArea != nil && *filters.MinArea > *filters.MaxArea ||
		filters.MinPrice != nil && filters.MaxPrice != nil && *filters.MinPrice > *filters.MaxPrice {
		fail(w, http.StatusBadRequest, "Wartość minimalna nie może przekraczać maksymalnej.")
		return filters, false
	}
	if filters.MinArea != nil || filters.MaxArea != nil || filters.MinPrice != nil || filters.MaxPrice != nil {
		if filters.Type == announcements.TypeTender {
			fail(w, http.StatusBadRequest, "Zakresy powierzchni i ceny dotyczą wyłącznie wynajmu.")
			return filters, false
		}
	}
	if raw, present, valid := oneAnnouncementFilter(query, "availability"); !valid {
		fail(w, http.StatusBadRequest, "Podaj jeden prawidłowy status dostępności.")
		return filters, false
	} else if present {
		value := announcements.Availability(raw)
		if !value.Valid() || filters.Type == announcements.TypeTender {
			fail(w, http.StatusBadRequest, "Dostępność można filtrować wyłącznie dla wynajmu.")
			return filters, false
		}
		filters.Availability = &value
	}
	hasTenderFilter := filters.ProcedureStatus != "" || filters.DeadlineStatus != ""
	hasRentalFilter := filters.RentalType != nil || filters.MinArea != nil || filters.MaxArea != nil ||
		filters.MinPrice != nil || filters.MaxPrice != nil || filters.Availability != nil
	if hasTenderFilter && hasRentalFilter {
		fail(w, http.StatusBadRequest, "Nie można łączyć filtrów przetargów i wynajmu.")
		return filters, false
	}
	return filters, true
}

func oneAnnouncementFilter(query url.Values, key string) (string, bool, bool) {
	values, present := query[key]
	if !present {
		return "", false, true
	}
	if len(values) != 1 || values[0] == "" {
		return "", true, false
	}
	return values[0], true, true
}

func announcementNumberFilter(w http.ResponseWriter, query url.Values, key string) (*float64, bool) {
	raw, present, valid := oneAnnouncementFilter(query, key)
	if !valid {
		fail(w, http.StatusBadRequest, "Zakresy ceny i powierzchni muszą zawierać po jednej liczbie nieujemnej.")
		return nil, false
	}
	if !present {
		return nil, true
	}
	value, err := strconv.ParseFloat(raw, 64)
	if err != nil || math.IsNaN(value) || math.IsInf(value, 0) || value < 0 {
		fail(w, http.StatusBadRequest, "Zakresy ceny i powierzchni muszą zawierać po jednej liczbie nieujemnej.")
		return nil, false
	}
	return &value, true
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
	filters, ok := announcementPublicFilters(w, r)
	if !ok {
		return
	}
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	items, err := a.announcements.ListPublished(ctx, filters, options.Limit+1, (options.Page-1)*options.Limit)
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

func (a *App) downloadAnnouncementDocument(w http.ResponseWriter, r *http.Request) {
	id, ok := announcementID(w, r)
	if !ok {
		return
	}
	documentID, err := parseEventID(r.PathValue("document_id"))
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator dokumentu.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	target, err := a.announcements.GetPublishedDocument(ctx, id, documentID)
	if errors.Is(err, announcements.ErrNotFound) {
		fail(w, http.StatusNotFound, "Nie znaleziono dokumentu opublikowanego przetargu.")
		return
	}
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	parsed, err := url.Parse(target)
	if err != nil || (strings.ToLower(parsed.Scheme) != "https" && strings.ToLower(parsed.Scheme) != "http") ||
		parsed.Host == "" || parsed.User != nil {
		fail(w, http.StatusServiceUnavailable, "Adres dokumentu jest nieprawidłowy.")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Referrer-Policy", "no-referrer")
	http.Redirect(w, r, parsed.String(), http.StatusFound)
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
