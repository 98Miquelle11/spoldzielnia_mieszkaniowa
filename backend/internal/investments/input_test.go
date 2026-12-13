package investments

import (
	"errors"
	"strings"
	"testing"
)

func ptr[T any](v T) *T { return &v }

func validInput() Input {
	return Input{
		Title: "  Remont dachu  ", Description: "Wymiana pokrycia", Status: StatusInProgress, Progress: 40,
		Budget: ptr(1234.567), StartDate: ptr("2030-03-01"), EndDate: ptr("2030-09-30"),
		Contractor: ptr("  Dach-Bud  "), GalleryURLs: []string{" https://example.test/a.jpg "},
	}
}

func TestInputNormalizeCleansValues(t *testing.T) {
	item, err := validInput().Normalize()
	if err != nil {
		t.Fatal(err)
	}
	if item.Title != "Remont dachu" || *item.Contractor != "Dach-Bud" || *item.Budget != 1234.57 {
		t.Fatalf("niepoprawne czyszczenie: %+v", item)
	}
	if item.StartDate.Format("2006-01-02") != "2030-03-01" || item.GalleryURLs[0] != "https://example.test/a.jpg" {
		t.Fatalf("niepoprawne daty lub galeria: %+v", item)
	}
}

func TestInputNormalizeOptionalFieldsMayBeEmpty(t *testing.T) {
	in := Input{Title: "Plac zabaw", Description: "Nowe urządzenia", Status: StatusPlanning,
		StartDate: ptr(" "), Contractor: ptr("  ")}
	item, err := in.Normalize()
	if err != nil {
		t.Fatal(err)
	}
	if item.StartDate != nil || item.Contractor != nil || item.Budget != nil || item.GalleryURLs == nil || len(item.GalleryURLs) != 0 {
		t.Fatalf("puste pola opcjonalne powinny być nil, galeria pustą listą: %+v", item)
	}
}

func TestInputNormalizeFieldErrors(t *testing.T) {
	cases := []struct {
		name   string
		mutate func(*Input)
		field  string
	}{
		{"pusty tytuł", func(i *Input) { i.Title = "   " }, "title"},
		{"za długi tytuł", func(i *Input) { i.Title = strings.Repeat("ż", 201) }, "title"},
		{"pusty opis", func(i *Input) { i.Description = "" }, "description"},
		{"nieznany status", func(i *Input) { i.Status = "DONE" }, "status"},
		{"postęp ponad 100", func(i *Input) { i.Progress = 101 }, "progress"},
		{"postęp ujemny", func(i *Input) { i.Progress = -1 }, "progress"},
		{"planowana z postępem", func(i *Input) { i.Status = StatusPlanning; i.Progress = 10 }, "progress"},
		{"zakończona bez 100%", func(i *Input) { i.Status = StatusCompleted; i.Progress = 99 }, "progress"},
		{"ujemny budżet", func(i *Input) { i.Budget = ptr(-1.0) }, "budget"},
		{"zbyt duży budżet", func(i *Input) { i.Budget = ptr(1e13) }, "budget"},
		{"zła data", func(i *Input) { i.StartDate = ptr("01.03.2030") }, "start_date"},
		{"nieistniejąca data", func(i *Input) { i.EndDate = ptr("2030-02-30") }, "end_date"},
		{"koniec przed startem", func(i *Input) { i.EndDate = ptr("2030-02-28") }, "end_date"},
		{"za długi wykonawca", func(i *Input) { i.Contractor = ptr(strings.Repeat("a", 256)) }, "contractor"},
		{"galeria javascript", func(i *Input) { i.GalleryURLs = []string{"javascript:alert(1)"} }, "gallery_urls"},
		{"galeria bez hosta", func(i *Input) { i.GalleryURLs = []string{"https:///a.jpg"} }, "gallery_urls"},
		{"galeria z hasłem", func(i *Input) { i.GalleryURLs = []string{"https://u:p@example.test/a.jpg"} }, "gallery_urls"},
		{"pusty adres w galerii", func(i *Input) { i.GalleryURLs = []string{"  "} }, "gallery_urls"},
		{"za dużo zdjęć", func(i *Input) { i.GalleryURLs = make([]string, 21) }, "gallery_urls"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			in := validInput()
			tc.mutate(&in)
			_, err := in.Normalize()
			var fields ValidationErrors
			if !errors.As(err, &fields) || fields[tc.field] == "" {
				t.Fatalf("oczekiwano błędu pola %q, otrzymano %v", tc.field, err)
			}
		})
	}
}

func TestInputNormalizeEqualDatesAllowed(t *testing.T) {
	in := validInput()
	in.StartDate, in.EndDate = ptr("2030-05-05"), ptr("2030-05-05")
	if _, err := in.Normalize(); err != nil {
		t.Fatalf("ta sama data początku i końca powinna być dozwolona: %v", err)
	}
}
