// Package chat przechowuje historię czatu mieszkańców i obsługuje moderację.
package chat

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

const (
	MaxBodyRunes = 1000
	// Limit wiadomości jednego użytkownika w oknie czasowym (ochrona przed spamem).
	RateLimitMessages = 10
	RateLimitSeconds  = 30
	// Maksymalna liczba ukrytych identyfikatorów zwracanych przy odświeżaniu.
	maxHiddenIDs = 200
)

var (
	ErrNotFound    = errors.New("chat message not found")
	ErrRateLimited = errors.New("chat rate limited")
	ErrEmptyBody   = errors.New("Wiadomość nie może być pusta.")
	ErrBodyTooLong = errors.New("Wiadomość: maksymalnie 1000 znaków.")
	ErrBodyInvalid = errors.New("Wiadomość zawiera niedozwolone znaki sterujące.")
)

// NormalizeBody ujednolica końce linii, usuwa spacje na brzegach i sprawdza treść.
func NormalizeBody(raw string) (string, error) {
	body := strings.TrimSpace(strings.ReplaceAll(strings.ReplaceAll(raw, "\r\n", "\n"), "\r", "\n"))
	if body == "" {
		return "", ErrEmptyBody
	}
	if !utf8.ValidString(body) {
		return "", ErrBodyInvalid
	}
	if utf8.RuneCountInString(body) > MaxBodyRunes {
		return "", ErrBodyTooLong
	}
	for _, r := range body {
		if r != '\n' && r != '\t' && unicode.IsControl(r) {
			return "", ErrBodyInvalid
		}
	}
	return body, nil
}

// AuthorLabel to jedyna nazwa autora widoczna dla mieszkańców: bez adresu e-mail.
func AuthorLabel(admin bool, id int64) string {
	if admin {
		return "Administrator"
	}
	return fmt.Sprintf("Mieszkaniec #%d", id)
}

type Message struct {
	ID          int64
	AuthorID    int64
	AuthorRole  string
	AuthorEmail string
	Body        string
	CreatedAt   time.Time
	HiddenAt    *time.Time
	HiddenBy    *int64
}

type Repository struct{ db *sql.DB }

func NewRepository(db *sql.DB) *Repository { return &Repository{db: db} }

const selectMessage = `SELECT m.id, m.author_id, u.role, u.email, m.body, m.created_at, m.hidden_at, m.hidden_by
	FROM chat_messages m JOIN users u ON u.id = m.author_id`

type scanner interface{ Scan(dest ...any) error }

func scanMessage(row scanner) (Message, error) {
	var m Message
	var hiddenAt sql.NullTime
	var hiddenBy sql.NullInt64
	if err := row.Scan(&m.ID, &m.AuthorID, &m.AuthorRole, &m.AuthorEmail, &m.Body, &m.CreatedAt, &hiddenAt, &hiddenBy); err != nil {
		return Message{}, err
	}
	if hiddenAt.Valid {
		t := hiddenAt.Time
		m.HiddenAt = &t
	}
	if hiddenBy.Valid {
		v := hiddenBy.Int64
		m.HiddenBy = &v
	}
	return m, nil
}

func (r *Repository) query(ctx context.Context, query string, args ...any) ([]Message, error) {
	rows, err := r.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]Message, 0)
	for rows.Next() {
		m, err := scanMessage(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, m)
	}
	return items, rows.Err()
}

// Older zwraca widoczne wiadomości starsze niż beforeID (0 = najnowsze), rosnąco po id.
// hasMore oznacza, że istnieją jeszcze starsze.
func (r *Repository) Older(ctx context.Context, beforeID int64, limit int) (items []Message, hasMore bool, err error) {
	query := selectMessage + " WHERE m.hidden_at IS NULL"
	var args []any
	if beforeID > 0 {
		query += " AND m.id < ?"
		args = append(args, beforeID)
	}
	query += " ORDER BY m.id DESC LIMIT ?"
	items, err = r.query(ctx, query, append(args, limit+1)...)
	if err != nil {
		return nil, false, err
	}
	if hasMore = len(items) > limit; hasMore {
		items = items[:limit]
	}
	for i, j := 0, len(items)-1; i < j; i, j = i+1, j-1 {
		items[i], items[j] = items[j], items[i]
	}
	return items, hasMore, nil
}

