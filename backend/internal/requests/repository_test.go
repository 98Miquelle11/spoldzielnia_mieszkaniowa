package requests

import (
	"context"
	"errors"
	"regexp"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
)

func TestCreateRollsBackWhenAnAttachmentCannotBeSaved(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT @@SESSION.max_allowed_packet").
		WillReturnRows(sqlmock.NewRows([]string{"max_allowed_packet"}).AddRow(16 * 1024 * 1024))
	mock.ExpectExec("INSERT INTO resident_requests").
		WithArgs(uint64(7), "general", "Temat", "Opis", sqlmock.AnyArg(), Submitted, sqlmock.AnyArg(), sqlmock.AnyArg()).
		WillReturnResult(sqlmock.NewResult(42, 1))
	mock.ExpectExec(regexp.QuoteMeta(insertHistory)).
		WithArgs(int64(42), uint64(7), Submitted, sqlmock.AnyArg()).
		WillReturnResult(sqlmock.NewResult(1, 1))

	ok := Attachment{AttachmentInfo: AttachmentInfo{Filename: "pierwszy.pdf", ContentType: "application/pdf"}, Payload: []byte("%PDF-1.6")}
	bad := ok
	bad.Filename = "drugi.pdf"
	saveError := errors.New("attachment write failed")
	mock.ExpectExec("INSERT INTO request_attachments").
		WithArgs(int64(42), ok.Filename, ok.ContentType, len(ok.Payload), ok.Payload).
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectExec("INSERT INTO request_attachments").
		WithArgs(int64(42), bad.Filename, bad.ContentType, len(bad.Payload), bad.Payload).
		WillReturnError(saveError)
	mock.ExpectRollback()

	id, err := NewRepository(db).Create(context.Background(), 7, Input{Type: "general", Subject: "Temat", Description: "Opis"}, []Attachment{ok, bad})
	if id != 0 || !errors.Is(err, saveError) {
		t.Fatalf("got id=%d err=%v", id, err)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestCreateChecksAttachmentLimitBeforeWriting(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT @@SESSION.max_allowed_packet").
		WillReturnRows(sqlmock.NewRows([]string{"max_allowed_packet"}).AddRow(1024 * 1024))
	mock.ExpectRollback()

	files := []Attachment{{Payload: make([]byte, 5*1024*1024)}}
	id, err := NewRepository(db).Create(context.Background(), 7, Input{Type: "general", Subject: "Temat", Description: "Opis"}, files)
	if id != 0 || !errors.Is(err, ErrPacketLimit) {
		t.Fatalf("got id=%d err=%v", id, err)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}
