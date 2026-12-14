package requests

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

var (
	ErrTransition  = errors.New("niedozwolona zmiana statusu wniosku")
	ErrPacketLimit = errors.New("limit pakietu bazy jest za niski dla załącznika")
)

type Repository struct{ db *sql.DB }

func NewRepository(db *sql.DB) *Repository { return &Repository{db: db} }

const requestColumns = "id, user_id, type, subject, description, signature_simulated_at, status, created_at, updated_at"

const insertHistory = `INSERT INTO request_status_history (request_id, changed_by, status, created_at)
	VALUES (?, ?, ?, ?)`

type scanner interface{ Scan(...any) error }

func scanRequest(row scanner) (Request, error) {
	var item Request
	err := row.Scan(&item.ID, &item.UserID, &item.Type, &item.Subject, &item.Description,
		&item.SignatureSimulatedAt, &item.Status, &item.CreatedAt, &item.UpdatedAt)
	return item, err
}

func (r *Repository) Create(ctx context.Context, userID uint64, input Input, files []Attachment) (uint64, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, fmt.Errorf("rozpoczęcie zapisu wniosku: %w", err)
	}
	defer tx.Rollback()

	if len(files) > 0 {
		var limit int
		if err := tx.QueryRowContext(ctx, "SELECT @@SESSION.max_allowed_packet").Scan(&limit); err != nil {
			return 0, fmt.Errorf("odczyt limitu pakietu bazy: %w", err)
		}
		// Pakiet zawiera również metadane pliku i nagłówki protokołu.
		const packetOverhead = 1024
		for _, file := range files {
			if len(file.Payload)+packetOverhead > limit {
				return 0, ErrPacketLimit
			}
		}
	}

	now := time.Now().UTC().Truncate(time.Microsecond)
	var signatureTime *time.Time
	if input.SignatureSimulated {
		signatureTime = &now
	}
	result, err := tx.ExecContext(ctx, `INSERT INTO resident_requests
		(user_id, type, subject, description, signature_simulated_at, status, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		userID, input.Type, input.Subject, input.Description, signatureTime, Submitted, now, now)
	if err != nil {
		return 0, fmt.Errorf("zapis wniosku: %w", err)
	}
	insertedID, err := result.LastInsertId()
	if err != nil {
		return 0, fmt.Errorf("odczyt identyfikatora wniosku: %w", err)
	}
	id := uint64(insertedID)
	if _, err := tx.ExecContext(ctx, insertHistory, id, userID, Submitted, now); err != nil {
		return 0, fmt.Errorf("zapis początkowego statusu wniosku: %w", err)
	}
	for _, file := range files {
		if _, err := tx.ExecContext(ctx, `INSERT INTO request_attachments
			(request_id, filename, content_type, size_bytes, payload) VALUES (?, ?, ?, ?, ?)`,
			id, file.Filename, file.ContentType, len(file.Payload), file.Payload); err != nil {
			return 0, fmt.Errorf("zapis załącznika wniosku: %w", err)
		}
	}
	if err := tx.Commit(); err != nil {
		return 0, fmt.Errorf("zatwierdzenie zapisu wniosku: %w", err)
	}
	return id, nil
}

func (r *Repository) List(ctx context.Context, scope Scope, limit, offset int) ([]Request, error) {
	query := "SELECT " + requestColumns + " FROM resident_requests"
	var args []any
	if !scope.Admin {
		query += " WHERE user_id = ?"
		args = append(args, scope.UserID)
	}
	query += " ORDER BY id DESC LIMIT ? OFFSET ?"
	rows, err := r.db.QueryContext(ctx, query, append(args, limit, offset)...)
	if err != nil {
		return nil, fmt.Errorf("pobieranie listy wniosków: %w", err)
	}
	defer rows.Close()

	items := make([]Request, 0)
	for rows.Next() {
		item, err := scanRequest(rows)
		if err != nil {
			return nil, fmt.Errorf("odczyt wniosku na liście: %w", err)
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repository) Get(ctx context.Context, scope Scope, id uint64) (Details, error) {
	// Wniosek i historia statusów muszą pochodzić z tego samego stanu bazy.
	tx, err := r.db.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	if err != nil {
		return Details{}, fmt.Errorf("rozpoczęcie odczytu wniosku: %w", err)
	}
	defer tx.Rollback()

	query := "SELECT " + requestColumns + " FROM resident_requests WHERE id = ?"
	args := []any{id}
	if !scope.Admin {
		query += " AND user_id = ?"
		args = append(args, scope.UserID)
	}
	item, err := scanRequest(tx.QueryRowContext(ctx, query, args...))
	if err != nil {
		return Details{}, fmt.Errorf("odczyt wniosku: %w", err)
	}
	history, err := readHistory(ctx, tx, id)
	if err != nil {
		return Details{}, fmt.Errorf("odczyt historii wniosku: %w", err)
	}
	attachments, err := readAttachmentInfo(ctx, tx, id)
	if err != nil {
		return Details{}, fmt.Errorf("odczyt listy załączników: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return Details{}, fmt.Errorf("zakończenie odczytu wniosku: %w", err)
	}
	return Details{Request: item, History: history, Attachments: attachments}, nil
}

func readHistory(ctx context.Context, tx *sql.Tx, id uint64) ([]StatusChange, error) {
	rows, err := tx.QueryContext(ctx, `SELECT status, changed_by, created_at
		FROM request_status_history WHERE request_id = ? ORDER BY id ASC`, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	history := make([]StatusChange, 0)
	for rows.Next() {
		var change StatusChange
		if err := rows.Scan(&change.Status, &change.ChangedBy, &change.CreatedAt); err != nil {
			return nil, err
		}
		history = append(history, change)
	}
	return history, rows.Err()
}

func readAttachmentInfo(ctx context.Context, tx *sql.Tx, id uint64) ([]AttachmentInfo, error) {
	rows, err := tx.QueryContext(ctx, `SELECT id, filename, content_type, size_bytes
		FROM request_attachments WHERE request_id = ? ORDER BY id ASC`, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	files := make([]AttachmentInfo, 0)
	for rows.Next() {
		var file AttachmentInfo
		if err := rows.Scan(&file.ID, &file.Filename, &file.ContentType, &file.SizeBytes); err != nil {
			return nil, err
		}
		files = append(files, file)
	}
	return files, rows.Err()
}

func (r *Repository) ChangeStatus(ctx context.Context, id, changedBy uint64, next Status) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("rozpoczęcie zmiany statusu wniosku: %w", err)
	}
	defer tx.Rollback()

	var current Status
	if err := tx.QueryRowContext(ctx, "SELECT status FROM resident_requests WHERE id = ? FOR UPDATE", id).Scan(&current); err != nil {
		return fmt.Errorf("odczyt statusu wniosku do zmiany: %w", err)
	}
	if current != next {
		if !current.CanChangeTo(next) {
			return ErrTransition
		}
		now := time.Now().UTC().Truncate(time.Microsecond)
		if _, err := tx.ExecContext(ctx, "UPDATE resident_requests SET status = ?, updated_at = ? WHERE id = ?", next, now, id); err != nil {
			return fmt.Errorf("aktualizacja statusu wniosku: %w", err)
		}
		if _, err := tx.ExecContext(ctx, insertHistory, id, changedBy, next, now); err != nil {
			return fmt.Errorf("zapis historii statusu wniosku: %w", err)
		}
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("zatwierdzenie zmiany statusu wniosku: %w", err)
	}
	return nil
}

func (r *Repository) GetAttachment(ctx context.Context, scope Scope, id, attachmentID uint64) (Attachment, error) {
	query := `SELECT a.id, a.filename, a.content_type, a.size_bytes, a.payload
		FROM request_attachments AS a JOIN resident_requests AS r ON r.id = a.request_id
		WHERE a.request_id = ? AND a.id = ?`
	args := []any{id, attachmentID}
	if !scope.Admin {
		query += " AND r.user_id = ?"
		args = append(args, scope.UserID)
	}
	var file Attachment
	if err := r.db.QueryRowContext(ctx, query, args...).Scan(
		&file.ID, &file.Filename, &file.ContentType, &file.SizeBytes, &file.Payload,
	); err != nil {
		return Attachment{}, fmt.Errorf("odczyt załącznika wniosku: %w", err)
	}
	return file, nil
}
