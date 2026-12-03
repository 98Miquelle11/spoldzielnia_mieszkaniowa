-- Uruchom po migracji 004_announcements.sql.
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
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY investments_status (status),
  CONSTRAINT investments_progress_check CHECK (progress >= 0 AND progress <= 100),
  CONSTRAINT investments_budget_check CHECK (budget IS NULL OR budget >= 0),
  CONSTRAINT investments_dates_check CHECK (
    start_date IS NULL OR end_date IS NULL OR end_date >= start_date
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
