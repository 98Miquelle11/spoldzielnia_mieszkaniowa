package app

import (
	"bytes"
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"mime"
	"mime/multipart"
	"net/http"
	"path/filepath"
	"slices"
	"strings"
	"time"
	"unicode/utf8"
)

const (
	maxDocumentBodyBytes = 12 * 1024 * 1024
	maxDocumentFileBytes = 10 * 1024 * 1024
	maxDocumentJSONBytes = 64 * 1024
)

type structureItem struct {
	ID           int64  `json:"id,omitempty"`
	Organ        string `json:"organ"`
	Position     string `json:"position"`
	Competencies string `json:"competencies"`
	SortOrder    int    `json:"sort_order"`
}

type historyItem struct {
	ID        int64  `json:"id,omitempty"`
	Year      string `json:"year"`
	Title     string `json:"title"`
	Text      string `json:"text"`
	SortOrder int    `json:"sort_order"`
}

type documentSection string

const (
	sectionDruki      documentSection = "DRUKI"
	sectionRegulaminy documentSection = "REGULAMINY"
)

type contentDocument struct {
	ID          int64           `json:"id"`
	Section     documentSection `json:"section"`
	Category    string          `json:"category"`
	Title       string          `json:"title"`
	Purpose     string          `json:"purpose"`
	FileName    string          `json:"file_name"`
	FileType    string          `json:"file_type"`
	FileSize    int             `json:"file_size"`
	IsPublished bool            `json:"is_published"`
	UpdatedAt   time.Time       `json:"updated_at"`
	DownloadURL string          `json:"download_url"`
}

type documentMeta struct {
	Section     documentSection `json:"section"`
	Category    string          `json:"category"`
	Title       string          `json:"title"`
	Purpose     string          `json:"purpose"`
	IsPublished *bool           `json:"is_published"`
}

type documentUpload struct {
	Meta     documentMeta
	FileName string
	FileType string
	FileData []byte
	HasFile  bool
}

func parseDocumentSection(raw string) (documentSection, bool) {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "druki":
		return sectionDruki, true
	case "regulaminy":
		return sectionRegulaminy, true
	default:
		return "", false
	}
}

func (s documentSection) slug() string {
	if s == sectionRegulaminy {
		return "regulaminy"
	}
	return "druki"
}

func sectionFromPath(path string) (documentSection, bool) {
	section, ok := parseDocumentSection(path)
	if !ok {
		return "", false
	}
	return section, true
}

func validateStructureItems(items []structureItem) map[string]string {
	fields := map[string]string{}
	if len(items) == 0 {
		fields["items"] = "Dodaj co najmniej jedną pozycję struktury."
		return fields
	}
	for i := range items {
		items[i].Organ = strings.TrimSpace(items[i].Organ)
		items[i].Position = strings.TrimSpace(items[i].Position)
		items[i].Competencies = strings.TrimSpace(items[i].Competencies)
		if items[i].Organ == "" {
			fields[fmt.Sprintf("items[%d].organ", i)] = "Podaj nazwę organu."
		}
		if utf8.RuneCountInString(items[i].Organ) > 160 {
			fields[fmt.Sprintf("items[%d].organ", i)] = "Nazwa organu może mieć maksymalnie 160 znaków."
		}
		if items[i].Position == "" {
			fields[fmt.Sprintf("items[%d].position", i)] = "Podaj stanowisko."
		}
		if utf8.RuneCountInString(items[i].Position) > 160 {
			fields[fmt.Sprintf("items[%d].position", i)] = "Stanowisko może mieć maksymalnie 160 znaków."
		}
		if items[i].Competencies == "" {
			fields[fmt.Sprintf("items[%d].competencies", i)] = "Podaj kompetencje."
		}
		if utf8.RuneCountInString(items[i].Competencies) > 2000 {
			fields[fmt.Sprintf("items[%d].competencies", i)] = "Opis kompetencji może mieć maksymalnie 2000 znaków."
		}
	}
	return fields
}

