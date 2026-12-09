package announcements

import (
	"errors"
	"testing"
	"time"
)

func TestValidateEnforcesFieldsByType(t *testing.T) {
	premises, contact := "Lokal użytkowy, 40 m²", "kontakt@example.test"
	deadline := time.Date(2026, 12, 20, 12, 0, 0, 0, time.UTC)
	rentalType, availability := RentalPremises, AvailabilityAvailable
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
				Content: "Opis", Status: StatusDraft, DeadlineAt: &deadline, ProcedureStatus: ProcedureAnnounced,
			},
		},
		{
			name: "rental without deadline",
			announcement: Announcement{
				Type: TypeRental, Title: "Lokal", Slug: "lokal",
				Content: "Opis", Status: StatusDraft,
				PremisesDescription: &premises, ContactInfo: &contact, ProcedureStatus: ProcedureAnnounced,
				RentalType: &rentalType, Availability: &availability,
			},
		},
		{
			name: "rental missing contact",
			announcement: Announcement{
				Type: TypeRental, Title: "Lokal", Slug: "lokal",
				Content: "Opis", Status: StatusDraft, PremisesDescription: &premises,
				ProcedureStatus: ProcedureAnnounced, RentalType: &rentalType, Availability: &availability,
			},
			wantErr: true,
		},
		{
			name: "rental cannot have deadline",
			announcement: Announcement{
				Type: TypeRental, Title: "Lokal", Slug: "lokal",
				Content: "Opis", Status: StatusDraft, DeadlineAt: &deadline,
				PremisesDescription: &premises, ContactInfo: &contact, ProcedureStatus: ProcedureAnnounced,
				RentalType: &rentalType, Availability: &availability,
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

func TestNormalizeRentalDefaultsAndValidatesDocumentTargets(t *testing.T) {
	premises, contact := "Pomieszczenie", "biuro@example.test"
	rental, err := (Input{
		Type: TypeRental, Title: "Oferta", Slug: "oferta",
		PremisesDescription: &premises, ContactInfo: &contact,
	}).Normalize()
	if err != nil {
		t.Fatal(err)
	}
	if rental.RentalType == nil || *rental.RentalType != RentalPremises ||
		rental.Availability == nil || *rental.Availability != AvailabilityAvailable {
		t.Fatalf("rental defaults missing: %+v", rental)
	}

	area := 40.555
	_, err = (Input{
		Type: TypeRental, Title: "Oferta", Slug: "oferta", Area: &area,
		PremisesDescription: &premises, ContactInfo: &contact,
	}).Normalize()
	var fields ValidationErrors
	if !errors.As(err, &fields) || fields["area"] == "" {
		t.Fatalf("area with excess precision accepted: %v", err)
	}

	deadline := time.Date(2026, 12, 20, 12, 0, 0, 0, time.UTC)
	_, err = (Input{
		Type: TypeTender, Title: "Przetarg", Slug: "przetarg", Content: "Opis",
		DeadlineAt: &deadline,
		Documents:  []Document{{Name: "Niebezpieczny link", URL: "javascript:alert(1)", FileType: "PDF"}},
	}).Normalize()
	if !errors.As(err, &fields) || fields["documents"] == "" {
		t.Fatalf("unsafe document URL accepted: %v", err)
	}
}
