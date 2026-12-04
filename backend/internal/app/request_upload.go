package app

import (
	"bytes"
	"errors"
	"io"
	"mime"
	"mime/multipart"
	"net/http"
	"regexp"
	"strings"
	"unicode"
	"unicode/utf8"

	"mirmilowo/backend/internal/requests"
)

const (
	maxRequestFiles     = 3
	maxRequestFileBytes = 5 * 1024 * 1024
	maxRequestJSONBytes = 32 * 1024
	maxRequestBodyBytes = maxRequestFiles*maxRequestFileBytes + 64*1024
)

var (
	errUploadSize = errors.New("Przekroczono limit rozmiaru. Załącznik może mieć najwyżej 5 MiB.")
	requestType   = regexp.MustCompile(`^[a-z][a-z0-9_-]{0,49}$`)
)

func multipartReadError(err error) error {
	var maxBody *http.MaxBytesError
	if errors.As(err, &maxBody) {
		return errUploadSize
	}
	return errors.New("Nieprawidłowa lub niekompletna treść formularza.")
}

func readUploadPart(part *multipart.Part, limit int64) ([]byte, error) {
	data, err := io.ReadAll(io.LimitReader(part, limit+1))
	if err != nil {
		return nil, multipartReadError(err)
	}
	if int64(len(data)) > limit {
		return nil, errUploadSize
	}
	return data, nil
}

func readAttachment(part *multipart.Part, name string) (requests.Attachment, error) {
	var file requests.Attachment
	if name == "" || name == "." || name == ".." || strings.TrimSpace(name) != name ||
		strings.ContainsAny(name, "/\\:") || strings.ContainsFunc(name, unicode.IsControl) ||
		!utf8.ValidString(name) || utf8.RuneCountInString(name) > 255 {
		return file, errors.New("Nieprawidłowa nazwa załącznika.")
	}
	data, err := readUploadPart(part, maxRequestFileBytes)
	if err != nil {
		return file, err
	}
	contentType := http.DetectContentType(data)
	switch contentType {
	case "application/pdf", "image/png", "image/jpeg":
	default:
		return file, errors.New("Dozwolone są wyłącznie załączniki PDF, PNG i JPEG.")
	}
	file.AttachmentInfo = requests.AttachmentInfo{Filename: name, ContentType: contentType, SizeBytes: len(data)}
	file.Payload = data
	return file, nil
}

func readRequestUpload(r *http.Request) (requests.Input, []requests.Attachment, error) {
	var input requests.Input
	reader, err := r.MultipartReader()
	if err != nil {
		return input, nil, errors.New("Nieprawidłowy formularz multipart.")
	}
	var files []requests.Attachment
	hasRequest := false
	for {
		part, err := reader.NextRawPart()
		if errors.Is(err, io.EOF) {
			break
		}
		if err != nil {
			return input, nil, multipartReadError(err)
		}
		disposition, fields, err := mime.ParseMediaType(part.Header.Get("Content-Disposition"))
		if err != nil || disposition != "form-data" {
			return input, nil, errors.New("Nieprawidłowe pole formularza.")
		}
		switch fields["name"] {
		case "request":
			if hasRequest {
				return input, nil, errors.New("Pole request można przesłać tylko raz.")
			}
			data, err := readUploadPart(part, maxRequestJSONBytes)
			if err != nil {
				return input, nil, err
			}
			if err := decodeStrictJSON(bytes.NewReader(data), &input); err != nil {
				return input, nil, errors.New("Pole request musi zawierać poprawny JSON wniosku.")
			}
			hasRequest = true
		case "attachments":
			if len(files) >= maxRequestFiles {
				return input, nil, errors.New("Do wniosku można dołączyć najwyżej trzy pliki.")
			}
			file, err := readAttachment(part, fields["filename"])
			if err != nil {
				return input, nil, err
			}
			files = append(files, file)
		default:
			return input, nil, errors.New("Nieznane pole formularza wniosku.")
		}
	}
	if !hasRequest {
		return input, nil, errors.New("Brakuje pola request z danymi wniosku.")
	}
	// Policz również końcówkę ciała przesyłanego bez Content-Length.
	if _, err := io.Copy(io.Discard, r.Body); err != nil {
		return input, nil, multipartReadError(err)
	}
	return input, files, nil
}

func validateRequestInput(input *requests.Input) map[string]string {
	input.Type = strings.TrimSpace(input.Type)
	input.Subject = strings.TrimSpace(input.Subject)
	input.Description = strings.TrimSpace(input.Description)

	fields := map[string]string{}
	if !requestType.MatchString(input.Type) {
		fields["type"] = "Podaj typ wniosku, np. general."
	}
	if input.Subject == "" || utf8.RuneCountInString(input.Subject) > 200 {
		fields["subject"] = "Podaj temat o długości do 200 znaków."
	}
	if input.Description == "" || utf8.RuneCountInString(input.Description) > 5000 {
		fields["description"] = "Podaj opis o długości do 5000 znaków."
	}
	return fields
}
