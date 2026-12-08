package app

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"time"

	"mirmilowo/backend/internal/accounts"
	"mirmilowo/backend/internal/events"
)

type contactMessageInput struct {
	Name    string `json:"name"`
	Email   string `json:"email"`
	Subject string `json:"subject"`
	Message string `json:"message"`
}

type contactMessage struct {
	ID        uint64     `json:"id"`
	Name      string     `json:"name"`
	Email     string     `json:"email"`
	Subject   string     `json:"subject"`
	Message   string     `json:"message"`
	CreatedAt time.Time  `json:"created_at"`
	HandledAt *time.Time `json:"handled_at"`
	Status    string     `json:"status"`
}

func normalizeContactInput(input *contactMessageInput) {
	input.Name = strings.TrimSpace(input.Name)
	input.Email = strings.TrimSpace(input.Email)
	input.Subject = strings.TrimSpace(input.Subject)
	input.Message = strings.TrimSpace(input.Message)
}

func validateContactInput(input contactMessageInput) map[string]string {
	fields := map[string]string{}
	if input.Name == "" {
		fields["name"] = "Podaj imię i nazwisko."
	} else if len([]rune(input.Name)) > 120 {
		fields["name"] = "Imię i nazwisko może mieć maksymalnie 120 znaków."
	}
	if !accounts.ValidEmail(input.Email) {
		fields["email"] = "Podaj poprawny adres e-mail."
	}
	if input.Subject == "" {
		fields["subject"] = "Podaj temat wiadomości."
	} else if len([]rune(input.Subject)) > 200 {
		fields["subject"] = "Temat może mieć maksymalnie 200 znaków."
	}
	if input.Message == "" {
		fields["message"] = "Podaj treść wiadomości."
	} else if len([]rune(input.Message)) > 5000 {
		fields["message"] = "Treść wiadomości może mieć maksymalnie 5000 znaków."
	}
	return fields
}

func (a *App) createContactMessage(w http.ResponseWriter, r *http.Request) {
	var input contactMessageInput
	// Zmieści limit znaków również przy kodowaniu Unicode jako sekwencji JSON.
	r.Body = http.MaxBytesReader(w, r.Body, 64*1024)
	if err := decodeStrictJSON(r.Body, &input); err != nil {
		var sizeError *http.MaxBytesError
		if errors.As(err, &sizeError) {
			fail(w, http.StatusRequestEntityTooLarge, "Dane formularza przekraczają 64 KiB.")
			return
		}
		fail(w, http.StatusBadRequest, "Nieprawidłowe dane formularza kontaktowego.")
		return
	}
	normalizeContactInput(&input)
	if fields := validateContactInput(input); len(fields) != 0 {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Popraw pola formularza.", Fields: fields})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	_, err := a.DB.ExecContext(ctx, "INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)", input.Name, input.Email, input.Subject, input.Message)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]string{"status": "received"})
}

const contactMessageColumns = "id, name, email, subject, message, created_at, handled_at"

func scanContactMessage(row interface{ Scan(...any) error }) (contactMessage, error) {
	var item contactMessage
	err := row.Scan(&item.ID, &item.Name, &item.Email, &item.Subject, &item.Message, &item.CreatedAt, &item.HandledAt)
	item.Status = "new"
	if item.HandledAt != nil {
		item.Status = "handled"
	}
	return item, err
}

func (a *App) listAdminMessages(w http.ResponseWriter, r *http.Request) {
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	query := "SELECT " + contactMessageColumns + " FROM contact_messages"
	statuses := r.URL.Query()["status"]
	if len(statuses) > 1 {
		fail(w, http.StatusBadRequest, "Podaj status tylko raz.")
		return
	}
	switch r.URL.Query().Get("status") {
	case "", "all":
	case "new":
		query += " WHERE handled_at IS NULL"
	case "handled":
		query += " WHERE handled_at IS NOT NULL"
	default:
		fail(w, http.StatusBadRequest, "Dozwolone statusy to new, handled i all.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	rows, err := a.DB.QueryContext(
		ctx,
		query+" ORDER BY id DESC LIMIT ? OFFSET ?",
		options.Limit+1,
		(options.Page-1)*options.Limit,
	)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer rows.Close()
	items := make([]contactMessage, 0, options.Limit+1)
	for rows.Next() {
		item, err := scanContactMessage(rows)
		if err != nil {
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

func (a *App) getAdminMessage(w http.ResponseWriter, r *http.Request) {
	id, ok := messageID(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	item, err := scanContactMessage(a.DB.QueryRowContext(ctx,
		"SELECT "+contactMessageColumns+" FROM contact_messages WHERE id = ?", id))
	switch {
	case errors.Is(err, sql.ErrNoRows):
		fail(w, http.StatusNotFound, "Nie znaleziono wiadomości.")
	case err != nil:
		a.dbError(w, r, err)
	default:
		writeJSON(w, http.StatusOK, item)
	}
}

func (a *App) markAdminMessageHandled(w http.ResponseWriter, r *http.Request) {
	id, ok := messageID(w, r)
	if !ok {
		return
	}
	var input struct {
		Status string `json:"status"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 1024)
	if err := decodeStrictJSON(r.Body, &input); err != nil || input.Status != "handled" {
		fail(w, http.StatusBadRequest, "Podaj status handled.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	result, err := a.DB.ExecContext(ctx,
		"UPDATE contact_messages SET handled_at = UTC_TIMESTAMP(6) WHERE id = ? AND handled_at IS NULL", id)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	rows, err := result.RowsAffected()
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	if rows == 0 {
		var exists int
		err := a.DB.QueryRowContext(ctx, "SELECT 1 FROM contact_messages WHERE id = ?", id).Scan(&exists)
		if errors.Is(err, sql.ErrNoRows) {
			fail(w, http.StatusNotFound, "Nie znaleziono wiadomości.")
			return
		}
		if err != nil {
			a.dbError(w, r, err)
			return
		}
	}
	w.WriteHeader(http.StatusNoContent)
}

func messageID(w http.ResponseWriter, r *http.Request) (int64, bool) {
	id, err := parseEventID(r.PathValue("id"))
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator wiadomości.")
		return 0, false
	}
	return id, true
}