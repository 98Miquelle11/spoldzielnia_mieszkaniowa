package announcements

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"net/url"
	"strconv"
	"time"
)

type Repository struct{ db *sql.DB }

func NewRepository(db *sql.DB) *Repository { return &Repository{db: db} }

func readList[T any](ctx context.Context, db *sql.DB, query string, scan func(*sql.Rows) (T, error), args ...any) ([]T, error) {
	rows, err := db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]T, 0)
	for rows.Next() {
		item, err := scan(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repository) ListPublished(ctx context.Context, kind Type, limit, offset int) ([]PublicDTO, error) {
	query := `SELECT id, type, title, deadline_at, slug FROM announcements WHERE status = 'PUBLISHED'`
	var args []any
	if kind != "" {
		query += " AND type = ?"
		args = append(args, kind)
	}
	query += " ORDER BY COALESCE(published_at, created_at) DESC, id DESC LIMIT ? OFFSET ?"
	return readList(ctx, r.db, query, func(rows *sql.Rows) (PublicDTO, error) {
		var item PublicDTO
		var slug string
		err := rows.Scan(&item.ID, &item.Type, &item.Title, &item.DeadlineAt, &slug)
		item.DetailsURL = "/ogloszenia/" + url.PathEscape(slug)
		return item, err
	}, append(args, limit, offset)...)
}

func (r *Repository) GetPublishedBySlug(ctx context.Context, slug string) (PublicDetailsDTO, error) {
	return r.getPublished(ctx, "slug = ?", slug)
}

func (r *Repository) GetPublishedByID(ctx context.Context, id int64) (PublicDetailsDTO, error) {
	return r.getPublished(ctx, "id = ?", id)
}

func (r *Repository) getPublished(ctx context.Context, predicate string, value any) (PublicDetailsDTO, error) {
	query := `SELECT id, type, title, slug, content, deadline_at, premises_description, contact_info
		FROM announcements WHERE ` + predicate + " AND status = 'PUBLISHED'"
	var item PublicDetailsDTO
	err := r.db.QueryRowContext(ctx, query, value).Scan(&item.ID, &item.Type, &item.Title, &item.Slug,
		&item.Content, &item.DeadlineAt, &item.PremisesDescription, &item.ContactInfo)
	return item, announcementReadError(err)
}

func (r *Repository) ListAdmin(ctx context.Context, kind Type, limit, offset int) ([]AdminSummary, error) {
	query := "SELECT id, type, title, status, deadline_at FROM announcements"
	var args []any
	if kind != "" {
		query += " WHERE type = ?"
		args = append(args, kind)
	}
	query += " ORDER BY id DESC LIMIT ? OFFSET ?"
	return readList(ctx, r.db, query, func(rows *sql.Rows) (AdminSummary, error) {
		var item AdminSummary
		err := rows.Scan(&item.ID, &item.Type, &item.Title, &item.Status, &item.DeadlineAt)
		return item, err
	}, append(args, limit, offset)...)
}

func (r *Repository) GetAdmin(ctx context.Context, id int64) (Announcement, error) {
	const query = `SELECT id, type, title, slug, content, status, published_at, deadline_at,
		premises_description, contact_info, created_at, updated_at FROM announcements WHERE id = ?`
	var item Announcement
	err := r.db.QueryRowContext(ctx, query, id).Scan(&item.ID, &item.Type, &item.Title, &item.Slug,
		&item.Content, &item.Status, &item.PublishedAt, &item.DeadlineAt,
		&item.PremisesDescription, &item.ContactInfo, &item.CreatedAt, &item.UpdatedAt)
	return item, announcementReadError(err)
}

func (r *Repository) Create(ctx context.Context, item Announcement) (int64, error) {
	const query = `INSERT INTO announcements (type, title, slug, content, deadline_at, premises_description, contact_info)
		VALUES (?, ?, ?, ?, ?, ?, ?)`
	result, err := r.db.ExecContext(ctx, query, item.Type, item.Title, item.Slug,
		item.Content, item.DeadlineAt, item.PremisesDescription, item.ContactInfo)
	if err != nil {
		return 0, fmt.Errorf("zapis ogłoszenia: %w", err)
	}
	return result.LastInsertId()
}

func (r *Repository) Update(ctx context.Context, id int64, item Announcement) error {
	return r.withLockedStatus(ctx, id, func(tx *sql.Tx, _ Status) error {
		const query = `UPDATE announcements SET type = ?, title = ?, slug = ?, content = ?,
			deadline_at = ?, premises_description = ?, contact_info = ? WHERE id = ?`
		_, err := tx.ExecContext(ctx, query, item.Type, item.Title, item.Slug,
			item.Content, item.DeadlineAt, item.PremisesDescription, item.ContactInfo, id)
		return err
	})
}

func (r *Repository) SetPublished(ctx context.Context, id int64, published bool) error {
	return r.withLockedStatus(ctx, id, func(tx *sql.Tx, current Status) error {
		switch {
		case published && current != StatusPublished:
			_, err := tx.ExecContext(ctx, "UPDATE announcements SET status = 'PUBLISHED', published_at = UTC_TIMESTAMP() WHERE id = ?", id)
			return err
		case !published && current == StatusPublished:
			_, err := tx.ExecContext(ctx, "UPDATE announcements SET status = 'ARCHIVED' WHERE id = ?", id)
			return err
		default:
			return nil
		}
	})
}

func (r *Repository) withLockedStatus(ctx context.Context, id int64, change func(*sql.Tx, Status) error) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var current Status
	if err := tx.QueryRowContext(ctx, "SELECT status FROM announcements WHERE id = ? FOR UPDATE", id).Scan(&current); err != nil {
		return announcementReadError(err)
	}
	if err := change(tx, current); err != nil {
		return err
	}
	return tx.Commit()
}

func (r *Repository) ListDeadlines(ctx context.Context, from, to time.Time, limit, offset int) ([]CalendarDeadline, error) {
	const query = `SELECT id, title, deadline_at FROM announcements
		WHERE status = 'PUBLISHED' AND type = 'TENDER' AND deadline_at >= ? AND deadline_at < ?
		ORDER BY deadline_at ASC, id ASC LIMIT ? OFFSET ?`
	return readList(ctx, r.db, query, func(rows *sql.Rows) (CalendarDeadline, error) {
		var entry CalendarDeadline
		var id int64
		if err := rows.Scan(&id, &entry.Title, &entry.StartsAt); err != nil {
			return CalendarDeadline{}, err
		}
		entry.ID = "announcement:" + strconv.FormatInt(id, 10)
		entry.Category = "important"
		entry.EndsAt = entry.StartsAt
		entry.Href = "/ogloszenia/id/" + strconv.FormatInt(id, 10)
		return entry, nil
	}, from.UTC(), to.UTC(), limit, offset)
}

func announcementReadError(err error) error {
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	return err
}
