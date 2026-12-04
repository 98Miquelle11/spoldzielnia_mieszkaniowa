-- Uruchom po migracji 005_investments.sql w wybranej bazie.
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
