package investments

import (
	"errors"
	"math"
	"strings"
	"time"
	"unicode/utf8"
)

type Status string

const (
	StatusPlanning   Status = "PLANNING"
	StatusInProgress Status = "IN_PROGRESS"
	StatusCompleted  Status = "COMPLETED"
	StatusOnHold     Status = "ON_HOLD"
)

type Investment struct {
	ID          int64      `json:"id"`
	Title       string     `json:"title"`
	Description string     `json:"description"`
	Budget      *float64   `json:"budget"`
	StartDate   *time.Time `json:"start_date"`
	EndDate     *time.Time `json:"end_date"`
	Contractor  *string    `json:"contractor"`
	GalleryURLs []string   `json:"gallery_urls"`
	Status      Status     `json:"status"`
	Progress    int        `json:"progress"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

func (i Investment) Validate() error {
	if strings.TrimSpace(i.Title) == "" || utf8.RuneCountInString(i.Title) > 200 {
		return errors.New("title is required and must be at most 200 characters")
	}
	if strings.TrimSpace(i.Description) == "" {
		return errors.New("description is required")
	}
	switch i.Status {
	case StatusPlanning, StatusInProgress, StatusCompleted, StatusOnHold:
	default:
		return errors.New("status must be PLANNING, IN_PROGRESS, COMPLETED or ON_HOLD")
	}
	if i.Progress < 0 || i.Progress > 100 {
		return errors.New("progress must be between 0 and 100")
	}
	if i.Budget != nil && (math.IsNaN(*i.Budget) || math.IsInf(*i.Budget, 0) || *i.Budget < 0) {
		return errors.New("budget must be a non-negative finite amount")
	}
	if i.StartDate != nil && i.EndDate != nil && i.EndDate.Before(*i.StartDate) {
		return errors.New("end_date cannot be earlier than start_date")
	}
	for _, galleryURL := range i.GalleryURLs {
		if strings.TrimSpace(galleryURL) == "" {
			return errors.New("gallery_urls cannot contain empty URLs")
		}
	}
	return nil
}
