package announcements

import (
	"context"
	"database/sql"
	"fmt"
	"net/url"
)

type Repository struct{ db *sql.DB }

func NewRepository(db *sql.DB) *Repository { return &Repository{db: db} }

func (r *Repository) ListPublished(ctx context.Context) ([]PublicDTO, error) {
	const query = `SELECT id, type, title,
		CASE WHEN type = 'TENDER' THEN deadline_at ELSE NULL END AS deadline_at,
		slug
		FROM announcements
		WHERE status = 'PUBLISHED'
		ORDER BY COALESCE(published_at, created_at) DESC, id DESC`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("pobieranie opublikowanych ogłoszeń: %w", err)
	}
	defer rows.Close()

	items := make([]PublicDTO, 0)
	for rows.Next() {
		var item PublicDTO
		var deadline sql.NullTime
		var slug string
		if err := rows.Scan(&item.ID, &item.Type, &item.Title, &deadline, &slug); err != nil {
			return nil, fmt.Errorf("odczyt opublikowanego ogłoszenia: %w", err)
		}
		if deadline.Valid {
			value := deadline.Time.UTC()
			item.DeadlineAt = &value
		}
		item.DetailsURL = "/ogloszenia/" + url.PathEscape(slug)
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("odczyt listy opublikowanych ogłoszeń: %w", err)
	}
	return items, nil
}

func (r *Repository) GetPublishedBySlug(ctx context.Context, slug string) (PublicDetailsDTO, error) {
	const query = `SELECT id, type, title, slug, content,
		CASE WHEN type = 'TENDER' THEN deadline_at ELSE NULL END AS deadline_at,
		premises_description, contact_info
		FROM announcements
		WHERE slug = ? AND status = 'PUBLISHED'`

	var item PublicDetailsDTO
	var deadline sql.NullTime
	var premises, contact sql.NullString
	err := r.db.QueryRowContext(ctx, query, slug).Scan(
		&item.ID, &item.Type, &item.Title, &item.Slug, &item.Content,
		&deadline, &premises, &contact,
	)
	if err == sql.ErrNoRows {
		return PublicDetailsDTO{}, ErrNotFound
	}
	if err != nil {
		return PublicDetailsDTO{}, fmt.Errorf("pobieranie opublikowanego ogłoszenia: %w", err)
	}
	if deadline.Valid {
		value := deadline.Time.UTC()
		item.DeadlineAt = &value
	}
	if premises.Valid {
		item.PremisesDescription = &premises.String
	}
	if contact.Valid {
		item.ContactInfo = &contact.String
	}
	return item, nil
}
