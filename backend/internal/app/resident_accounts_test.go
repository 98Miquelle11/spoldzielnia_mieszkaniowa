package app

import (
	"database/sql"
	"database/sql/driver"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/go-sql-driver/mysql"
	"golang.org/x/crypto/bcrypt"
)

const demoRegistration = `{"email":" osoba@example.test ","password":"testowe haslo rejestracji"}`
const insertAccount = "INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)"
const activeSessionQuery = "SELECT u.id.*FROM sessions s.*u.status = 'active'"

type bcryptHashFor string

func (password bcryptHashFor) Match(value driver.Value) bool {
	hash, ok := value.(string)
	return ok && bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

func TestRegisterCreatesPendingResident(t *testing.T) {
	a, mock := setup(t)
	mock.ExpectExec(regexp.QuoteMeta(insertAccount)).
		WithArgs("osoba@example.test", bcryptHashFor("testowe haslo rejestracji"), "mieszkaniec", "pending").
		WillReturnResult(sqlmock.NewResult(42, 1))

	w := request(a, "POST", "/api/auth/register", demoRegistration, nil)
	if w.Code != http.StatusCreated || strings.TrimSpace(w.Body.String()) != `{"status":"pending"}` || len(w.Result().Cookies()) != 0 {
		t.Fatalf("register: %d %s", w.Code, w.Body)
	}
}

func TestRegisterRejectsInvalidInputAndDuplicate(t *testing.T) {
	a, mock := setup(t)
	for _, body := range []string{
		`{"email":"osoba@example.test","password":"testowe haslo rejestracji","role":"admin"}`,
		`{"email":"osoba@example.test","password":"testowe haslo rejestracji","status":"active"}`,
		`{"email":"niepoprawny","password":"za krotkie"}`,
	} {
		if w := request(a, "POST", "/api/auth/register", body, nil); w.Code != http.StatusBadRequest {
			t.Errorf("invalid registration: %d %s", w.Code, w.Body)
		}
	}
	mock.ExpectExec(regexp.QuoteMeta(insertAccount)).
		WithArgs("osoba@example.test", sqlmock.AnyArg(), "mieszkaniec", "pending").
		WillReturnError(&mysql.MySQLError{Number: 1062, Message: "duplicate key"})
	w := request(a, "POST", "/api/auth/register", demoRegistration, nil)
	if w.Code != http.StatusConflict || !strings.Contains(w.Body.String(), "email_in_use") {
		t.Fatalf("duplicate registration: %d %s", w.Code, w.Body)
	}
}

func TestLoginRequiresActiveAccount(t *testing.T) {
	for _, status := range []string{"pending", "rejected"} {
		t.Run(status, func(t *testing.T) {
			a, mock := setup(t)
			mock.ExpectQuery("SELECT id, email, password_hash, role, status FROM users").
				WithArgs("osoba@example.test").
				WillReturnRows(sqlmock.NewRows([]string{"id", "email", "password_hash", "role", "status"}).
					AddRow(42, "osoba@example.test", string(a.dummyHash), "mieszkaniec", status))
			w := request(a, "POST", "/api/auth/login", `{"email":"osoba@example.test","password":"test password"}`, nil)
			if w.Code != http.StatusForbidden || !strings.Contains(w.Body.String(), "account_"+status) || len(w.Result().Cookies()) != 0 {
				t.Fatalf("inactive login: %d %s", w.Code, w.Body)
			}
		})
	}
}

func TestAccountAdminRoutesRequireActiveAdmin(t *testing.T) {
	a, mock := setup(t)
	cookie := &http.Cookie{Name: cookieName, Value: strings.Repeat("a", 64)}
	const path = "/api/admin/users/42/status"
	const body = `{"status":"active"}`
	if w := request(a, "GET", "/api/admin/users", "", nil); w.Code != http.StatusUnauthorized {
		t.Fatalf("guest list: %d", w.Code)
	}
	mock.ExpectQuery(activeSessionQuery).WithArgs(tokenHash(cookie.Value)).
		WillReturnRows(sqlmock.NewRows([]string{"id", "email", "role"}).AddRow(2, "resident@example.test", "mieszkaniec"))
	if w := request(a, "PATCH", path, body, cookie); w.Code != http.StatusForbidden {
		t.Fatalf("resident decision: %d %s", w.Code, w.Body)
	}

	mock.ExpectQuery(activeSessionQuery).WithArgs(tokenHash(cookie.Value)).WillReturnError(sql.ErrNoRows)
	w := request(a, "PATCH", path, body, cookie)
	if w.Code != http.StatusUnauthorized || len(w.Result().Cookies()) != 1 || w.Result().Cookies()[0].MaxAge != -1 {
		t.Fatalf("inactive session: %d %s", w.Code, w.Body)
	}
	r := httptest.NewRequest("PATCH", path, strings.NewReader(body))
	r.Header.Set("Content-Type", "application/json")
	r.AddCookie(cookie)
	w = httptest.NewRecorder()
	a.Handler().ServeHTTP(w, r)
	if w.Code != http.StatusForbidden {
		t.Fatalf("decision without Origin: %d %s", w.Code, w.Body)
	}
}

func expectResidentAccountAdmin(mock sqlmock.Sqlmock, cookie *http.Cookie) {
	mock.ExpectQuery(activeSessionQuery).WithArgs(tokenHash(cookie.Value)).
		WillReturnRows(sqlmock.NewRows([]string{"id", "email", "role"}).AddRow(1, "admin@example.test", "admin"))
}

func TestListResidentAccountsPaginates(t *testing.T) {
	a, mock := setup(t)
	cookie := &http.Cookie{Name: cookieName, Value: strings.Repeat("a", 64)}
	expectResidentAccountAdmin(mock, cookie)
	now := time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)
	mock.ExpectQuery(regexp.QuoteMeta("SELECT id, email, role, status, created_at FROM users WHERE role = ? AND status = ? ORDER BY id DESC LIMIT ? OFFSET ?")).
		WithArgs("mieszkaniec", "pending", 2, 1).
		WillReturnRows(sqlmock.NewRows([]string{"id", "email", "role", "status", "created_at"}).
			AddRow(42, "first@example.test", "mieszkaniec", "pending", now).
			AddRow(41, "next@example.test", "mieszkaniec", "pending", now))
	w := request(a, "GET", "/api/admin/users?page=2&limit=1", "", cookie)
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), "first@example.test") ||
		strings.Contains(w.Body.String(), "next@example.test") || !strings.Contains(w.Body.String(), `"has_more":true`) {
		t.Fatalf("list accounts: %d %s", w.Code, w.Body)
	}
}

