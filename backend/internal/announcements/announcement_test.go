package announcements

import (
	"testing"
	"time"
)

func TestValidateEnforcesFieldsByType(t *testing.T) {
	premises, contact := "Lokal użytkowy, 40 m²", "kontakt@example.test"
	deadline := time.Date(2026, 12, 20, 12, 0, 0, 0, time.UTC)
	tests := []struct {
		name         string
		announcement Announcement
		wantErr      bool
	}{
		{
			name: "tender requires deadline",
			announcement: Announcement{
				Type: TypeTender, Title: "Przetarg", Slug: "przetarg",
				Content: "Opis", Status: StatusDraft,
			},
			wantErr: true,
		},
		{
			name: "tender with deadline",
			announcement: Announcement{
				Type: TypeTender, Title: "Przetarg", Slug: "przetarg",
				Content: "Opis", Status: StatusDraft, DeadlineAt: &deadline,
			},
		},
		{
			name: "rental without deadline",
			announcement: Announcement{
				Type: TypeRental, Title: "Lokal", Slug: "lokal",
				Content: "Opis", Status: StatusDraft,
				PremisesDescription: &premises, ContactInfo: &contact,
			},
		},
		{
			name: "rental missing contact",
			announcement: Announcement{
				Type: TypeRental, Title: "Lokal", Slug: "lokal",
				Content: "Opis", Status: StatusDraft, PremisesDescription: &premises,
			},
			wantErr: true,
		},
		{
			name: "rental cannot have deadline",
			announcement: Announcement{
				Type: TypeRental, Title: "Lokal", Slug: "lokal",
				Content: "Opis", Status: StatusDraft, DeadlineAt: &deadline,
				PremisesDescription: &premises, ContactInfo: &contact,
			},
			wantErr: true,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.announcement.Validate(); (err != nil) != tt.wantErr {
				t.Fatalf("Validate() error = %v, wantErr %v", err, tt.wantErr)
			}
		})
	}
}
