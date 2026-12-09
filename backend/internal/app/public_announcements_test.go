package app

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
)

func TestPublicAnnouncementsReturnDTOAndNullableRentalDeadline(t *testing.T) {
	a, mock := setup(t)
	deadline := time.Date(2026, 12, 20, 12, 0, 0, 0, time.UTC)
	rentalType, availability := "PREMISES", "AVAILABLE"
	mock.ExpectQuery(`(?s)SELECT id, type, title,.*FROM announcements.*WHERE status = 'PUBLISHED'.*ORDER BY`).
		WillReturnRows(sqlmock.NewRows([]string{"id", "type", "title", "deadline_at", "procedure_status", "rental_type", "area", "price", "availability", "slug"}).
			AddRow(1, "TENDER", "Przetarg", deadline, "ANNOUNCED", nil, nil, nil, nil, "przetarg-remontu").
			AddRow(2, "RENTAL", "Lokal", nil, "ANNOUNCED", rentalType, 40.5, 1200.0, availability, "lokal"))

	w := request(a, http.MethodGet, "/api/announcements", "", nil)
	if w.Code != http.StatusOK {
		t.Fatalf("%d %s", w.Code, w.Body)
	}
	var result struct {
		Items []map[string]any `json:"items"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &result); err != nil {
		t.Fatal(err)
	}
	if len(result.Items) != 2 ||
		result.Items[0]["type"] != "TENDER" ||
		result.Items[0]["deadline_at"] != "2026-12-20T12:00:00Z" ||
		result.Items[0]["details_url"] != "/ogloszenia/przetarg-remontu" ||
		result.Items[1]["type"] != "RENTAL" ||
		result.Items[1]["deadline_at"] != nil ||
		result.Items[0]["procedure_status"] != "ANNOUNCED" ||
		result.Items[1]["rental_type"] != "PREMISES" ||
		result.Items[1]["area"] != 40.5 ||
		result.Items[1]["price"] != 1200.0 ||
		result.Items[1]["availability"] != "AVAILABLE" ||
		result.Items[1]["details_url"] != "/ogloszenia/lokal" {
		t.Fatalf("unexpected DTO: %s", w.Body)
	}
	for _, privateField := range []string{"content", "contact_info", "premises_description", "published_at"} {
		if strings.Contains(w.Body.String(), privateField) {
			t.Fatalf("list exposed %q: %s", privateField, w.Body)
		}
	}
}

func TestPublicAnnouncementDetailsOnlyExposePublishedRecords(t *testing.T) {
	a, mock := setup(t)
	mock.ExpectQuery(`(?s)SELECT id, type, title, slug, content,.*WHERE slug = \? AND status = 'PUBLISHED'`).
		WithArgs("lokal").
		WillReturnRows(sqlmock.NewRows([]string{"id", "type", "title", "slug", "content", "deadline_at", "procedure_status", "rental_type", "area", "price", "availability", "premises_description", "contact_info"}).
			AddRow(2, "RENTAL", "Lokal", "lokal", "Opis", nil, "ANNOUNCED", "PREMISES", 40.0, 1200.0, "AVAILABLE", "Lokal 40 m²", "kontakt@example.test"))
	w := request(a, http.MethodGet, "/api/announcements/lokal", "", nil)
	if w.Code != http.StatusOK ||
		!strings.Contains(w.Body.String(), `"deadline_at":null`) ||
		!strings.Contains(w.Body.String(), `"rental_type":"PREMISES"`) ||
		!strings.Contains(w.Body.String(), `"area":40`) ||
		!strings.Contains(w.Body.String(), `"price":1200`) ||
		!strings.Contains(w.Body.String(), `"availability":"AVAILABLE"`) ||
		!strings.Contains(w.Body.String(), `"premises_description":"Lokal 40 m²"`) {
		t.Fatalf("%d %s", w.Code, w.Body)
	}

	a, mock = setup(t)
	mock.ExpectQuery(`(?s)SELECT id, type, title, slug, content,.*WHERE slug = \? AND status = 'PUBLISHED'`).
		WithArgs("ukryte").
		WillReturnRows(sqlmock.NewRows([]string{"id", "type", "title", "slug", "content", "deadline_at", "procedure_status", "rental_type", "area", "price", "availability", "premises_description", "contact_info"}))
	w = request(a, http.MethodGet, "/api/announcements/ukryte", "", nil)
	if w.Code != http.StatusNotFound {
		t.Fatalf("hidden announcement: %d %s", w.Code, w.Body)
	}
}

func TestPublicAnnouncementFiltersAndDocumentPublicationGate(t *testing.T) {
	a, mock := setup(t)
	mock.ExpectQuery(`(?s)SELECT id, type, title, deadline_at, procedure_status, rental_type, area, price, availability, slug.*rental_type = \?.*area >= \?.*price <= \?.*ORDER BY`).
		WithArgs("RENTAL", "ROOM", 20.0, 1500.0, 21, 0).
		WillReturnRows(sqlmock.NewRows([]string{"id", "type", "title", "deadline_at", "procedure_status", "rental_type", "area", "price", "availability", "slug"}))
	w := request(a, http.MethodGet, "/api/announcements?type=RENTAL&rental_type=ROOM&min_area=20&max_price=1500", "", nil)
	if w.Code != http.StatusOK {
		t.Fatalf("filtered list: %d %s", w.Code, w.Body)
	}
	mock.ExpectQuery(`(?s)SELECT id, type, title, deadline_at, procedure_status, rental_type, area, price, availability, slug.*procedure_status = \?.*ORDER BY`).
		WithArgs("TENDER", "EVALUATION", 21, 0).
		WillReturnRows(sqlmock.NewRows([]string{"id", "type", "title", "deadline_at", "procedure_status", "rental_type", "area", "price", "availability", "slug"}))
	w = request(a, http.MethodGet, "/api/announcements?type=TENDER&procedure_status=EVALUATION", "", nil)
	if w.Code != http.StatusOK {
		t.Fatalf("procedure filter: %d %s", w.Code, w.Body)
	}

	for _, path := range []string{
		"/api/announcements?type=RENTAL&procedure_status=EVALUATION",
		"/api/announcements?type=TENDER&rental_type=ROOM",
		"/api/announcements?min_area=30&max_area=20",
		"/api/announcements?min_area=20&min_area=30",
		"/api/announcements?type=TENDER&procedure_status=ANNOUNCED&min_area=1",
		"/api/announcements?min_price=NaN",
	} {
		if got := request(a, http.MethodGet, path, "", nil).Code; got != http.StatusBadRequest {
			t.Errorf("%s returned %d, want 400", path, got)
		}
	}

	a, mock = setup(t)
	mock.ExpectQuery(`(?s)SELECT d.url FROM announcement_documents d.*a.status = 'PUBLISHED'`).
		WithArgs(int64(7), int64(11)).
		WillReturnRows(sqlmock.NewRows([]string{"url"}).AddRow("https://docs.example.test/spec.pdf"))
	w = request(a, http.MethodGet, "/api/announcements/id/11/documents/7", "", nil)
	if w.Code != http.StatusFound || w.Header().Get("Location") != "https://docs.example.test/spec.pdf" ||
		w.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("published document: %d %s %v", w.Code, w.Body, w.Header())
	}

	a, mock = setup(t)
	mock.ExpectQuery(`(?s)SELECT d.url FROM announcement_documents d.*a.status = 'PUBLISHED'`).
		WithArgs(int64(7), int64(11)).
		WillReturnRows(sqlmock.NewRows([]string{"url"}))
	w = request(a, http.MethodGet, "/api/announcements/id/11/documents/7", "", nil)
	if w.Code != http.StatusNotFound {
		t.Fatalf("hidden document: %d %s", w.Code, w.Body)
	}
}
