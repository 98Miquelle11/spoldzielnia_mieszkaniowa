package announcements

import (
	"errors"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

var (
	ErrNotFound = errors.New("announcement not found")
	slugPattern = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)
)

type Type string

const (
	TypeTender Type = "TENDER"
	TypeRental Type = "RENTAL"
)

type Status string

const (
	StatusDraft     Status = "DRAFT"
	StatusPublished Status = "PUBLISHED"
	StatusArchived  Status = "ARCHIVED"
)

type Announcement struct {
	ID                  int64      `json:"id"`
	Type                Type       `json:"type"`
	Title               string     `json:"title"`
	Slug                string     `json:"slug"`
	Content             string     `json:"content"`
	Status              Status     `json:"status"`
	PublishedAt         *time.Time `json:"published_at"`
	DeadlineAt          *time.Time `json:"deadline_at"`
	PremisesDescription *string    `json:"premises_description"`
	ContactInfo         *string    `json:"contact_info"`
	CreatedAt           time.Time  `json:"created_at"`
	UpdatedAt           time.Time  `json:"updated_at"`
}

func (a Announcement) Validate() error {
	if a.Type != TypeTender && a.Type != TypeRental {
		return errors.New("type must be TENDER or RENTAL")
	}
	if a.Status != StatusDraft && a.Status != StatusPublished && a.Status != StatusArchived {
		return errors.New("status must be DRAFT, PUBLISHED or ARCHIVED")
	}
	if strings.TrimSpace(a.Title) == "" || utf8.RuneCountInString(a.Title) > 200 {
		return errors.New("title is required and must be at most 200 characters")
	}
	if !slugPattern.MatchString(a.Slug) || len(a.Slug) > 220 {
		return errors.New("slug must contain lowercase letters, digits and hyphens")
	}
	if strings.TrimSpace(a.Content) == "" {
		return errors.New("content is required")
	}
	if a.Type == TypeTender {
		if a.DeadlineAt == nil || a.DeadlineAt.IsZero() {
			return errors.New("tender deadline_at is required")
		}
		if a.PremisesDescription != nil || a.ContactInfo != nil {
			return errors.New("tender announcements cannot have rental-only fields")
		}
		return nil
	}
	if a.DeadlineAt != nil {
		return errors.New("rental announcements cannot have a deadline")
	}
	if a.PremisesDescription == nil || strings.TrimSpace(*a.PremisesDescription) == "" {
		return errors.New("rental premises_description is required")
	}
	if a.ContactInfo == nil || strings.TrimSpace(*a.ContactInfo) == "" {
		return errors.New("rental contact_info is required")
	}
	return nil
}

type PublicDTO struct {
	ID         int64      `json:"id"`
	Type       Type       `json:"type"`
	Title      string     `json:"title"`
	DeadlineAt *time.Time `json:"deadline_at"`
	DetailsURL string     `json:"details_url"`
}

type PublicDetailsDTO struct {
	ID                  int64      `json:"id"`
	Type                Type       `json:"type"`
	Title               string     `json:"title"`
	Slug                string     `json:"slug"`
	Content             string     `json:"content"`
	DeadlineAt          *time.Time `json:"deadline_at"`
	PremisesDescription *string    `json:"premises_description,omitempty"`
	ContactInfo         *string    `json:"contact_info,omitempty"`
}
