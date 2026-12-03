package investments

import "testing"

func TestValidateProgressBoundsAndStatus(t *testing.T) {
	base := Investment{
		Title: "Termomodernizacja", Description: "Opis prac",
		Status: StatusPlanning, Progress: 0,
	}
	for _, progress := range []int{0, 100} {
		investment := base
		investment.Progress = progress
		if err := investment.Validate(); err != nil {
			t.Fatalf("valid progress %d rejected: %v", progress, err)
		}
	}
	for _, progress := range []int{-1, 101} {
		investment := base
		investment.Progress = progress
		if err := investment.Validate(); err == nil {
			t.Fatalf("invalid progress %d accepted", progress)
		}
	}
	base.Status = "UNKNOWN"
	if err := base.Validate(); err == nil {
		t.Fatal("invalid status accepted")
	}
}
