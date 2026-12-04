package app

import (
	"bytes"
	"errors"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRequestUploadValidatesFiles(t *testing.T) {
	for _, tc := range []struct {
		name, filename string
		data           []byte
		files          int
		wantError      string
	}{
		{"valid", "wzór.pdf", []byte("%PDF-1.6\n"), 1, ""},
		{"wrong type", "raport.pdf", []byte("tekst"), 1, "PDF, PNG i JPEG"},
		{"invalid name", "../raport.pdf", []byte("%PDF-1.6\n"), 1, "nazwa"},
		{"too many", "raport.pdf", []byte("%PDF-1.6\n"), 4, "trzy pliki"},
		{"too large", "raport.pdf", make([]byte, maxRequestFileBytes+1), 1, "rozmiaru"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			var body bytes.Buffer
			writer := multipart.NewWriter(&body)
			if err := writer.WriteField("request", `{"type":"general","subject":"Temat","description":"Opis","signature_simulated":true}`); err != nil {
				t.Fatal(err)
			}
			for range tc.files {
				part, err := writer.CreateFormFile("attachments", tc.filename)
				if err != nil {
					t.Fatal(err)
				}
				if _, err := part.Write(tc.data); err != nil {
					t.Fatal(err)
				}
			}
			if err := writer.Close(); err != nil {
				t.Fatal(err)
			}
			req := httptest.NewRequest(http.MethodPost, "/api/resident/requests", &body)
			req.Header.Set("Content-Type", writer.FormDataContentType())
			input, attachments, err := readRequestUpload(req)
			if tc.wantError != "" {
				if err == nil || !strings.Contains(err.Error(), tc.wantError) {
					t.Fatalf("want %q, got %v", tc.wantError, err)
				}
				if tc.name == "too large" && !errors.Is(err, errUploadSize) {
					t.Fatalf("got %v, want errUploadSize", err)
				}
				return
			}
			if err != nil || len(attachments) != 1 || !input.SignatureSimulated {
				t.Fatalf("upload failed: %v", err)
			}
			if attachments[0].Filename != tc.filename || attachments[0].ContentType != "application/pdf" {
				t.Fatalf("attachment metadata: %+v", attachments[0].AttachmentInfo)
			}
		})
	}
}
