package announcements

import (
	"errors"
	"math"
	"net/url"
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

type ProcedureStatus string

const (
	ProcedureAnnounced  ProcedureStatus = "ANNOUNCED"
	ProcedureInProgress ProcedureStatus = "IN_PROGRESS"
	ProcedureEvaluation ProcedureStatus = "EVALUATION"
	ProcedureClosed     ProcedureStatus = "CLOSED"
	ProcedureCancelled  ProcedureStatus = "CANCELLED"
)

type RentalType string

const (
	RentalPremises     RentalType = "PREMISES"
	RentalParkingSpace RentalType = "PARKING_SPACE"
	RentalRoom         RentalType = "ROOM"
)

type Availability string

const (
	AvailabilityAvailable Availability = "AVAILABLE"
	AvailabilityReserved  Availability = "RESERVED"
	AvailabilityRented    Availability = "RENTED"
)

type Document struct {
	ID       int64  `json:"id,omitempty"`
	Name     string `json:"name"`
	URL      string `json:"url"`
	FileType string `json:"file_type"`
}

type PublicDocument struct {
	ID          int64  `json:"id"`
	Name        string `json:"name"`
	FileType    string `json:"file_type"`
	DownloadURL string `json:"download_url"`
}

type Announcement struct {
	ID                  int64           `json:"id"`
	Type                Type            `json:"type"`
	Title               string          `json:"title"`
	Slug                string          `json:"slug"`
	Content             string          `json:"content"`
	Status              Status          `json:"status"`
	PublishedAt         *time.Time      `json:"published_at"`
	DeadlineAt          *time.Time      `json:"deadline_at"`
	ProcedureStatus     ProcedureStatus `json:"procedure_status"`
	RentalType          *RentalType     `json:"rental_type"`
	Area                *float64        `json:"area"`
	Price               *float64        `json:"price"`
	Availability        *Availability   `json:"availability"`
	PremisesDescription *string         `json:"premises_description"`
	ContactInfo         *string         `json:"contact_info"`
	Documents           []Document      `json:"documents"`
	CreatedAt           time.Time       `json:"created_at"`
	UpdatedAt           time.Time       `json:"updated_at"`
}

type Input struct {
	Type                Type            `json:"type"`
	Title               string          `json:"title"`
	Slug                string          `json:"slug"`
	Content             string          `json:"content"`
	DeadlineAt          *time.Time      `json:"deadline_at"`
	ProcedureStatus     ProcedureStatus `json:"procedure_status"`
	RentalType          *RentalType     `json:"rental_type"`
	Area                *float64        `json:"area"`
	Price               *float64        `json:"price"`
	Availability        *Availability   `json:"availability"`
	PremisesDescription *string         `json:"premises_description"`
	ContactInfo         *string         `json:"contact_info"`
	Documents           []Document      `json:"documents"`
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
	procedureStatus := input.ProcedureStatus
	if procedureStatus == "" {
		procedureStatus = ProcedureAnnounced
	}
	rentalType := input.RentalType
	if input.Type == TypeRental && rentalType == nil {
		value := RentalPremises
		rentalType = &value
	}
	availability := input.Availability
	if input.Type == TypeRental && availability == nil {
		value := AvailabilityAvailable
		availability = &value
	}
	item := Announcement{
		Type: input.Type, Title: strings.TrimSpace(input.Title), Slug: strings.TrimSpace(input.Slug),
		Content: strings.TrimSpace(input.Content), Status: StatusDraft, ProcedureStatus: procedureStatus,
		RentalType: rentalType, Area: input.Area, Price: input.Price, Availability: availability,
		PremisesDescription: trimOptional(input.PremisesDescription), ContactInfo: trimOptional(input.ContactInfo),
		Documents: input.Documents,
	}
	for i := range item.Documents {
		item.Documents[i].Name = strings.TrimSpace(item.Documents[i].Name)
		item.Documents[i].URL = strings.TrimSpace(item.Documents[i].URL)
		item.Documents[i].FileType = strings.TrimSpace(item.Documents[i].FileType)
	}
	if input.DeadlineAt != nil {
		deadline := input.DeadlineAt.UTC().Truncate(time.Second)
		item.DeadlineAt = &deadline
	}
	return item, item.Validate()
}

func (kind Type) Valid() bool { return kind == TypeTender || kind == TypeRental }

func (status ProcedureStatus) Valid() bool {
	switch status {
	case ProcedureAnnounced, ProcedureInProgress, ProcedureEvaluation, ProcedureClosed, ProcedureCancelled:
		return true
	default:
		return false
	}
}

func (kind RentalType) Valid() bool {
	return kind == RentalPremises || kind == RentalParkingSpace || kind == RentalRoom
}

func (availability Availability) Valid() bool {
	return availability == AvailabilityAvailable || availability == AvailabilityReserved || availability == AvailabilityRented
}

func hasCentPrecision(value float64) bool {
	return math.Round(value*100)/100 == value
}

func (a Announcement) Validate() error {
	const textMaxBytes = 65535
	fields := make(ValidationErrors)
	if !a.Type.Valid() {
		fields["type"] = "Wybierz przetarg lub wynajem."
	}
	if a.Status != StatusDraft && a.Status != StatusPublished && a.Status != StatusArchived {
		fields["status"] = "Nieprawidłowy status ogłoszenia."
	}
	if !a.ProcedureStatus.Valid() {
		fields["procedure_status"] = "Wybierz prawidłowy status postępowania."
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
		if a.RentalType != nil || a.Area != nil || a.Price != nil || a.Availability != nil {
			fields["rental_type"] = "Parametry wynajmu dotyczą wyłącznie ofert wynajmu."
		}
		if len(a.Documents) > 10 {
			fields["documents"] = "Do przetargu można dodać najwyżej 10 dokumentów."
		}
		for _, document := range a.Documents {
			if strings.TrimSpace(document.Name) == "" || utf8.RuneCountInString(document.Name) > 255 {
				fields["documents"] = "Każdy dokument musi mieć nazwę o długości do 255 znaków."
				break
			}
			parsed, err := url.Parse(document.URL)
			if err != nil || (strings.ToLower(parsed.Scheme) != "https" && strings.ToLower(parsed.Scheme) != "http") ||
				parsed.Host == "" || parsed.User != nil || len(document.URL) > 2048 {
				fields["documents"] = "Dokument musi mieć prawidłowy adres HTTP lub HTTPS."
				break
			}
			if strings.TrimSpace(document.FileType) == "" || utf8.RuneCountInString(document.FileType) > 80 {
				fields["documents"] = "Podaj typ pliku o długości do 80 znaków."
				break
			}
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
		if a.RentalType == nil || !a.RentalType.Valid() {
			fields["rental_type"] = "Wybierz rodzaj oferty wynajmu."
		}
		if a.Availability == nil || !a.Availability.Valid() {
			fields["availability"] = "Wybierz dostępność oferty."
		}
		if a.Area != nil && (math.IsNaN(*a.Area) || math.IsInf(*a.Area, 0) || *a.Area <= 0 ||
			*a.Area > 99999999.99 || !hasCentPrecision(*a.Area)) {
			fields["area"] = "Powierzchnia musi być większa od zera i mieć najwyżej dwa miejsca po przecinku."
		}
		if a.Price != nil && (math.IsNaN(*a.Price) || math.IsInf(*a.Price, 0) || *a.Price < 0 || *a.Price > 9999999999.99) {
			fields["price"] = "Cena musi być nieujemna i mieścić się w zakresie do 9 999 999 999,99."
		} else if a.Price != nil && !hasCentPrecision(*a.Price) {
			fields["price"] = "Cena może mieć najwyżej dwa miejsca po przecinku."
		}
		if len(a.Documents) > 0 {
			fields["documents"] = "Dokumenty można dołączać wyłącznie do przetargów."
		}
	}
	if len(fields) != 0 {
		return fields
	}
	return nil
}

type PublicDTO struct {
	ID              int64           `json:"id"`
	Type            Type            `json:"type"`
	Title           string          `json:"title"`
	DeadlineAt      *time.Time      `json:"deadline_at"`
	ProcedureStatus ProcedureStatus `json:"procedure_status"`
	RentalType      *RentalType     `json:"rental_type,omitempty"`
	Area            *float64        `json:"area,omitempty"`
	Price           *float64        `json:"price,omitempty"`
	Availability    *Availability   `json:"availability,omitempty"`
	DetailsURL      string          `json:"details_url"`
}

type PublicDetailsDTO struct {
	ID                  int64            `json:"id"`
	Type                Type             `json:"type"`
	Title               string           `json:"title"`
	Slug                string           `json:"slug"`
	Content             string           `json:"content"`
	DeadlineAt          *time.Time       `json:"deadline_at"`
	ProcedureStatus     ProcedureStatus  `json:"procedure_status"`
	RentalType          *RentalType      `json:"rental_type,omitempty"`
	Area                *float64         `json:"area,omitempty"`
	Price               *float64         `json:"price,omitempty"`
	Availability        *Availability    `json:"availability,omitempty"`
	PremisesDescription *string          `json:"premises_description,omitempty"`
	ContactInfo         *string          `json:"contact_info,omitempty"`
	Documents           []PublicDocument `json:"documents"`
}

type AdminSummary struct {
	ID              int64           `json:"id"`
	Type            Type            `json:"type"`
	Title           string          `json:"title"`
	Status          Status          `json:"status"`
	DeadlineAt      *time.Time      `json:"deadline_at"`
	ProcedureStatus ProcedureStatus `json:"procedure_status"`
	RentalType      *RentalType     `json:"rental_type,omitempty"`
	Area            *float64        `json:"area,omitempty"`
	Price           *float64        `json:"price,omitempty"`
	Availability    *Availability   `json:"availability,omitempty"`
}

type CalendarDeadline struct {
	ID       string    `json:"id"`
	Category string    `json:"category"`
	Title    string    `json:"title"`
	StartsAt time.Time `json:"starts_at"`
	EndsAt   time.Time `json:"ends_at"`
	Href     string    `json:"href"`
}
