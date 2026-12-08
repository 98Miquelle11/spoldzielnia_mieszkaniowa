package app

import (
	"bytes"
	"errors"
	"image"
	"image/jpeg"
	"image/png"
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
		{"valid", "wzór.pdf", []byte("%PDF-1.6\n%%EOF\n"), 1, ""},
		{"wrong type", "raport.pdf", []byte("tekst"), 1, "PDF, PNG i JPEG"},
		{"fake PDF", "raport.pdf", []byte("%PDF-1.6\n<html>"), 1, "PDF, PNG i JPEG"},
		{"wrong extension", "raport.html", []byte("%PDF-1.6\n%%EOF\n"), 1, "rozszerzeniem"},
		{"invalid name", "../raport.pdf", []byte("%PDF-1.6\n%%EOF\n"), 1, "nazwa"},
		{"reserved name", "NUL.pdf", []byte("%PDF-1.6\n%%EOF\n"), 1, "nazwa"},
		{"too many", "raport.pdf", []byte("%PDF-1.6\n%%EOF\n"), 4, "trzy pliki"},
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

func TestAttachmentContentTypeChecksImageHeaders(t *testing.T) {
	picture := image.NewRGBA(image.Rect(0, 0, 2, 2))
	for _, file := range []struct {
		name        string
		contentType string
		encode      func(*bytes.Buffer) error
	}{
		{"obraz.PNG", "image/png", func(out *bytes.Buffer) error { return png.Encode(out, picture) }},
		{"obraz.jpeg", "image/jpeg", func(out *bytes.Buffer) error { return jpeg.Encode(out, picture, nil) }},
	} {
		t.Run(file.name, func(t *testing.T) {
			var content bytes.Buffer
			if err := file.encode(&content); err != nil {
				t.Fatal(err)
			}
			if got := attachmentContentType(file.name, content.Bytes()); got != file.contentType {
				t.Fatalf("got %q, want %q", got, file.contentType)
			}
			if got := attachmentContentType(file.name, content.Bytes()[:8]); got != "" {
				t.Fatalf("accepted truncated image as %q", got)
			}
		})
	}
}