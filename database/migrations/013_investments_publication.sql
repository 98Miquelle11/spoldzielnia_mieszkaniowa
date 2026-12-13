-- Uruchom po 012_content_management.sql (numer uzgodnij z zespołem: w repo brakuje 008 i 009).
-- Inwestycje domyślnie są ukryte; publiczne API pokazuje tylko is_published = 1.
-- Istniejące rekordy (np. z seed.sql) po migracji są ukryte, dopóki administrator ich nie opublikuje.
ALTER TABLE investments
  ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 0 AFTER progress,
  ADD KEY investments_published_status (is_published, status);