func validateHistoryItems(items []historyItem) map[string]string {
	fields := map[string]string{}
	if len(items) == 0 {
		fields["items"] = "Dodaj co najmniej jeden wpis historii."
		return fields
	}
	for i := range items {
		items[i].Year = strings.TrimSpace(items[i].Year)
		items[i].Title = strings.TrimSpace(items[i].Title)
		items[i].Text = strings.TrimSpace(items[i].Text)
		if items[i].Year == "" || utf8.RuneCountInString(items[i].Year) > 32 {
			fields[fmt.Sprintf("items[%d].year", i)] = "Rok musi mieć od 1 do 32 znaków."
		}
		if items[i].Title == "" || utf8.RuneCountInString(items[i].Title) > 160 {
			fields[fmt.Sprintf("items[%d].title", i)] = "Tytuł musi mieć od 1 do 160 znaków."
		}
		if items[i].Text == "" || utf8.RuneCountInString(items[i].Text) > 2000 {
			fields[fmt.Sprintf("items[%d].text", i)] = "Opis musi mieć od 1 do 2000 znaków."
		}
	}
	return fields
}

func validateDocumentMeta(meta *documentMeta) map[string]string {
	fields := map[string]string{}
	meta.Category = strings.TrimSpace(meta.Category)
	meta.Title = strings.TrimSpace(meta.Title)
	meta.Purpose = strings.TrimSpace(meta.Purpose)
	if meta.Section != sectionDruki && meta.Section != sectionRegulaminy {
		fields["section"] = "Wybierz sekcję: druki albo regulaminy."
	}
	if meta.Category == "" || utf8.RuneCountInString(meta.Category) > 80 {
		fields["category"] = "Kategoria musi mieć od 1 do 80 znaków."
	}
	if meta.Title == "" || utf8.RuneCountInString(meta.Title) > 200 {
		fields["title"] = "Nazwa dokumentu musi mieć od 1 do 200 znaków."
	}
	if meta.Purpose == "" || utf8.RuneCountInString(meta.Purpose) > 2000 {
		fields["purpose"] = "Opis przeznaczenia musi mieć od 1 do 2000 znaków."
	}
	if meta.IsPublished == nil {
		fields["is_published"] = "Podaj status publikacji."
	}
	return fields
}

func allowedDocumentContentType(contentType string) bool {
	allowed := []string{
		"application/pdf",
		"text/html",
		"application/msword",
		"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		"application/vnd.oasis.opendocument.text",
		"text/plain",
		"application/rtf",
	}
	return slices.Contains(allowed, contentType)
}

func detectDocumentType(name string, payload []byte) string {
	contentType := http.DetectContentType(payload)
	ext := strings.ToLower(filepath.Ext(name))
	switch ext {
	case ".pdf":
		if contentType == "application/pdf" {
			return contentType
		}
	case ".html", ".htm":
		if strings.HasPrefix(contentType, "text/html") || strings.HasPrefix(contentType, "text/plain") {
			return "text/html"
		}
	case ".doc":
		if contentType == "application/msword" || contentType == "application/octet-stream" {
			return "application/msword"
		}
	case ".docx":
		if contentType == "application/zip" || contentType == "application/octet-stream" {
			return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
		}
	case ".odt":
		if contentType == "application/zip" || contentType == "application/octet-stream" {
			return "application/vnd.oasis.opendocument.text"
		}
	case ".txt":
		if strings.HasPrefix(contentType, "text/plain") {
			return "text/plain"
		}
	case ".rtf":
		if contentType == "text/rtf" || contentType == "application/rtf" || contentType == "application/octet-stream" {
			return "application/rtf"
		}
	}
	if allowedDocumentContentType(contentType) {
		return contentType
	}
	return ""
}

func readUploadPartWithLimit(part *multipart.Part, limit int64) ([]byte, error) {
	data, err := io.ReadAll(io.LimitReader(part, limit+1))
	if err != nil {
		return nil, errors.New("Nie udało się odczytać danych formularza.")
	}
	if int64(len(data)) > limit {
		return nil, errors.New("Plik przekracza dozwolony rozmiar 10 MiB.")
	}
	return data, nil
}

