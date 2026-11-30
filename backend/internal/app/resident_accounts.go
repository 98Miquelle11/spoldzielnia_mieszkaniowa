package app

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-sql-driver/mysql"
	"golang.org/x/crypto/bcrypt"

	"mirmilowo/backend/internal/accounts"
	"mirmilowo/backend/internal/events"
)

func (a *App) register(w http.ResponseWriter, r *http.Request) {
	var input credentials
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	if err := decodeStrictJSON(r.Body, &input); err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowe dane rejestracji.")
		return
	}

	input.Email = strings.TrimSpace(input.Email)
	fields := map[string]string{}
	if !accounts.ValidEmail(input.Email) {
		fields["email"] = "Podaj poprawny adres e-mail."
	}
	if len(input.Password) < accounts.MinPasswordBytes || len(input.Password) > accounts.MaxPasswordBytes {
		fields["password"] = "Hasło musi zawierać od 12 do 72 bajtów."
	}
	if len(fields) != 0 {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Sprawdź dane rejestracji.", Fields: fields})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), accounts.PasswordCost)
	if err != nil {
		fail(w, http.StatusInternalServerError, "Nie udało się utworzyć konta.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	_, err = a.DB.ExecContext(ctx, "INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)",
		input.Email, string(hash), accounts.RoleResident, accounts.StatusPending)
	var mysqlErr *mysql.MySQLError
	switch {
	case errors.As(err, &mysqlErr) && mysqlErr.Number == 1062:
		failWithCode(w, http.StatusConflict, "email_in_use", "Konto z tym adresem e-mail już istnieje.")
	case err != nil:
		a.dbError(w, r, err)
	default:
		writeJSON(w, http.StatusCreated, map[string]string{"status": accounts.StatusPending})
	}
}

type residentAccount struct {
	User
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

func (a *App) listResidentAccounts(w http.ResponseWriter, r *http.Request) {
	status := accounts.StatusPending
	if values, present := r.URL.Query()["status"]; present {
		if len(values) != 1 {
			fail(w, http.StatusBadRequest, "Parametr status podaj tylko raz.")
			return
		}
		status = values[0]
	}
	switch status {
	case accounts.StatusPending, accounts.StatusActive, accounts.StatusRejected, "all":
	default:
		fail(w, http.StatusBadRequest, "Dozwolone statusy to pending, active, rejected i all.")
		return
	}
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}

	query := "SELECT id, email, role, status, created_at FROM users WHERE role = ?"
	args := []any{accounts.RoleResident}
	if status != "all" {
		query += " AND status = ?"
		args = append(args, status)
	}
	query += " ORDER BY id DESC LIMIT ? OFFSET ?"
	args = append(args, options.Limit+1, (options.Page-1)*options.Limit)

	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	rows, err := a.DB.QueryContext(ctx, query, args...)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer rows.Close()
	items := make([]residentAccount, 0, options.Limit+1)
	for rows.Next() {
		var item residentAccount
		if err := rows.Scan(&item.ID, &item.Email, &item.Role, &item.Status, &item.CreatedAt); err != nil {
			a.dbError(w, r, err)
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		a.dbError(w, r, err)
		return
	}
	hasMore := len(items) > options.Limit
	if hasMore {
		items = items[:options.Limit]
	}
	pagination := events.Pagination{Page: options.Page, Limit: options.Limit, HasMore: hasMore}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "pagination": pagination})
}

const updateResidentStatus = "UPDATE users SET status = ? WHERE id = ? AND role = ? AND status = ?"

func (a *App) decideResidentAccount(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(r.PathValue("id"), 10, 64)
	if err != nil || id == 0 {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator konta.")
		return
	}
	var input struct {
		Status string `json:"status"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	if err := decodeStrictJSON(r.Body, &input); err != nil || (input.Status != accounts.StatusActive && input.Status != accounts.StatusRejected) {
		fail(w, http.StatusBadRequest, "Wybierz status active albo rejected.")
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	result, err := a.DB.ExecContext(ctx, updateResidentStatus, input.Status, id, accounts.RoleResident, accounts.StatusPending)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	changed, err := result.RowsAffected()
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	if changed == 0 {
		var status string
		err = a.DB.QueryRowContext(ctx, "SELECT status FROM users WHERE id = ? AND role = ?", id, accounts.RoleResident).Scan(&status)
		switch {
		case errors.Is(err, sql.ErrNoRows):
			fail(w, http.StatusNotFound, "Nie znaleziono konta mieszkańca.")
			return
		case err != nil:
			a.dbError(w, r, err)
			return
		case status != input.Status:
			failWithCode(w, http.StatusConflict, "account_already_decided", "Konto ma już inną decyzję.")
			return
		}
	}
	writeJSON(w, http.StatusOK, struct {
		ID     uint64 `json:"id"`
		Status string `json:"status"`
	}{ID: id, Status: input.Status})
}
