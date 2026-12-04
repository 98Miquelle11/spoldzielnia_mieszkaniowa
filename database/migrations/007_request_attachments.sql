-- Uruchom po migracji 006_resident_requests.sql w wybranej bazie.
CREATE TABLE IF NOT EXISTS request_attachments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id BIGINT UNSIGNED NOT NULL,
  filename VARCHAR(255) NOT NULL,
  content_type ENUM('application/pdf', 'image/png', 'image/jpeg') NOT NULL,
  size_bytes INT UNSIGNED NOT NULL,
  payload MEDIUMBLOB NOT NULL,
  PRIMARY KEY (id),
  KEY request_attachments_request_id (request_id, id),
  CONSTRAINT request_attachments_request_fk FOREIGN KEY (request_id)
    REFERENCES resident_requests (id) ON DELETE CASCADE,
  CONSTRAINT request_attachments_size_check CHECK (
    size_bytes BETWEEN 1 AND 5242880 AND size_bytes = OCTET_LENGTH(payload)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
