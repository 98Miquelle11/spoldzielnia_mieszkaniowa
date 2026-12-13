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

INSERT INTO cooperative_structure (organ, position, competencies, sort_order)
SELECT 'Walne zgromadzenie', 'Członkowie spółdzielni', 'Podejmowanie uchwał w najważniejszych sprawach, rozpatrywanie sprawozdań i wybór rady nadzorczej.', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM cooperative_structure)
UNION ALL
SELECT 'Zarząd', 'Prezes Zarządu', 'Kierowanie bieżącą działalnością spółdzielni i realizacja uchwał organów.', 2
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM cooperative_structure)
UNION ALL
SELECT 'Rada nadzorcza', 'Przewodniczący Rady', 'Kontrola działalności Zarządu oraz przedstawianie opinii i wniosków.', 3
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM cooperative_structure)
UNION ALL
SELECT 'Administracja osiedla', 'Administracja budynków', 'Obsługa techniczna i organizacyjna mieszkań oraz wspólnych pomieszczeń.', 4
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM cooperative_structure);

INSERT INTO cooperative_history (entry_year, title, description, sort_order)
SELECT '1978', 'Pierwsze decyzje', 'Rozpoczęto prace planistyczne i przygotowano projekt nowoczesnego osiedla mieszkaniowego.', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM cooperative_history)
UNION ALL
SELECT '1985', 'Pierwsi mieszkańcy', 'Oddano pierwsze budynki i utworzono spółdzielcze organizacje odpowiedzialne za bieżące sprawy.', 2
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM cooperative_history)
UNION ALL
SELECT '2005', 'Modernizacja', 'Rozpoczęto kompleksową termomodernizację budynków oraz remonty wspólnych przestrzeni.', 3
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM cooperative_history)
UNION ALL
SELECT 'Dziś', 'Wspólnota', 'Mirmiłowo rozwija się dzięki wspólnym inicjatywom mieszkańców i nowoczesnym rozwiązaniom.', 4
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM cooperative_history);

INSERT INTO content_documents (section, category, title, purpose, file_name, file_type, file_size, file_blob, is_published)
SELECT 'DRUKI', 'Wnioski', 'Druk zgłoszenia awarii części wspólnej', 'Zgłoszenie usterki w budynku lub na osiedlu', 'druk-zgloszenie-awarii.html', 'text/html', OCTET_LENGTH('<h1>Druk zgłoszenia awarii części wspólnej</h1>'), '<h1>Druk zgłoszenia awarii części wspólnej</h1>', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM content_documents)
UNION ALL
SELECT 'DRUKI', 'Wnioski', 'Wzór wniosku o przydział parkingu', 'Złożenie wniosku o miejsce postojowe', 'wniosek-parking.html', 'text/html', OCTET_LENGTH('<h1>Wzór wniosku o przydział parkingu</h1>'), '<h1>Wzór wniosku o przydział parkingu</h1>', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM content_documents)
UNION ALL
SELECT 'DRUKI', 'Wnioski', 'Wzór wniosku o remont lokalu', 'Zgłoszenie planowanej modernizacji lub remontu', 'wniosek-remont.html', 'text/html', OCTET_LENGTH('<h1>Wzór wniosku o remont lokalu</h1>'), '<h1>Wzór wniosku o remont lokalu</h1>', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM content_documents)
UNION ALL
SELECT 'REGULAMINY', 'Regulaminy', 'Statut Spółdzielni Mieszkaniowej', 'Zasady działania i organizacji spółdzielni', 'statut.html', 'text/html', OCTET_LENGTH('<h1>Statut Spółdzielni Mieszkaniowej</h1>'), '<h1>Statut Spółdzielni Mieszkaniowej</h1>', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM content_documents)
UNION ALL
SELECT 'REGULAMINY', 'Regulaminy', 'Regulamin porządku domowego', 'Zasady współżycia mieszkańców i porządku na klatkach', 'regulamin-porzadku-domowego.html', 'text/html', OCTET_LENGTH('<h1>Regulamin porządku domowego</h1>'), '<h1>Regulamin porządku domowego</h1>', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM content_documents);
