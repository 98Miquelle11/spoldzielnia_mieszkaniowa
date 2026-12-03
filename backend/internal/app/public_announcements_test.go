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
	mock.ExpectQuery(`(?s)SELECT id, type, title,.*FROM announcements.*WHERE status = 'PUBLISHED'.*ORDER BY`).
		WillReturnRows(sqlmock.NewRows([]string{"id", "type", "title", "deadline_at", "slug"}).
			AddRow(1, "TENDER", "Przetarg", deadline, "przetarg-remontu").
			AddRow(2, "RENTAL", "Lokal", nil, "lokal"))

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
		WillReturnRows(sqlmock.NewRows([]string{"id", "type", "title", "slug", "content", "deadline_at", "premises_description", "contact_info"}).
			AddRow(2, "RENTAL", "Lokal", "lokal", "Opis", nil, "Lokal 40 m²", "kontakt@example.test"))
	w := request(a, http.MethodGet, "/api/announcements/lokal", "", nil)
	if w.Code != http.StatusOK ||
		!strings.Contains(w.Body.String(), `"deadline_at":null`) ||
		!strings.Contains(w.Body.String(), `"premises_description":"Lokal 40 m²"`) {
		t.Fatalf("%d %s", w.Code, w.Body)
	}

	a, mock = setup(t)
	mock.ExpectQuery(`(?s)SELECT id, type, title, slug, content,.*WHERE slug = \? AND status = 'PUBLISHED'`).
		WithArgs("ukryte").
		WillReturnRows(sqlmock.NewRows([]string{"id", "type", "title", "slug", "content", "deadline_at", "premises_description", "contact_info"}))
	w = request(a, http.MethodGet, "/api/announcements/ukryte", "", nil)
	if w.Code != http.StatusNotFound {
		t.Fatalf("hidden announcement: %d %s", w.Code, w.Body)
	}
}
