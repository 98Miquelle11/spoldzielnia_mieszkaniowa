SET NAMES utf8mb4;

START TRANSACTION;

INSERT INTO cultural_events
  (title, description, starts_at, ends_at, location, is_published)
SELECT
  'Wspólne wyjście do GOK na wystawę sztuki',
  'Zapraszamy mieszkańców Mirmiłowa na wspólne wyjście do Gminnego Ośrodka Kultury. Obejrzymy wystawę sztuki lokalnych twórców i porozmawiamy o prezentowanych pracach. Zbiórka przy wejściu do GOK o godzinie 17:00. Wydarzenie fikcyjne, przygotowane na potrzeby projektu akademickiego.',
  '2026-11-21 16:00:00',
  '2026-11-21 18:00:00',
  'Gminny Ośrodek Kultury, sala wystawowa (lokalizacja fikcyjna)',
  1
WHERE NOT EXISTS (
  SELECT 1 FROM cultural_events
  WHERE title = 'Wspólne wyjście do GOK na wystawę sztuki'
    AND starts_at = '2026-11-21 16:00:00'
);

INSERT INTO cultural_events
  (title, description, starts_at, ends_at, location, is_published)
SELECT
  'Sylwester 2024 dla mieszkańców',
  'Archiwalne ogłoszenie o spotkaniu sylwestrowym mieszkańców Mirmiłowa, podczas którego wspólnie żegnaliśmy rok 2023 i witaliśmy rok 2024. W programie przewidziano muzykę, wspólne rozmowy i symboliczne odliczanie do północy. Wydarzenie fikcyjne, przygotowane na potrzeby projektu akademickiego.',
  '2023-12-31 19:00:00',
  '2024-01-01 01:00:00',
  'Świetlica osiedlowa Mirmiłowo (lokalizacja fikcyjna)',
  1
WHERE NOT EXISTS (
  SELECT 1 FROM cultural_events
  WHERE title = 'Sylwester 2024 dla mieszkańców'
    AND starts_at = '2023-12-31 19:00:00'
);

INSERT INTO cultural_events
  (title, description, starts_at, ends_at, location, is_published)
SELECT
  'Sylwester 2027 dla mieszkańców',
  'Robocze ogłoszenie o planowanym spotkaniu sylwestrowym mieszkańców Mirmiłowa na zakończenie roku 2026. Wstępnie przewidziano muzykę, poczęstunek i wspólne powitanie roku 2027. Ogłoszenie jest ukryte do czasu zatwierdzenia programu przez administratora. Wydarzenie fikcyjne, przygotowane na potrzeby projektu akademickiego.',
  '2026-12-31 19:00:00',
  '2027-01-01 01:00:00',
  'Świetlica osiedlowa Mirmiłowo (lokalizacja fikcyjna)',
  0
WHERE NOT EXISTS (
  SELECT 1 FROM cultural_events
  WHERE title = 'Sylwester 2027 dla mieszkańców'
    AND starts_at = '2026-12-31 19:00:00'
);

INSERT INTO cultural_events
  (title, description, starts_at, ends_at, location, is_published)
SELECT
  'Zimowe spotkanie mieszkańców Mirmiłowa',
  'Przykładowe spotkanie z warsztatami i wspólnym dekorowaniem świetlicy. Wydarzenie fikcyjne, przygotowane na potrzeby pokazu projektu.',
  '2026-12-19 15:00:00',
  '2026-12-19 17:00:00',
  'Świetlica osiedlowa Mirmiłowo (lokalizacja fikcyjna)',
  1
WHERE NOT EXISTS (
  SELECT 1 FROM cultural_events
  WHERE title = 'Zimowe spotkanie mieszkańców Mirmiłowa'
    AND starts_at = '2026-12-19 15:00:00'
);

INSERT INTO announcements
  (type, title, slug, content, status, deadline_at)
SELECT
  'TENDER',
  'Przetarg na remont dachu',
  'przetarg-remont-dachu',
  'Spółdzielnia zaprasza do składania ofert na remont dachu. Przykład demonstracyjny.',
  'PUBLISHED',
  '2026-12-20 12:00:00'
WHERE NOT EXISTS (
  SELECT 1 FROM announcements WHERE slug = 'przetarg-remont-dachu'
);

INSERT INTO announcements
  (type, title, slug, content, status, deadline_at, rental_type, area, price, availability,
   premises_description, contact_info)
SELECT
  'RENTAL',
  'Wynajem lokalu użytkowego',
  'wynajem-lokalu-uzytkowego',
  'Spółdzielnia oferuje lokal użytkowy do wynajęcia. Przykład demonstracyjny.',
  'PUBLISHED',
  NULL,
  'PREMISES',
  40,
  1800,
  'AVAILABLE',
  'Lokal o powierzchni 40 m² na parterze budynku.',
  'Kontakt: administracja@example.test, tel. 000 000 000.'
WHERE NOT EXISTS (
  SELECT 1 FROM announcements WHERE slug = 'wynajem-lokalu-uzytkowego'
);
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

COMMIT;
