package app

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"log"
	"mime"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode"

	"github.com/go-sql-driver/mysql"
	"golang.org/x/crypto/bcrypt"

	"mirmilowo/backend/internal/accounts"
	"mirmilowo/backend/internal/announcements"
	"mirmilowo/backend/internal/chat"
	"mirmilowo/backend/internal/events"
	"mirmilowo/backend/internal/investments"
	"mirmilowo/backend/internal/requests"
)

type App struct {
	DB            *sql.DB
	Origin        string
	SecureCookies bool

	events        *events.Repository
	announcements *announcements.Repository
	requests      *requests.Repository
	investments   *investments.Repository
	chat          *chat.Repository
	dummyHash     []byte
}

type errorResponse struct {
	Error  string            `json:"error"`
	Code   string            `json:"code,omitempty"`
	Fields map[string]string `json:"fields,omitempty"`
}

func New(db *sql.DB, origin string, secure bool) *App {
	// Używany przy logowaniu na nieistniejące konto,
	// aby również wtedy wykonać porównanie bcrypt.
	hash, err := bcrypt.GenerateFromPassword(
		[]byte("not-a-user-password"),
		accounts.PasswordCost,
	)
	if err != nil {
		panic(err)
	}

	return &App{
		DB:            db,
		Origin:        origin,
		SecureCookies: secure,
		events:        events.NewRepository(db),
		announcements: announcements.NewRepository(db),
		requests:      requests.NewRepository(db),
		investments:   investments.NewRepository(db),
		chat:          chat.NewRepository(db),
		dummyHash:     hash,
	}
}

