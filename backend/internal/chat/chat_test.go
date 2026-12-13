package chat

import (
	"errors"
	"strings"
	"testing"
)

func TestNormalizeBody(t *testing.T) {
	got, err := NormalizeBody("  Dzień dobry\r\ndrugi wiersz \r\n")
	if err != nil || got != "Dzień dobry\ndrugi wiersz" {
		t.Fatalf("got %q, %v", got, err)
	}
	if _, err := NormalizeBody(strings.Repeat("ż", MaxBodyRunes)); err != nil {
		t.Fatalf("limit znaków (nie bajtów) powinien być dozwolony: %v", err)
	}
}

func TestNormalizeBodyRejects(t *testing.T) {
	cases := map[string]error{
		"":                                  ErrEmptyBody,
		" \n\t ":                            ErrEmptyBody,
		strings.Repeat("a", MaxBodyRunes+1): ErrBodyTooLong,
		"zły\x00znak":                       ErrBodyInvalid,
		"escape\x1b[31m":                    ErrBodyInvalid,
		"nieprawidłowy utf-8 \xff\xfe":      ErrBodyInvalid,
	}
	for input, want := range cases {
		if _, err := NormalizeBody(input); !errors.Is(err, want) {
			t.Errorf("NormalizeBody(%q) = %v, oczekiwano %v", input, err, want)
		}
	}
}

func TestAuthorLabelHidesEmail(t *testing.T) {
	if got := AuthorLabel(false, 12); got != "Mieszkaniec #12" {
		t.Fatal(got)
	}
	if got := AuthorLabel(true, 1); got != "Administrator" {
		t.Fatal(got)
	}
}
