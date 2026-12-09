-- Uruchom po migracji 004_announcements.sql.
ALTER TABLE announcements
  ADD COLUMN procedure_status ENUM('ANNOUNCED', 'IN_PROGRESS', 'EVALUATION', 'CLOSED', 'CANCELLED')
    NOT NULL DEFAULT 'ANNOUNCED',
  ADD COLUMN rental_type ENUM('PREMISES', 'PARKING_SPACE', 'ROOM') NULL,
  ADD COLUMN area DECIMAL(10, 2) NULL,
  ADD COLUMN price DECIMAL(12, 2) NULL,
  ADD COLUMN availability ENUM('AVAILABLE', 'RESERVED', 'RENTED') NULL,
  ADD KEY announcements_tender_status (type, procedure_status, status),
  ADD KEY announcements_rental_filters (type, rental_type, availability, status);

UPDATE announcements
SET rental_type = 'PREMISES', availability = 'AVAILABLE'
WHERE type = 'RENTAL';

CREATE TABLE IF NOT EXISTS announcement_documents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  announcement_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  url VARCHAR(2048) NOT NULL,
  file_type VARCHAR(80) NOT NULL,
  PRIMARY KEY (id),
  KEY announcement_documents_parent (announcement_id, id),
  CONSTRAINT announcement_documents_parent_fk FOREIGN KEY (announcement_id)
    REFERENCES announcements (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