func readDocumentUpload(r *http.Request, requireFile bool) (documentUpload, error) {
	var input documentUpload
	reader, err := r.MultipartReader()
	if err != nil {
		return input, errors.New("Nieprawidłowy formularz multipart.")
	}
	seenData := false
	for {
		part, err := reader.NextRawPart()
		if errors.Is(err, io.EOF) {
			break
		}
		if err != nil {
			return input, errors.New("Nieprawidłowa treść formularza.")
		}
		disposition, params, err := mime.ParseMediaType(part.Header.Get("Content-Disposition"))
		if err != nil || disposition != "form-data" {
			return input, errors.New("Nieprawidłowe pole formularza.")
		}
		switch params["name"] {
		case "data":
			if seenData {
				return input, errors.New("Pole data można przesłać tylko raz.")
			}
			payload, err := readUploadPartWithLimit(part, maxDocumentJSONBytes)
			if err != nil {
				return input, err
			}
			if err := decodeStrictJSON(bytes.NewReader(payload), &input.Meta); err != nil {
				return input, errors.New("Pole data musi zawierać poprawny obiekt JSON.")
			}
			seenData = true
		case "file":
			if input.HasFile {
				return input, errors.New("Plik można przesłać tylko raz.")
			}
			name := strings.TrimSpace(params["filename"])
			if name == "" {
				return input, errors.New("Nazwa pliku jest wymagana.")
			}
			payload, err := readUploadPartWithLimit(part, maxDocumentFileBytes)
			if err != nil {
				return input, err
			}
			contentType := detectDocumentType(name, payload)
			if contentType == "" {
				return input, errors.New("Dozwolone są pliki: PDF, HTML, DOC, DOCX, ODT, TXT, RTF.")
			}
			input.FileName = name
			input.FileType = contentType
			input.FileData = payload
			input.HasFile = true
		default:
			return input, errors.New("Nieznane pole formularza.")
		}
	}
	if !seenData {
		return input, errors.New("Brakuje pola data z metadanymi dokumentu.")
	}
	if requireFile && !input.HasFile {
		return input, errors.New("Dodaj plik dokumentu.")
	}
	return input, nil
}

