package requests

import (
	"context"
	"database/sql"
	"errors"
	"time"
)

var ErrTransition = errors.New("invalid request status transition")

type Repository struct{ db *sql.DB }

func NewRepository(db *sql.DB) *Repository { return &Repository{db: db} }

const requestColumns = "id, user_id, type, subject, description, signature_simulated_at, status, created_at, updated_at"
const attachmentColumns = "id, filename, content_type, size_bytes"
const insertHistory = "INSERT INTO request_status_history (request_id, changed_by, status, created_at) VALUES (?, ?, ?, ?)"

func (r *Repository) Create(ctx context.Context, userID uint64, input Input, files []Attachment) (uint64, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()

	now := time.Now().UTC().Truncate(time.Microsecond)
	var signature *time.Time
	if input.SignatureSimulated {
		signature = &now
	}
	result, err := tx.ExecContext(ctx, `INSERT INTO resident_requests
		(user_id, type, subject, description, signature_simulated_at, status, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, userID, input.Type, input.Subject, input.Description, signature, Submitted, now, now)
	if err != nil {
		return 0, err
	}
	id, err := result.LastInsertId()
	if err != nil {
		return 0, err
	}
	if _, err := tx.ExecContext(ctx, insertHistory, id, userID, Submitted, now); err != nil {
		return 0, err
	}
	for _, file := range files {
		if _, err := tx.ExecContext(ctx, `INSERT INTO request_attachments
			(request_id, filename, content_type, size_bytes, payload) VALUES (?, ?, ?, ?, ?)`,
			id, file.Filename, file.ContentType, len(file.Payload), file.Payload); err != nil {
			return 0, err
		}
	}
	return uint64(id), tx.Commit()
}

type scanner interface{ Scan(...any) error }

func (item *Request) scan(row scanner) error {
	return row.Scan(&item.ID, &item.UserID, &item.Type, &item.Subject, &item.Description,
		&item.SignatureSimulatedAt, &item.Status, &item.CreatedAt, &item.UpdatedAt)
}

func (r *Repository) List(ctx context.Context, scope Scope, limit, offset int) ([]Request, error) {
	rows, err := r.db.QueryContext(ctx, "SELECT "+requestColumns+
		" FROM resident_requests WHERE (user_id = ? OR ?) ORDER BY id DESC LIMIT ? OFFSET ?", scope.UserID, scope.Admin, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]Request, 0)
	for rows.Next() {
		var item Request
		if err := item.scan(rows); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repository) Get(ctx context.Context, scope Scope, id uint64) (Details, error) {
	var detail Details
	tx, err := r.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true, Isolation: sql.LevelRepeatableRead})
	if err != nil {
		return detail, err
	}
	defer tx.Rollback()
	if err := detail.scan(tx.QueryRowContext(ctx, "SELECT "+requestColumns+
		" FROM resident_requests WHERE id = ? AND (user_id = ? OR ?)", id, scope.UserID, scope.Admin)); err != nil {
		return detail, err
	}
	detail.History, err = loadHistory(ctx, tx, id)
	if err != nil {
		return detail, err
	}
	detail.Attachments, err = loadAttachments(ctx, tx, id)
	if err != nil {
		return detail, err
	}
	return detail, tx.Commit()
}

func loadHistory(ctx context.Context, tx *sql.Tx, id uint64) ([]StatusChange, error) {
	rows, err := tx.QueryContext(ctx, `SELECT status, changed_by, created_at
		FROM request_status_history WHERE request_id = ? ORDER BY id`, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]StatusChange, 0)
	for rows.Next() {
		var item StatusChange
		if err := rows.Scan(&item.Status, &item.ChangedBy, &item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func loadAttachments(ctx context.Context, tx *sql.Tx, id uint64) ([]AttachmentInfo, error) {
	rows, err := tx.QueryContext(ctx, "SELECT "+attachmentColumns+
		" FROM request_attachments WHERE request_id = ? ORDER BY id", id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]AttachmentInfo, 0)
	for rows.Next() {
		var item AttachmentInfo
		if err := rows.Scan(&item.ID, &item.Filename, &item.ContentType, &item.SizeBytes); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repository) GetAttachment(ctx context.Context, scope Scope, requestID, attachmentID uint64) (Attachment, error) {
	var file Attachment
	err := r.db.QueryRowContext(ctx, `SELECT a.id, a.filename, a.content_type, a.size_bytes, a.payload
		FROM request_attachments a JOIN resident_requests rr ON rr.id = a.request_id
		WHERE a.id = ? AND rr.id = ? AND (rr.user_id = ? OR ?)`,
		attachmentID, requestID, scope.UserID, scope.Admin).
		Scan(&file.ID, &file.Filename, &file.ContentType, &file.SizeBytes, &file.Payload)
	return file, err
}

func (r *Repository) ChangeStatus(ctx context.Context, requestID, adminID uint64, next Status) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var current Status
	if err := tx.QueryRowContext(ctx, "SELECT status FROM resident_requests WHERE id = ? FOR UPDATE", requestID).Scan(&current); err != nil {
		return err
	}
	if current == next {
		return tx.Commit()
	}
	if !current.CanChangeTo(next) {
		return ErrTransition
	}
	now := time.Now().UTC().Truncate(time.Microsecond)
	if _, err := tx.ExecContext(ctx, "UPDATE resident_requests SET status = ?, updated_at = ? WHERE id = ?", next, now, requestID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, insertHistory, requestID, adminID, next, now); err != nil {
		return err
	}
	return tx.Commit()
}
