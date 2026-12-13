-- Uruchom po 013_investments_publication.sql.
-- Czat mieszkańców: historia zapisana w bazie, autor wskazany przez author_id,
-- moderacja przez ukrywanie (hidden_at / hidden_by) zamiast fizycznego usuwania.
-- Brak kluczy obcych do users, bo nie znam dokładnego typu users.id; jeśli to BIGINT UNSIGNED,
-- można dodać: FOREIGN KEY (author_id) REFERENCES users (id), FOREIGN KEY (hidden_by) REFERENCES users (id).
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