func (a *App) listStructure(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	rows, err := a.DB.QueryContext(ctx, `SELECT id, organ, position, competencies, sort_order FROM cooperative_structure ORDER BY sort_order, id`)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer rows.Close()
	items := []structureItem{}
	for rows.Next() {
		var item structureItem
		if err := rows.Scan(&item.ID, &item.Organ, &item.Position, &item.Competencies, &item.SortOrder); err != nil {
			a.dbError(w, r, err)
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		a.dbError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (a *App) saveStructure(w http.ResponseWriter, r *http.Request) {
	var payload struct {
		Items []structureItem `json:"items"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 256*1024)
	if err := decodeStrictJSON(r.Body, &payload); err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowe dane struktury.")
		return
	}
	if fields := validateStructureItems(payload.Items); len(fields) > 0 {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Popraw zaznaczone pola.", Fields: fields})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	tx, err := a.DB.BeginTx(ctx, nil)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer tx.Rollback()
	if _, err = tx.ExecContext(ctx, `DELETE FROM cooperative_structure`); err != nil {
		a.dbError(w, r, err)
		return
	}
	for i, item := range payload.Items {
		if _, err = tx.ExecContext(ctx,
			`INSERT INTO cooperative_structure (organ, position, competencies, sort_order) VALUES (?, ?, ?, ?)`,
			item.Organ, item.Position, item.Competencies, i+1,
		); err != nil {
			a.dbError(w, r, err)
			return
		}
	}
	if err = tx.Commit(); err != nil {
		a.dbError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (a *App) listHistory(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	rows, err := a.DB.QueryContext(ctx, `SELECT id, entry_year, title, description, sort_order FROM cooperative_history ORDER BY sort_order, id`)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer rows.Close()
	items := []historyItem{}
	for rows.Next() {
		var item historyItem
		if err := rows.Scan(&item.ID, &item.Year, &item.Title, &item.Text, &item.SortOrder); err != nil {
			a.dbError(w, r, err)
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		a.dbError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (a *App) saveHistory(w http.ResponseWriter, r *http.Request) {
	var payload struct {
		Items []historyItem `json:"items"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 256*1024)
	if err := decodeStrictJSON(r.Body, &payload); err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowe dane historii.")
		return
	}
	if fields := validateHistoryItems(payload.Items); len(fields) > 0 {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Popraw zaznaczone pola.", Fields: fields})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	tx, err := a.DB.BeginTx(ctx, nil)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer tx.Rollback()
	if _, err = tx.ExecContext(ctx, `DELETE FROM cooperative_history`); err != nil {
		a.dbError(w, r, err)
		return
	}
	for i, item := range payload.Items {
		if _, err = tx.ExecContext(ctx,
			`INSERT INTO cooperative_history (entry_year, title, description, sort_order) VALUES (?, ?, ?, ?)`,
			item.Year, item.Title, item.Text, i+1,
		); err != nil {
			a.dbError(w, r, err)
			return
		}
	}
	if err = tx.Commit(); err != nil {
		a.dbError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (a *App) listDocuments(w http.ResponseWriter, r *http.Request) {
	section, ok := sectionFromPath(r.URL.Query().Get("section"))
	if !ok {
		fail(w, http.StatusBadRequest, "Podaj sekcję: druki lub regulaminy.")
		return
	}
	search := strings.TrimSpace(r.URL.Query().Get("search"))
	category := strings.TrimSpace(r.URL.Query().Get("category"))

	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	args := []any{section}
	filters := []string{"section = ?", "is_published = 1"}
	if category != "" {
		filters = append(filters, "category = ?")
		args = append(args, category)
	}
	if search != "" {
		filters = append(filters, `(LOCATE(?, title) > 0 OR LOCATE(?, purpose) > 0 OR LOCATE(?, category) > 0)`)
		args = append(args, search, search, search)
	}
	query := `SELECT id, section, category, title, purpose, file_name, file_type, file_size, is_published, updated_at
		FROM content_documents WHERE ` + strings.Join(filters, " AND ") + `
		ORDER BY updated_at DESC, id DESC`
	rows, err := a.DB.QueryContext(ctx, query, args...)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer rows.Close()
	items := []contentDocument{}
	for rows.Next() {
		var item contentDocument
		if err := rows.Scan(&item.ID, &item.Section, &item.Category, &item.Title, &item.Purpose, &item.FileName, &item.FileType, &item.FileSize, &item.IsPublished, &item.UpdatedAt); err != nil {
			a.dbError(w, r, err)
			return
		}
		item.DownloadURL = fmt.Sprintf("/api/content/documents/%d/download", item.ID)
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		a.dbError(w, r, err)
		return
	}

	categoryRows, err := a.DB.QueryContext(ctx, `SELECT DISTINCT category FROM content_documents WHERE section = ? AND is_published = 1 ORDER BY category`, section)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer categoryRows.Close()
	categories := []string{}
	for categoryRows.Next() {
		var value string
		if err := categoryRows.Scan(&value); err != nil {
			a.dbError(w, r, err)
			return
		}
		categories = append(categories, value)
	}
	if err := categoryRows.Err(); err != nil {
		a.dbError(w, r, err)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"items": items, "categories": categories})
}

func (a *App) listAdminDocuments(w http.ResponseWriter, r *http.Request) {
	section, ok := sectionFromPath(r.URL.Query().Get("section"))
	if !ok {
		fail(w, http.StatusBadRequest, "Podaj sekcję: druki lub regulaminy.")
		return
	}
	search := strings.TrimSpace(r.URL.Query().Get("search"))
	category := strings.TrimSpace(r.URL.Query().Get("category"))
	publication := strings.TrimSpace(r.URL.Query().Get("publication"))

	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	args := []any{section}
	filters := []string{"section = ?"}
	if category != "" {
		filters = append(filters, "category = ?")
		args = append(args, category)
	}
	if search != "" {
		filters = append(filters, `(LOCATE(?, title) > 0 OR LOCATE(?, purpose) > 0 OR LOCATE(?, category) > 0)`)
		args = append(args, search, search, search)
	}
	switch publication {
	case "", "all":
	case "published":
		filters = append(filters, "is_published = 1")
	case "hidden":
		filters = append(filters, "is_published = 0")
	default:
		fail(w, http.StatusBadRequest, "Nieprawidłowy filtr publikacji.")
		return
	}
	query := `SELECT id, section, category, title, purpose, file_name, file_type, file_size, is_published, updated_at
		FROM content_documents WHERE ` + strings.Join(filters, " AND ") + `
		ORDER BY updated_at DESC, id DESC`
	rows, err := a.DB.QueryContext(ctx, query, args...)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer rows.Close()
	items := []contentDocument{}
	for rows.Next() {
		var item contentDocument
		if err := rows.Scan(&item.ID, &item.Section, &item.Category, &item.Title, &item.Purpose, &item.FileName, &item.FileType, &item.FileSize, &item.IsPublished, &item.UpdatedAt); err != nil {
			a.dbError(w, r, err)
			return
		}
		item.DownloadURL = fmt.Sprintf("/api/admin/content/documents/%d/download", item.ID)
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		a.dbError(w, r, err)
		return
	}

	categoryRows, err := a.DB.QueryContext(ctx, `SELECT DISTINCT category FROM content_documents WHERE section = ? ORDER BY category`, section)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	defer categoryRows.Close()
	categories := []string{}
	for categoryRows.Next() {
		var value string
		if err := categoryRows.Scan(&value); err != nil {
			a.dbError(w, r, err)
			return
		}
		categories = append(categories, value)
	}
	if err := categoryRows.Err(); err != nil {
		a.dbError(w, r, err)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"items": items, "categories": categories})
}

func (a *App) createDocument(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxDocumentBodyBytes)
	upload, err := readDocumentUpload(r, true)
	if err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	if fields := validateDocumentMeta(&upload.Meta); len(fields) > 0 {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Popraw zaznaczone pola.", Fields: fields})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	result, err := a.DB.ExecContext(ctx, `
		INSERT INTO content_documents (
			section, category, title, purpose, file_name, file_type, file_size, file_blob, is_published
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		upload.Meta.Section,
		upload.Meta.Category,
		upload.Meta.Title,
		upload.Meta.Purpose,
		upload.FileName,
		upload.FileType,
		len(upload.FileData),
		upload.FileData,
		*upload.Meta.IsPublished,
	)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	id, _ := result.LastInsertId()
	w.Header().Set("Location", fmt.Sprintf("/api/admin/content/documents/%d", id))
	writeJSON(w, http.StatusCreated, map[string]any{"id": id})
}

func (a *App) updateDocument(w http.ResponseWriter, r *http.Request) {
	id, err := parseEventID(r.PathValue("id"))
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator dokumentu.")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxDocumentBodyBytes)
	upload, err := readDocumentUpload(r, false)
	if err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	if fields := validateDocumentMeta(&upload.Meta); len(fields) > 0 {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "Popraw zaznaczone pola.", Fields: fields})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	var query string
	var args []any
	if upload.HasFile {
		query = `UPDATE content_documents
			SET section = ?, category = ?, title = ?, purpose = ?,
				file_name = ?, file_type = ?, file_size = ?, file_blob = ?, is_published = ?
			WHERE id = ?`
		args = []any{upload.Meta.Section, upload.Meta.Category, upload.Meta.Title, upload.Meta.Purpose, upload.FileName, upload.FileType, len(upload.FileData), upload.FileData, *upload.Meta.IsPublished, id}
	} else {
		query = `UPDATE content_documents
			SET section = ?, category = ?, title = ?, purpose = ?, is_published = ?
			WHERE id = ?`
		args = []any{upload.Meta.Section, upload.Meta.Category, upload.Meta.Title, upload.Meta.Purpose, *upload.Meta.IsPublished, id}
	}
	result, err := a.DB.ExecContext(ctx, query, args...)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		fail(w, http.StatusNotFound, "Nie znaleziono dokumentu.")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *App) setDocumentPublication(w http.ResponseWriter, r *http.Request) {
	id, err := parseEventID(r.PathValue("id"))
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator dokumentu.")
		return
	}
	var payload struct {
		IsPublished *bool `json:"is_published"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	if err := decodeStrictJSON(r.Body, &payload); err != nil || payload.IsPublished == nil {
		fail(w, http.StatusBadRequest, "Podaj poprawny status publikacji.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	result, err := a.DB.ExecContext(ctx, `UPDATE content_documents SET is_published = ? WHERE id = ?`, *payload.IsPublished, id)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		fail(w, http.StatusNotFound, "Nie znaleziono dokumentu.")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *App) deleteDocument(w http.ResponseWriter, r *http.Request) {
	id, err := parseEventID(r.PathValue("id"))
	if err != nil {
		fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator dokumentu.")
		return
	}
	var body struct{}
	r.Body = http.MaxBytesReader(w, r.Body, 1024)
	if err := decodeStrictJSON(r.Body, &body); err != nil {
		fail(w, http.StatusBadRequest, "Wyślij pusty obiekt JSON: {}.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	result, err := a.DB.ExecContext(ctx, `DELETE FROM content_documents WHERE id = ?`, id)
	if err != nil {
		a.dbError(w, r, err)
		return
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		fail(w, http.StatusNotFound, "Nie znaleziono dokumentu.")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *App) serveDocument(publishedOnly bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, err := parseEventID(r.PathValue("id"))
		if err != nil {
			fail(w, http.StatusBadRequest, "Nieprawidłowy identyfikator dokumentu.")
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		defer cancel()
		query := `SELECT file_name, file_type, file_blob, updated_at FROM content_documents WHERE id = ?`
		if publishedOnly {
			query += ` AND is_published = 1`
		}
		var fileName, fileType string
		var payload []byte
		var updatedAt time.Time
		err = a.DB.QueryRowContext(ctx, query, id).Scan(&fileName, &fileType, &payload, &updatedAt)
		if errors.Is(err, sql.ErrNoRows) {
			fail(w, http.StatusNotFound, "Nie znaleziono dokumentu.")
			return
		}
		if err != nil {
			a.dbError(w, r, err)
			return
		}

		disposition := "attachment"
		if r.URL.Query().Get("view") == "inline" {
			switch fileType {
			case "application/pdf", "text/plain":
				disposition = "inline"
			case "text/html":
				disposition = "inline"
				w.Header().Set("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'")
			}
		}
		if fileType == "text/html" {
			fileType = "text/html; charset=utf-8"
		}
		w.Header().Set("Content-Type", fileType)
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Content-Disposition", mime.FormatMediaType(disposition, map[string]string{"filename": fileName}))
		w.Header().Set("Cache-Control", "private, no-store")
		http.ServeContent(w, r, fileName, updatedAt, bytes.NewReader(payload))
	}
}

func (a *App) adminDocumentMutation(next http.HandlerFunc) http.HandlerFunc {
	return a.requireOrigin(a.RequireRole([]string{"admin"}, next))
}

func (a *App) adminDocumentDelete(w http.ResponseWriter, r *http.Request) {
	a.mutation(a.RequireRole([]string{"admin"}, a.deleteDocument))(w, r)
}

func (a *App) handleDocumentUploadCreate(w http.ResponseWriter, r *http.Request) {
	a.adminDocumentMutation(a.createDocument)(w, r)
}

func (a *App) handleDocumentUploadUpdate(w http.ResponseWriter, r *http.Request) {
	a.adminDocumentMutation(a.updateDocument)(w, r)
}
