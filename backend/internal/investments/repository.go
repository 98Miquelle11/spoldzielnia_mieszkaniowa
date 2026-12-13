package investments

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"time"
)

var ErrNotFound = errors.New("investment not found")

type Repository struct{ db *sql.DB }

func NewRepository(db *sql.DB) *Repository { return &Repository{db: db} }

// Summary to pozycja listy (publicznej i administracyjnej).
type Summary struct {
	ID          int64      `json:"id"`
	Title       string     `json:"title"`
	Status      Status     `json:"status"`
	Progress    int        `json:"progress"`
	StartDate   *time.Time `json:"start_date"`
	EndDate     *time.Time `json:"end_date"`
	IsPublished bool       `json:"is_published"`
}

// Record to inwestycja z flagą publikacji, widoczna tylko dla administratora.
type Record struct {
	Investment
	IsPublished bool `json:"is_published"`
}

const summaryColumns = `id, title, status, progress, start_date, end_date, is_published`
const recordColumns = `id, title, description, budget, start_date, end_date, contractor, gallery_urls,
	status, progress, is_published, created_at, updated_at`

// Najpierw trwające, potem planowane, wstrzymane i zakończone; w grupie najnowsze.
const listOrder = ` ORDER BY FIELD(status, 'IN_PROGRESS', 'PLANNING', 'ON_HOLD', 'COMPLETED'), id DESC LIMIT ? OFFSET ?`

type scanner interface{ Scan(dest ...any) error }

func timePtr(value sql.NullTime) *time.Time {
	if !value.Valid {
		return nil
	}
	t := value.Time
	return &t
}

func scanSummary(row scanner) (Summary, error) {
	var item Summary
	var start, end sql.NullTime
	if err := row.Scan(&item.ID, &item.Title, &item.Status, &item.Progress, &start, &end, &item.IsPublished); err != nil {
		return Summary{}, err
	}
	item.StartDate, item.EndDate = timePtr(start), timePtr(end)
	return item, nil
}

func scanRecord(row scanner) (Record, error) {
	var rec Record
	var budget sql.NullFloat64
	var start, end sql.NullTime
	var contractor sql.NullString
	var gallery []byte
	if err := row.Scan(&rec.ID, &rec.Title, &rec.Description, &budget, &start, &end, &contractor, &gallery,
		&rec.Status, &rec.Progress, &rec.IsPublished, &rec.CreatedAt, &rec.UpdatedAt); err != nil {
		return Record{}, err
	}
	if budget.Valid {
		value := budget.Float64
		rec.Budget = &value
	}
	if contractor.Valid {
		value := contractor.String
		rec.Contractor = &value
	}
	rec.StartDate, rec.EndDate = timePtr(start), timePtr(end)
	rec.GalleryURLs = []string{}
	if len(gallery) > 0 {
		if err := json.Unmarshal(gallery, &rec.GalleryURLs); err != nil {
			return Record{}, fmt.Errorf("galeria inwestycji %d: %w", rec.ID, err)
		}
		if rec.GalleryURLs == nil {
			rec.GalleryURLs = []string{}
		}
	}
	return rec, nil
}

func readNotFound(err error) error {
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

func (r *Repository) list(ctx context.Context, where string, args []any, limit, offset int) ([]Summary, error) {
	rows, err := r.db.QueryContext(ctx, "SELECT "+summaryColumns+" FROM investments"+where+listOrder,
		append(args, limit, offset)...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]Summary, 0)
	for rows.Next() {
		item, err := scanSummary(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

// ListPublished zwraca tylko opublikowane inwestycje; status "" oznacza wszystkie.
func (r *Repository) ListPublished(ctx context.Context, status Status, limit, offset int) ([]Summary, error) {
	if status == "" {
		return r.list(ctx, " WHERE is_published = 1", nil, limit, offset)
	}
	return r.list(ctx, " WHERE is_published = 1 AND status = ?", []any{status}, limit, offset)
}

func (r *Repository) ListAdmin(ctx context.Context, limit, offset int) ([]Summary, error) {
	return r.list(ctx, "", nil, limit, offset)
}

func (r *Repository) GetAdmin(ctx context.Context, id int64) (Record, error) {
	rec, err := scanRecord(r.db.QueryRowContext(ctx, "SELECT "+recordColumns+" FROM investments WHERE id = ?", id))
	return rec, readNotFound(err)
}

// GetPublished nie ujawnia ukrytych inwestycji: dla nich zwraca ErrNotFound.
func (r *Repository) GetPublished(ctx context.Context, id int64) (Investment, error) {
	rec, err := scanRecord(r.db.QueryRowContext(ctx,
		"SELECT "+recordColumns+" FROM investments WHERE id = ? AND is_published = 1", id))
	return rec.Investment, readNotFound(err)
}

func dateArg(value *time.Time) any {
	if value == nil {
		return nil
	}
	return value.Format(time.DateOnly)
}

func galleryArg(urls []string) (string, error) {
	if urls == nil {
		urls = []string{}
	}
	encoded, err := json.Marshal(urls)
	return string(encoded), err
}

// Create zapisuje inwestycję jako ukrytą (is_published ma w bazie wartość domyślną 0).
func (r *Repository) Create(ctx context.Context, item Investment) (int64, error) {
	gallery, err := galleryArg(item.GalleryURLs)
	if err != nil {
		return 0, err
	}
	result, err := r.db.ExecContext(ctx, `INSERT INTO investments
		(title, description, budget, start_date, end_date, contractor, gallery_urls, status, progress)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		item.Title, item.Description, item.Budget, dateArg(item.StartDate), dateArg(item.EndDate),
		item.Contractor, gallery, item.Status, item.Progress)
	if err != nil {
		return 0, fmt.Errorf("zapis inwestycji: %w", err)
	}
	return result.LastInsertId()
}

func (r *Repository) Update(ctx context.Context, id int64, item Investment) error {
	gallery, err := galleryArg(item.GalleryURLs)
	if err != nil {
		return err
	}
	return r.withLocked(ctx, id, func(tx *sql.Tx, _ bool) error {
		_, err := tx.ExecContext(ctx, `UPDATE investments SET title = ?, description = ?, budget = ?,
			start_date = ?, end_date = ?, contractor = ?, gallery_urls = ?, status = ?, progress = ?
			WHERE id = ?`,
			item.Title, item.Description, item.Budget, dateArg(item.StartDate), dateArg(item.EndDate),
			item.Contractor, gallery, item.Status, item.Progress, id)
		return err
	})
}

// SetPublished jest idempotentne: powtórzenie tej samej wartości nic nie zmienia.
func (r *Repository) SetPublished(ctx context.Context, id int64, published bool) error {
	return r.withLocked(ctx, id, func(tx *sql.Tx, current bool) error {
		if current == published {
			return nil
		}
		_, err := tx.ExecContext(ctx, "UPDATE investments SET is_published = ? WHERE id = ?", published, id)
		return err
	})
}

func (r *Repository) withLocked(ctx context.Context, id int64, change func(*sql.Tx, bool) error) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var published bool
	if err := tx.QueryRowContext(ctx, "SELECT is_published FROM investments WHERE id = ? FOR UPDATE", id).Scan(&published); err != nil {
		return readNotFound(err)
	}
	if err := change(tx, published); err != nil {
		return err
	}
	return tx.Commit()
}