// After zwraca widoczne wiadomości nowsze niż afterID, rosnąco po id.
func (r *Repository) After(ctx context.Context, afterID int64, limit int) (items []Message, hasMore bool, err error) {
	items, err = r.query(ctx, selectMessage+" WHERE m.hidden_at IS NULL AND m.id > ? ORDER BY m.id ASC LIMIT ?",
		afterID, limit+1)
	if err != nil {
		return nil, false, err
	}
	if hasMore = len(items) > limit; hasMore {
		items = items[:limit]
	}
	return items, hasMore, nil
}

// HiddenFrom zwraca id ukrytych wiadomości od minID wzwyż, aby klient mógł je usunąć z widoku.
func (r *Repository) HiddenFrom(ctx context.Context, minID int64) ([]int64, error) {
	rows, err := r.db.QueryContext(ctx,
		"SELECT id FROM chat_messages WHERE hidden_at IS NOT NULL AND id >= ? ORDER BY id LIMIT ?", minID, maxHiddenIDs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	ids := make([]int64, 0)
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, rows.Err()
}

// Create zapisuje wiadomość, o ile autor nie przekroczył limitu.
func (r *Repository) Create(ctx context.Context, authorID int64, body string) (Message, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return Message{}, err
	}
	defer tx.Rollback()

	// Zapisuj wiadomości jednego autora kolejno, aby równoległe żądania miały wspólny limit.
	var lockedID int64
	if err := tx.QueryRowContext(ctx, "SELECT id FROM users WHERE id = ? FOR UPDATE", authorID).Scan(&lockedID); err != nil {
		return Message{}, err
	}
	var recent int
	if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM chat_messages
		WHERE author_id = ? AND created_at > UTC_TIMESTAMP(3) - INTERVAL ? SECOND`,
		authorID, RateLimitSeconds).Scan(&recent); err != nil {
		return Message{}, err
	}
	if recent >= RateLimitMessages {
		return Message{}, ErrRateLimited
	}
	result, err := tx.ExecContext(ctx,
		"INSERT INTO chat_messages (author_id, body, created_at) VALUES (?, ?, UTC_TIMESTAMP(3))", authorID, body)
	if err != nil {
		return Message{}, err
	}
	id, err := result.LastInsertId()
	if err != nil {
		return Message{}, err
	}
	message, err := scanMessage(tx.QueryRowContext(ctx, selectMessage+" WHERE m.id = ?", id))
	if err != nil {
		return Message{}, err
	}
	return message, tx.Commit()
}

// ListAdmin zwraca wszystkie wiadomości (także ukryte), najnowsze pierwsze.
func (r *Repository) ListAdmin(ctx context.Context, limit, offset int) ([]Message, error) {
	return r.query(ctx, selectMessage+" ORDER BY m.id DESC LIMIT ? OFFSET ?", limit, offset)
}

// SetHidden ukrywa lub przywraca wiadomość; powtórzenie tej samej operacji jest bezpieczne.
func (r *Repository) SetHidden(ctx context.Context, id, moderatorID int64, hidden bool) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var found int64
	if err := tx.QueryRowContext(ctx, "SELECT id FROM chat_messages WHERE id = ? FOR UPDATE", id).Scan(&found); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return ErrNotFound
		}
		return err
	}
	if hidden {
		_, err = tx.ExecContext(ctx,
			"UPDATE chat_messages SET hidden_at = UTC_TIMESTAMP(3), hidden_by = ? WHERE id = ? AND hidden_at IS NULL",
			moderatorID, id)
	} else {
		_, err = tx.ExecContext(ctx, "UPDATE chat_messages SET hidden_at = NULL, hidden_by = NULL WHERE id = ?", id)
	}
	if err != nil {
		return err
	}
	return tx.Commit()
}
