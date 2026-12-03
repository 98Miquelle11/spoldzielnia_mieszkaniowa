package app

import (
	"context"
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
	ID        uint64    `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Subject   string    `json:"subject"`
	Message   string    `json:"message"`
	CreatedAt time.Time `json:"created_at"`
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
	r.Body = http.MaxBytesReader(w, r.Body, 16*1024)
	if err := decodeStrictJSON(r.Body, &input); err != nil {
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

func (a *App) listAdminMessages(w http.ResponseWriter, r *http.Request) {
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	rows, err := a.DB.QueryContext(
		ctx,
		"SELECT id, name, email, subject, message, created_at FROM contact_messages ORDER BY id DESC LIMIT ? OFFSET ?",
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
		var item contactMessage
		if err := rows.Scan(&item.ID, &item.Name, &item.Email, &item.Subject, &item.Message, &item.CreatedAt); err != nil {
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
