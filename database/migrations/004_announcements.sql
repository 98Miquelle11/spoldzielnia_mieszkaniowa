-- Uruchom po migracji 003_contact_messages.sql.
CREATE TABLE IF NOT EXISTS announcements (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  type ENUM('TENDER', 'RENTAL') NOT NULL,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL,
  content TEXT NOT NULL,
  status ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  published_at DATETIME NULL COMMENT 'UTC; used for sorting',
  deadline_at DATETIME NULL COMMENT 'UTC; required for tenders, absent for rentals',
  premises_description TEXT NULL,
  contact_info TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY announcements_slug_unique (slug),
  KEY announcements_public_status_published (status, published_at),
  CONSTRAINT announcements_type_fields_check CHECK (
    (type = 'TENDER' AND deadline_at IS NOT NULL
      AND premises_description IS NULL AND contact_info IS NULL)
    OR
    (type = 'RENTAL' AND deadline_at IS NULL
      AND premises_description IS NOT NULL AND CHAR_LENGTH(TRIM(premises_description)) > 0
      AND contact_info IS NOT NULL AND CHAR_LENGTH(TRIM(contact_info)) > 0)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
