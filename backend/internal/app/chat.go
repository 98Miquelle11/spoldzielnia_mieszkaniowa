package app

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"time"

	"mirmilowo/backend/internal/accounts"
	"mirmilowo/backend/internal/chat"
)

type chatMessage struct {
	ID          int64     `json:"id"`
	AuthorLabel string    `json:"author_label"`
	AuthorRole  string    `json:"author_role"`
	Body        string    `json:"body"`
	CreatedAt   time.Time `json:"created_at"`
}

type residentChatMessage struct {
	chatMessage
	Mine bool `json:"mine"`
}

type adminChatMessage struct {
	chatMessage
	AuthorID    int64      `json:"author_id"`
	AuthorEmail string     `json:"author_email"`
	Hidden      bool       `json:"hidden"`
	HiddenAt    *time.Time `json:"hidden_at"`
	HiddenBy    *int64     `json:"hidden_by"`
}

func chatMessageDTO(message chat.Message) chatMessage {
	return chatMessage{
		ID: message.ID, AuthorLabel: chat.AuthorLabel(message.AuthorRole == accounts.RoleAdmin, message.AuthorID),
		AuthorRole: message.AuthorRole, Body: message.Body, CreatedAt: message.CreatedAt.UTC(),
	}
}

func chatQueryID(query url.Values, key string, fallback int64) (int64, error) {
	values, present := query[key]
	if !present {
		return fallback, nil
	}
	if len(values) != 1 {
		return 0, errors.New("repeated chat query parameter")
	}
	return parseEventID(values[0])
}

func (a *App) listChatMessages(w http.ResponseWriter, r *http.Request) {
	query, err := url.ParseQuery(r.URL.RawQuery)
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowe parametry listy wiadomości.")
		return
	}
	before, beforeErr := chatQueryID(query, "before_id", 0)
	after, afterErr := chatQueryID(query, "after_id", 0)
	minID, minErr := chatQueryID(query, "min_id", 0)
	limit, limitErr := chatQueryID(query, "limit", 50)
	if beforeErr != nil || afterErr != nil || minErr != nil || limitErr != nil || limit > 100 ||
		(before != 0 && after != 0) || minID > after {
		fail(w, http.StatusBadRequest, "Nieprawidłowe parametry listy wiadomości.")
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	var messages []chat.Message
	var hasMore bool
	if after > 0 {
		messages, hasMore, err = a.chat.After(ctx, after, int(limit))
	} else {
		messages, hasMore, err = a.chat.Older(ctx, before, int(limit))
	}
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	hiddenIDs := []int64{}
	if minID > 0 {
		hiddenIDs, err = a.chat.HiddenFrom(ctx, minID)
		if err != nil {
			a.dbError(w, r, err)
			return
		}
	}
	user, _ := AuthenticatedUser(r)
	items := make([]residentChatMessage, 0, len(messages))
	for _, message := range messages {
		items = append(items, residentChatMessage{chatMessageDTO(message), uint64(message.AuthorID) == user.ID})
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "has_more": hasMore, "hidden_ids": hiddenIDs})
}

func (a *App) createChatMessage(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Body string `json:"body"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 16*1024)
	if err := decodeStrictJSON(r.Body, &input); err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowe dane wiadomości.")
		return
	}
	body, err := chat.NormalizeBody(input.Body)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, errorResponse{
			Error: "Popraw treść wiadomości.", Fields: map[string]string{"body": err.Error()},
		})
		return
	}
	user, _ := AuthenticatedUser(r)
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	message, err := a.chat.Create(ctx, int64(user.ID), body)
	if errors.Is(err, chat.ErrRateLimited) {
		failWithCode(w, http.StatusTooManyRequests, "chat_rate_limited", "Za dużo wiadomości w krótkim czasie. Poczekaj chwilę.")
		return
	}
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]residentChatMessage{"item": {chatMessageDTO(message), true}})
}

func (a *App) listAdminChatMessages(w http.ResponseWriter, r *http.Request) {
	options, ok := listPageOptions(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	messages, err := a.chat.ListAdmin(ctx, options.Limit+1, (options.Page-1)*options.Limit)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	items := make([]adminChatMessage, 0, len(messages))
	for _, message := range messages {
		items = append(items, adminChatMessage{
			chatMessage: chatMessageDTO(message), AuthorID: message.AuthorID, AuthorEmail: message.AuthorEmail,
			Hidden: message.HiddenAt != nil, HiddenAt: message.HiddenAt, HiddenBy: message.HiddenBy,
		})
	}
	writeAnnouncementPage(w, items, options)
}

func (a *App) setChatMessageVisibility(w http.ResponseWriter, r *http.Request) {
	id, err := parseEventID(r.PathValue("id"))
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator wiadomości.")
		return
	}
	var input struct {
		Hidden *bool `json:"hidden"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 1024)
	if err := decodeStrictJSON(r.Body, &input); err != nil || input.Hidden == nil {
		fail(w, http.StatusBadRequest, "Podaj pole hidden jako true lub false.")
		return
	}
	user, _ := AuthenticatedUser(r)
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	err = a.chat.SetHidden(ctx, id, int64(user.ID), *input.Hidden)
	if errors.Is(err, chat.ErrNotFound) {
		fail(w, http.StatusNotFound, "Nie znaleziono wiadomości.")
		return
	}
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
