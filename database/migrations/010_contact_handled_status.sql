-- Uruchom w bazie z tabelą contact_messages utworzoną przez migrację 003.
SET @add_contact_handled_at = IF(
  EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contact_messages' AND COLUMN_NAME = 'handled_at'
  ),
  'SELECT 1',
  'ALTER TABLE contact_messages ADD COLUMN handled_at DATETIME(6) NULL'
);
PREPARE add_contact_handled_at FROM @add_contact_handled_at;
EXECUTE add_contact_handled_at;
DEALLOCATE PREPARE add_contact_handled_at;
