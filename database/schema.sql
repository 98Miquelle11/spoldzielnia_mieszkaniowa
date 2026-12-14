CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('mieszkaniec', 'admin') NOT NULL DEFAULT 'mieszkaniec',
  status ENUM('pending', 'active', 'rejected') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY users_email_unique (email),
  KEY users_role_status_id (role, status, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cultural_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  starts_at DATETIME NOT NULL COMMENT 'UTC',
  ends_at DATETIME NOT NULL COMMENT 'UTC',
  location VARCHAR(255) NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY cultural_events_public_start (is_published, starts_at),
  KEY cultural_events_public_end (is_published, ends_at),
  CONSTRAINT cultural_events_dates_check CHECK (ends_at >= starts_at),
  CONSTRAINT cultural_events_publication_check CHECK (is_published IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS announcements (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  type ENUM('TENDER', 'RENTAL') NOT NULL,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL,
  content TEXT NOT NULL,
  status ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  published_at DATETIME NULL COMMENT 'UTC; used for sorting',
  deadline_at DATETIME NULL COMMENT 'UTC; required for tenders, absent for rentals',
  procedure_status ENUM('ANNOUNCED', 'IN_PROGRESS', 'EVALUATION', 'CLOSED', 'CANCELLED')
    NOT NULL DEFAULT 'ANNOUNCED',
  rental_type ENUM('PREMISES', 'PARKING_SPACE', 'ROOM') NULL,
  area DECIMAL(10, 2) NULL,
  price DECIMAL(12, 2) NULL,
  availability ENUM('AVAILABLE', 'RESERVED', 'RENTED') NULL,
  premises_description TEXT NULL,
  contact_info TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY announcements_slug_unique (slug),
  KEY announcements_public_status_published (status, published_at),
  KEY announcements_tender_status (type, procedure_status, status),
  KEY announcements_rental_filters (type, rental_type, availability, status),
  CONSTRAINT announcements_type_fields_check CHECK (
    (type = 'TENDER' AND deadline_at IS NOT NULL
      AND premises_description IS NULL AND contact_info IS NULL)
    OR
    (type = 'RENTAL' AND deadline_at IS NULL
      AND premises_description IS NOT NULL AND CHAR_LENGTH(TRIM(premises_description)) > 0
      AND contact_info IS NOT NULL AND CHAR_LENGTH(TRIM(contact_info)) > 0)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS investments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  budget DECIMAL(14, 2) NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  contractor VARCHAR(255) NULL,
  gallery_urls JSON NULL,
  status ENUM('PLANNING', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD') NOT NULL DEFAULT 'PLANNING',
  progress INT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY investments_status (status),
  KEY investments_published_status (is_published, status),
  CONSTRAINT investments_progress_check CHECK (progress >= 0 AND progress <= 100),
  CONSTRAINT investments_budget_check CHECK (budget IS NULL OR budget >= 0),
  CONSTRAINT investments_dates_check CHECK (
    start_date IS NULL OR end_date IS NULL OR end_date >= start_date
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  handled_at DATETIME(6) NULL COMMENT 'UTC',
  PRIMARY KEY (id),
  KEY contact_messages_created_id (created_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  expires_at DATETIME(6) NOT NULL COMMENT 'UTC',
  PRIMARY KEY (token_hash),
  KEY sessions_expiry (expires_at),
  KEY sessions_user (user_id),
  CONSTRAINT sessions_user_fk FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resident_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  type VARCHAR(50) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  signature_simulated_at DATETIME(6) NULL,
  status ENUM('submitted', 'in_progress', 'closed', 'rejected') NOT NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  KEY resident_requests_user_id (user_id, id),
  CONSTRAINT resident_requests_user_fk FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS request_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id BIGINT UNSIGNED NOT NULL,
  changed_by BIGINT UNSIGNED NOT NULL,
  status ENUM('submitted', 'in_progress', 'closed', 'rejected') NOT NULL,
  created_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  KEY request_status_history_request_id (request_id, id),
  CONSTRAINT request_status_history_request_fk FOREIGN KEY (request_id)
    REFERENCES resident_requests (id) ON DELETE CASCADE,
  CONSTRAINT request_status_history_user_fk FOREIGN KEY (changed_by) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS cooperative_structure (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  organ VARCHAR(160) NOT NULL,
  position VARCHAR(160) NOT NULL,
  competencies TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY cooperative_structure_order (sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cooperative_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  entry_year VARCHAR(32) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY cooperative_history_order (sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS content_documents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  section ENUM('DRUKI', 'REGULAMINY') NOT NULL,
  category VARCHAR(80) NOT NULL,
  title VARCHAR(200) NOT NULL,
  purpose TEXT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(120) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  file_blob MEDIUMBLOB NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY content_documents_filters (section, is_published, category),
  KEY content_documents_title (title),
  CONSTRAINT content_documents_publication_check CHECK (is_published IN (0, 1)),
  CONSTRAINT content_documents_size_check CHECK (
    file_size BETWEEN 1 AND 10485760 AND file_size = OCTET_LENGTH(file_blob)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  author_id BIGINT UNSIGNED NOT NULL,
  body VARCHAR(1000) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  hidden_at DATETIME(3) NULL,
  hidden_by BIGINT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY chat_messages_author_created (author_id, created_at),
  KEY chat_messages_hidden (hidden_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