func (a *App) Handler() http.Handler {
	mux := http.NewServeMux()

	// Stan aplikacji i połączenia z bazą.
	mux.HandleFunc("GET /api/health", a.health)

	// Logowanie i sesje.
	mux.HandleFunc("GET /api/auth/me", a.me)
	mux.HandleFunc("POST /api/auth/register", a.mutation(a.register))
	mux.HandleFunc(
		"POST /api/auth/login",
		a.mutation(a.login),
	)
	mux.HandleFunc(
		"POST /api/auth/logout",
		a.mutation(a.logout),
	)

	admin := []string{accounts.RoleAdmin}
	mux.HandleFunc("GET /api/admin/users", a.RequireRole(admin, a.listResidentAccounts))
	mux.HandleFunc("PATCH /api/admin/users/{id}/status", a.mutation(a.RequireRole(admin, a.decideResidentAccount)))
	mux.HandleFunc("GET /api/admin/messages", a.RequireRole(admin, a.listAdminMessages))
	mux.HandleFunc("GET /api/admin/messages/{id}", a.RequireRole(admin, a.getAdminMessage))
	mux.HandleFunc("PATCH /api/admin/messages/{id}/status", a.mutation(a.RequireRole(admin, a.markAdminMessageHandled)))

	resident := []string{accounts.RoleResident}
	upload := a.requireOrigin(requireMediaType("multipart/form-data", a.RequireRole(resident, a.createResidentRequest)))
	mux.HandleFunc("POST /api/resident/requests", upload)
	mux.HandleFunc("GET /api/resident/requests", a.RequireRole(resident, a.listRequests))
	mux.HandleFunc("GET /api/resident/requests/{id}", a.RequireRole(resident, a.getRequest))
	mux.HandleFunc("GET /api/admin/requests", a.RequireRole(admin, a.listRequests))
	mux.HandleFunc("GET /api/admin/requests/{id}", a.RequireRole(admin, a.getRequest))
	mux.HandleFunc("PATCH /api/admin/requests/{id}/status", a.mutation(a.RequireRole(admin, a.changeRequestStatus)))
	mux.HandleFunc("GET /api/requests/{id}/attachments/{attachment_id}",
		a.RequireRole([]string{accounts.RoleAdmin, accounts.RoleResident}, a.downloadRequestAttachment))

	mux.HandleFunc("POST /api/contact", a.mutation(a.createContactMessage))

	// Inwestycje.
	mux.HandleFunc("GET /api/investments", a.listPublishedInvestments)
	mux.HandleFunc("GET /api/investments/{id}", a.getPublishedInvestment)
	mux.HandleFunc("GET /api/admin/investments", a.RequireRole(admin, a.listAdminInvestments))
	mux.HandleFunc("GET /api/admin/investments/{id}", a.RequireRole(admin, a.getAdminInvestment))
	mux.HandleFunc("POST /api/admin/investments", a.mutation(a.RequireRole(admin, a.createInvestment)))
	mux.HandleFunc("PUT /api/admin/investments/{id}", a.mutation(a.RequireRole(admin, a.updateInvestment)))
	mux.HandleFunc("PATCH /api/admin/investments/{id}/publication", a.mutation(a.RequireRole(admin, a.setInvestmentPublication)))

	// Czat mieszkańców i moderacja.
	chatUsers := []string{accounts.RoleAdmin, accounts.RoleResident}
	mux.HandleFunc("GET /api/chat/messages", a.RequireRole(chatUsers, a.listChatMessages))
	mux.HandleFunc("POST /api/chat/messages", a.mutation(a.RequireRole(chatUsers, a.createChatMessage)))
	mux.HandleFunc("GET /api/admin/chat/messages", a.RequireRole(admin, a.listAdminChatMessages))
	mux.HandleFunc("PATCH /api/admin/chat/messages/{id}/visibility", a.mutation(a.RequireRole(admin, a.setChatMessageVisibility)))

	// Publiczne wydarzenia.
	mux.HandleFunc(
		"GET /api/events",
		a.listPublishedEvents,
	)
	mux.HandleFunc("GET /api/announcements", a.listPublishedAnnouncements)
	mux.HandleFunc("GET /api/announcements/{slug}", a.getPublishedAnnouncement)
	mux.HandleFunc("GET /api/announcements/id/{id}", a.getPublishedAnnouncementByID)
	mux.HandleFunc("GET /api/announcements/id/{id}/documents/{document_id}", a.downloadAnnouncementDocument)
	mux.HandleFunc("GET /api/calendar/announcement-deadlines", a.listAnnouncementDeadlines)
	mux.HandleFunc("GET /api/content/structure", a.listStructure)
	mux.HandleFunc("GET /api/content/history", a.listHistory)
	mux.HandleFunc("GET /api/content/documents", a.listDocuments)
	mux.HandleFunc("GET /api/content/documents/{id}/download", a.serveDocument(true))
	mux.HandleFunc("GET /api/admin/content/documents/{id}/download", a.RequireRole(admin, a.serveDocument(false)))

	mux.HandleFunc("GET /api/admin/announcements", a.RequireRole(admin, a.listAdminAnnouncements))
	mux.HandleFunc("GET /api/admin/announcements/{id}", a.RequireRole(admin, a.getAdminAnnouncement))
	mux.HandleFunc("POST /api/admin/announcements", a.mutation(a.RequireRole(admin, a.createAnnouncement)))
	mux.HandleFunc("PUT /api/admin/announcements/{id}", a.mutation(a.RequireRole(admin, a.updateAnnouncement)))
	mux.HandleFunc("PATCH /api/admin/announcements/{id}/publication", a.mutation(a.RequireRole(admin, a.setAnnouncementPublication)))
	mux.HandleFunc("GET /api/admin/content/structure", a.RequireRole(admin, a.listStructure))
	mux.HandleFunc("PUT /api/admin/content/structure", a.mutation(a.RequireRole(admin, a.saveStructure)))
	mux.HandleFunc("GET /api/admin/content/history", a.RequireRole(admin, a.listHistory))
	mux.HandleFunc("PUT /api/admin/content/history", a.mutation(a.RequireRole(admin, a.saveHistory)))
	mux.HandleFunc("GET /api/admin/content/documents", a.RequireRole(admin, a.listAdminDocuments))
	mux.HandleFunc("POST /api/admin/content/documents", a.handleDocumentUploadCreate)
	mux.HandleFunc("PUT /api/admin/content/documents/{id}", a.handleDocumentUploadUpdate)
	mux.HandleFunc("PATCH /api/admin/content/documents/{id}/publication", a.mutation(a.RequireRole(admin, a.setDocumentPublication)))
	mux.HandleFunc("DELETE /api/admin/content/documents/{id}", a.adminDocumentDelete)

	mux.HandleFunc(
		"GET /api/events/{id}",
		a.getPublishedEvent,
	)

	// Wszystkie operacje administracyjne wymagają roli admin.
	mux.HandleFunc(
		"GET /api/admin/events",
		a.RequireRole(admin, a.listAdminEvents),
	)
	mux.HandleFunc(
		"GET /api/admin/events/{id}",
		a.RequireRole(admin, a.getAdminEvent),
	)

	// Zapisy wymagają dodatkowo zgodnego Origin i JSON.
	mux.HandleFunc(
		"POST /api/admin/events",
		a.mutation(
			a.RequireRole(admin, a.createAdminEvent),
		),
	)
	mux.HandleFunc(
		"PUT /api/admin/events/{id}",
		a.mutation(
			a.RequireRole(admin, a.updateAdminEvent),
		),
	)
	mux.HandleFunc(
		"DELETE /api/admin/events/{id}",
		a.mutation(
			a.RequireRole(admin, a.deleteAdminEvent),
		),
	)

	return requestLogging(mux)
}

