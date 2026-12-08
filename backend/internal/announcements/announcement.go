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

type Input struct {
	Type                Type       `json:"type"`
	Title               string     `json:"title"`
	Slug                string     `json:"slug"`
	Content             string     `json:"content"`
	DeadlineAt          *time.Time `json:"deadline_at"`
	PremisesDescription *string    `json:"premises_description"`
	ContactInfo         *string    `json:"contact_info"`
}

type ValidationErrors map[string]string

func (ValidationErrors) Error() string { return "nieprawidłowe dane ogłoszenia" }

func trimOptional(value *string) *string {
	if value == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*value)
	return &trimmed
}

func (input Input) Normalize() (Announcement, error) {
	item := Announcement{
		Type: input.Type, Title: strings.TrimSpace(input.Title), Slug: strings.TrimSpace(input.Slug),
		Content: strings.TrimSpace(input.Content), Status: StatusDraft,
		PremisesDescription: trimOptional(input.PremisesDescription), ContactInfo: trimOptional(input.ContactInfo),
	}
	if input.DeadlineAt != nil {
		deadline := input.DeadlineAt.UTC().Truncate(time.Second)
		item.DeadlineAt = &deadline
	}
	return item, item.Validate()
}

func (kind Type) Valid() bool { return kind == TypeTender || kind == TypeRental }

func (a Announcement) Validate() error {
	const textMaxBytes = 65535
	fields := make(ValidationErrors)
	if !a.Type.Valid() {
		fields["type"] = "Wybierz przetarg lub wynajem."
	}
	if a.Status != StatusDraft && a.Status != StatusPublished && a.Status != StatusArchived {
		fields["status"] = "Nieprawidłowy status ogłoszenia."
	}
	if strings.TrimSpace(a.Title) == "" || utf8.RuneCountInString(a.Title) > 200 {
		fields["title"] = "Podaj tytuł o długości do 200 znaków."
	}
	if !slugPattern.MatchString(a.Slug) || len(a.Slug) > 220 {
		fields["slug"] = "Podaj do 220 znaków: małe litery bez polskich znaków, cyfry i pojedyncze myślniki."
	}
	switch {
	case a.Type == TypeTender && strings.TrimSpace(a.Content) == "":
		fields["content"] = "Podaj opis przetargu."
	case len(a.Content) > textMaxBytes:
		fields["content"] = "Opis ogłoszenia przekracza 65 535 bajtów."
	}

	switch a.Type {
	case TypeTender:
		if a.DeadlineAt == nil || a.DeadlineAt.UTC().Year() < 1000 || a.DeadlineAt.UTC().Year() > 9999 {
			fields["deadline_at"] = "Podaj prawidłowy termin przetargu."
		}
		if a.PremisesDescription != nil {
			fields["premises_description"] = "Opis lokalu dotyczy ofert wynajmu."
		}
		if a.ContactInfo != nil {
			fields["contact_info"] = "Dane kontaktowe w tym polu dotyczą ofert wynajmu."
		}
	case TypeRental:
		if a.DeadlineAt != nil {
			fields["deadline_at"] = "Oferta wynajmu nie ma terminu składania ofert."
		}
		if a.PremisesDescription == nil || strings.TrimSpace(*a.PremisesDescription) == "" || len(*a.PremisesDescription) > textMaxBytes {
			fields["premises_description"] = "Podaj opis lokalu o długości do 65 535 bajtów."
		}
		if a.ContactInfo == nil || strings.TrimSpace(*a.ContactInfo) == "" || len(*a.ContactInfo) > textMaxBytes {
			fields["contact_info"] = "Podaj dane kontaktowe o długości do 65 535 bajtów."
		}
	}
	if len(fields) != 0 {
		return fields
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

type AdminSummary struct {
	ID         int64      `json:"id"`
	Type       Type       `json:"type"`
	Title      string     `json:"title"`
	Status     Status     `json:"status"`
	DeadlineAt *time.Time `json:"deadline_at"`
}

type CalendarDeadline struct {
	ID       string    `json:"id"`
	Category string    `json:"category"`
	Title    string    `json:"title"`
	StartsAt time.Time `json:"starts_at"`
	EndsAt   time.Time `json:"ends_at"`
	Href     string    `json:"href"`
}