func TestDecideResidentAccount(t *testing.T) {
	for _, tc := range []struct {
		name, decision, current string
		changed                 int64
		want                    int
	}{
		{"approve", "active", "", 1, http.StatusOK},
		{"reject", "rejected", "", 1, http.StatusOK},
		{"repeat", "active", "active", 0, http.StatusOK},
		{"conflict", "rejected", "active", 0, http.StatusConflict},
		{"missing_or_admin", "active", "", 0, http.StatusNotFound},
	} {
		t.Run(tc.name, func(t *testing.T) {
			a, mock := setup(t)
			cookie := &http.Cookie{Name: cookieName, Value: strings.Repeat("a", 64)}
			expectResidentAccountAdmin(mock, cookie)
			mock.ExpectExec(regexp.QuoteMeta(updateResidentStatus)).
				WithArgs(tc.decision, uint64(42), "mieszkaniec", "pending").
				WillReturnResult(sqlmock.NewResult(0, tc.changed))
			if tc.changed == 0 {
				q := mock.ExpectQuery(regexp.QuoteMeta("SELECT status FROM users WHERE id = ? AND role = ?")).
					WithArgs(uint64(42), "mieszkaniec")
				if tc.current == "" {
					q.WillReturnError(sql.ErrNoRows)
				} else {
					q.WillReturnRows(sqlmock.NewRows([]string{"status"}).AddRow(tc.current))
				}
			}
			w := request(a, "PATCH", "/api/admin/users/42/status", `{"status":"`+tc.decision+`"}`, cookie)
			if w.Code != tc.want {
				t.Fatalf("decision: got %d want %d: %s", w.Code, tc.want, w.Body)
			}
		})
	}
}
