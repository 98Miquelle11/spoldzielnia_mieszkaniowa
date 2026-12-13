package investments

import (
	"math"
	"net/url"
	"strings"
	"time"
	"unicode/utf8"
)

const (
	maxDescriptionRunes = 10000
	maxContractorRunes  = 255
	maxGalleryURLs      = 20
	maxGalleryURLBytes  = 2048
	maxBudget           = 999999999999.99 // DECIMAL(14,2)
)

// ValidationErrors mapuje nazwę pola JSON na komunikat dla użytkownika.
type ValidationErrors map[string]string

func (e ValidationErrors) Error() string { return "invalid investment" }

// Input to ciało żądania tworzenia i edycji inwestycji. Daty to RRRR-MM-DD.
// Publikacja nie jest częścią formularza: służy do niej osobna operacja.
type Input struct {
	Title       string   `json:"title"`
	Description string   `json:"description"`
	Budget      *float64 `json:"budget"`
	StartDate   *string  `json:"start_date"`
	EndDate     *string  `json:"end_date"`
	Contractor  *string  `json:"contractor"`
	GalleryURLs []string `json:"gallery_urls"`
	Status      Status   `json:"status"`
	Progress    int      `json:"progress"`
}

func parseDate(errs ValidationErrors, field string, raw *string) *time.Time {
	if raw == nil || strings.TrimSpace(*raw) == "" {
		return nil
	}
	date, err := time.Parse(time.DateOnly, strings.TrimSpace(*raw))
	if err != nil || date.Year() < 1900 || date.Year() > 2200 {
		errs[field] = "Podaj datę w formacie RRRR-MM-DD (lata 1900–2200)."
		return nil
	}
	return &date
}

// Normalize czyści dane, sprawdza reguły pól i zwraca Investment gotowe do zapisu.
// Błąd ma typ ValidationErrors.
func (in Input) Normalize() (Investment, error) {
	errs := ValidationErrors{}
	item := Investment{
		Title:       strings.TrimSpace(in.Title),
		Description: strings.TrimSpace(in.Description),
		Status:      in.Status,
		Progress:    in.Progress,
		GalleryURLs: []string{},
	}

	if item.Title == "" {
		errs["title"] = "Tytuł jest wymagany."
	} else if utf8.RuneCountInString(item.Title) > 200 {
		errs["title"] = "Tytuł: maksymalnie 200 znaków."
	}
	if item.Description == "" {
		errs["description"] = "Opis jest wymagany."
	} else if utf8.RuneCountInString(item.Description) > maxDescriptionRunes {
		errs["description"] = "Opis: maksymalnie 10000 znaków."
	}

	switch item.Status {
	case StatusPlanning, StatusInProgress, StatusCompleted, StatusOnHold:
	default:
		errs["status"] = "Wybierz status: PLANNING, IN_PROGRESS, COMPLETED albo ON_HOLD."
	}
	if item.Progress < 0 || item.Progress > 100 {
		errs["progress"] = "Postęp musi mieścić się w zakresie 0–100."
	} else if item.Status == StatusPlanning && item.Progress != 0 {
		errs["progress"] = "Inwestycja w planowaniu ma postęp 0%."
	} else if item.Status == StatusCompleted && item.Progress != 100 {
		errs["progress"] = "Zakończona inwestycja ma postęp 100%."
	}

	if in.Budget != nil {
		budget := *in.Budget
		if math.IsNaN(budget) || math.IsInf(budget, 0) || budget < 0 || budget > maxBudget {
			errs["budget"] = "Budżet musi być kwotą od 0 do 999 999 999 999,99."
		} else {
			rounded := math.Round(budget*100) / 100
			item.Budget = &rounded
		}
	}

	item.StartDate = parseDate(errs, "start_date", in.StartDate)
	item.EndDate = parseDate(errs, "end_date", in.EndDate)
	if item.StartDate != nil && item.EndDate != nil && item.EndDate.Before(*item.StartDate) {
		errs["end_date"] = "Data zakończenia nie może być wcześniejsza niż data rozpoczęcia."
	}

	if in.Contractor != nil {
		contractor := strings.TrimSpace(*in.Contractor)
		switch {
		case contractor == "":
		case utf8.RuneCountInString(contractor) > maxContractorRunes:
			errs["contractor"] = "Wykonawca: maksymalnie 255 znaków."
		default:
			item.Contractor = &contractor
		}
	}

	if len(in.GalleryURLs) > maxGalleryURLs {
		errs["gallery_urls"] = "Galeria może zawierać najwyżej 20 adresów."
	} else {
		for _, raw := range in.GalleryURLs {
			link := strings.TrimSpace(raw)
			parsed, err := url.Parse(link)
			scheme := ""
			if err == nil {
				scheme = strings.ToLower(parsed.Scheme)
			}
			if err != nil || len(link) > maxGalleryURLBytes || (scheme != "http" && scheme != "https") ||
				parsed.Host == "" || parsed.User != nil {
				errs["gallery_urls"] = "Każdy adres zdjęcia musi być poprawnym adresem HTTP lub HTTPS (do 2048 znaków)."
				break
			}
			item.GalleryURLs = append(item.GalleryURLs, link)
		}
	}

	if len(errs) > 0 {
		return Investment{}, errs
	}
	// Ostatnia siatka bezpieczeństwa: reguły z istniejącego modelu.
	if err := item.Validate(); err != nil {
		return Investment{}, ValidationErrors{"form": err.Error()}
	}
	return item, nil
}