// mutation chroni operacje zmieniające dane.
func (a *App) mutation(next http.HandlerFunc) http.HandlerFunc {
	return a.requireOrigin(requireMediaType("application/json", next))
}

func (a *App) requireOrigin(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if a.Origin == "" || r.Header.Get("Origin") != a.Origin {
			fail(
				w,
				http.StatusForbidden,
				"Niedozwolone źródło żądania.",
			)
			return
		}
		next(w, r)
	}
}

func requireMediaType(expected string, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
		if err != nil || mediaType != expected {
			fail(w, http.StatusUnsupportedMediaType, "Wymagany Content-Type: "+expected+".")
			return
		}

		next(w, r)
	}
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set(
		"Content-Type",
		"application/json; charset=utf-8",
	)
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)

	_ = json.NewEncoder(w).Encode(payload)
}

func fail(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, errorResponse{
		Error: message,
	})
}

func failWithCode(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, errorResponse{Error: message, Code: code})
}

func (a *App) dbError(w http.ResponseWriter, r *http.Request, err error) {
	log.Printf("database error request_id=%s method=%s path=%q error=%q", requestID(r), r.Method, r.URL.Path, err)

	var mysqlError *mysql.MySQLError
	if errors.Is(err, requests.ErrPacketLimit) || errors.Is(err, mysql.ErrPktTooLarge) ||
		(errors.As(err, &mysqlError) && mysqlError.Number == 1153) {
		failWithCode(w, http.StatusServiceUnavailable, "storage_packet_limit",
			"Serwer bazy danych ma za niski limit przesyłanych danych. Skontaktuj się z administratorem.")
		return
	}

	fail(
		w,
		http.StatusServiceUnavailable,
		"Baza danych jest chwilowo niedostępna.",
	)
}

// parseEventID akceptuje wyłącznie dodatnią liczbę całkowitą
// zapisaną cyframi dziesiętnymi i mieszczącą się w int64.
func parseEventID(raw string) (int64, error) {
	for _, ch := range raw {
		if ch < '0' || ch > '9' {
			return 0, errors.New("invalid id")
		}
	}

	id, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || id <= 0 {
		return 0, errors.New("invalid id")
	}

	return id, nil
}

// decodeStrictJSON wymaga pojedynczego obiektu JSON.
// Odrzuca null, tablice, nieznane pola oraz dodatkowe dane
// po pierwszym obiekcie. Limit rozmiaru ustawiają handlery.
func decodeStrictJSON(r io.Reader, dst any) error {
	dec := json.NewDecoder(r)

	var raw json.RawMessage
	if err := dec.Decode(&raw); err != nil {
		return err
	}

	if len(raw) == 0 || raw[0] != '{' {
		return errors.New("expected JSON object")
	}

	if err := dec.Decode(new(any)); err != io.EOF {
		return errors.New("expected one JSON value")
	}

	// Powtórzone pola (także różniące się wielkością liter) są niejednoznaczne.
	object := json.NewDecoder(bytes.NewReader(raw))
	if _, err := object.Token(); err != nil {
		return err
	}
	seen := make(map[string]bool)
	for object.More() {
		key, err := object.Token()
		if err != nil {
			return err
		}
		name := foldJSONKey(key.(string))
		if seen[name] {
			return errors.New("duplicate JSON field")
		}
		seen[name] = true
		var value json.RawMessage
		if err := object.Decode(&value); err != nil {
			return err
		}
	}

	fields := json.NewDecoder(bytes.NewReader(raw))
	fields.DisallowUnknownFields()

	return fields.Decode(dst)
}

func (a *App) health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(
		r.Context(),
		2*time.Second,
	)
	defer cancel()

	if err := a.DB.PingContext(ctx); err != nil {
		a.dbError(w, r, err)
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{
		"ok": true,
	})
}

// foldJSONKey wybiera najmniejszy znak z cyklu Unicode SimpleFold.
// Odpowiada porównaniu nazw pól w encoding/json, także dla ſ i K.
func foldJSONKey(name string) string {
	return strings.Map(func(r rune) rune {
		smallest := r
		for next := unicode.SimpleFold(r); next != r; next = unicode.SimpleFold(next) {
			if next < smallest {
				smallest = next
			}
		}
		return smallest
	}, name)
}
