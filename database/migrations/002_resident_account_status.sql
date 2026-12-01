-- Uruchom w wybranej bazie po 001_cultural_events.sql, przed włączeniem nowego API.
-- Podczas pierwszego dodania kolumny istniejące konta automatycznie dostają active.
SET @add_account_status = IF(
  EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'status'
  ),
  'SELECT 1',
  'ALTER TABLE users
     ADD COLUMN status ENUM(''pending'', ''active'', ''rejected'') NOT NULL DEFAULT ''active'' AFTER role,
     ADD INDEX users_role_status_id (role, status, id)'
);
PREPARE add_account_status FROM @add_account_status;
EXECUTE add_account_status;
DEALLOCATE PREPARE add_account_status;

-- Kolejne konta domyślnie oczekują na decyzję. Ponowny import zachowuje statusy.
ALTER TABLE users ALTER COLUMN status SET DEFAULT 'pending';
