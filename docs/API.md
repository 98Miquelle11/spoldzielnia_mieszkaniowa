# Kontrakty API Mirmiłowa

Przeglądarka wysyła żądania do `/api` na adres Next.js. Proxy przekazuje
je do Go. Operacje zapisu wymagają nagłówka `Origin` równego `APP_ORIGIN`
i formatu wskazanego przy trasie. Standardowy format zapisu to JSON.
Daty i godziny w odpowiedziach API to RFC 3339 w UTC. Kalendarz prezentuje
je w strefie `Europe/Warsaw`.

Błędy zawierają `error` z komunikatem oraz opcjonalne `code` i `fields`.
Kod 401 oznacza brak aktywnej sesji, 403 brak dostępu albo niezgodny Origin,
409 konflikt zapisu, 415 nieobsługiwany format, a 503 niedostępność bazy.
Listy stronicowane zwracają `{items, pagination: {page, limit, has_more}}`.
Domyślna strona to 1, domyślny limit to 20, maksymalny to 50.

## Konta i sesje

| Metoda i trasa | Dostęp i dane wejściowe | Wynik |
| --- | --- | --- |
| `POST /api/auth/register` | Publiczna. JSON `{email, password}`. Hasło od 12 do 72 bajtów. | 201 `{"status":"pending"}`. 400 dla niepoprawnych danych i dodatkowych pól. 409 `email_in_use` przy powtórzonym e-mailu. |
| `POST /api/auth/login` | Publiczna. JSON `{email, password}`. | 200 `{user: {id, email, role}}` oraz cookie sesji. 401 dla błędnych danych. 403 z kodem `account_pending` lub `account_rejected` po weryfikacji poprawnego hasła do nieaktywnego konta. |
| `GET /api/auth/me` | Odczyt cookie sesji. | 200 z `{user: {id, email, role}}` lub `{"user":null}`. |
| `POST /api/auth/logout` | JSON `{}`. | 200 `{"ok":true}`. Usuwa sesję i cookie. |
| `GET /api/admin/users` | Aktywny admin. Parametry `status=pending\|active\|rejected\|all`, `page`, `limit`. | 200, stronicowana lista mieszkańców z polami `id, email, role, status, created_at`. Domyślny status to `pending`. |
| `PATCH /api/admin/users/{id}/status` | Aktywny admin. JSON `{"status":"active"}` lub `{"status":"rejected"}`. | 200 `{id, status}`, również przy ponowieniu tej samej decyzji. 404 dla braku konta mieszkańca lub identyfikatora admina. 409 `account_already_decided` dla sprzecznej decyzji. |

Go nadaje samodzielnie rejestrowanemu kontu rolę `mieszkaniec` i status
`pending`. Tylko oczekujące konto może otrzymać decyzję. Decyzję zapisuje
warunkowy UPDATE, więc przy jednoczesnych sprzecznych decyzjach wygrywa
pierwszy zapis. Konto oczekujące lub odrzucone nie dostaje sesji.
Model `users` zawiera identyfikator, unikatowy e-mail, hash hasła, rolę,
status i datę utworzenia. `sessions` wiąże hash tokenu z kontem i terminem
wygaśnięcia. Przy każdym chronionym żądaniu Go odczytuje aktualny stan konta.

## Dostęp w modułach

| Operacja | Gość | Aktywny mieszkaniec | Aktywny administrator |
| --- | --- | --- | --- |
| Publiczne treści, wydarzenia i terminy | Odczyt | Odczyt | Odczyt, a zapis treści przez API admina |
| Publiczne wzory dokumentów i regulaminy | Pobranie | Pobranie | Pobranie |
| Wysyłka formularza kontaktowego | Tak | Tak | Tak i odczyt skrzynki |
| Wnioski i załączniki | Brak | Tworzenie i odczyt własnych | Odczyt oraz zmiana statusu |
| Czat | Brak | Odczyt i wysyłka | Odczyt i moderacja |
| Decyzja o rejestracji | Brak | Brak | Decyzja o oczekującym mieszkańcu |

Kontom oczekującym i odrzuconym pozostają funkcje publiczne. W Go użyj
`RequireRole` przed obsługą prywatnej trasy oraz `AuthenticatedUser(r)` do
odczytania identyfikatora konta z kontekstu. Własność wniosku sprawdzaj przy
odczycie, pobraniu pliku i każdej operacji na zasobie. Identyfikator właściciela
pochodzi z sesji. Dla multipart użyj `a.requireOrigin(requireMediaType("multipart/form-data", handler))`
wraz z kontrolą roli i limitem rozmiaru.

## Kontrakty modułów

Poniższe trasy określają interfejs do równoległej pracy w Next.js i Go.
Dostępne już trasy wydarzeń `/api/events` i `/api/admin/events` zachowują
dotychczasowe metody i format odpowiedzi.

### Ogłoszenia i inwestycje

Oba rodzaje ogłoszeń są zapisywane w tabeli `announcements`. Typ to
`TENDER` albo `RENTAL`, a status to `DRAFT`, `PUBLISHED` albo `ARCHIVED`.

| Metoda i trasa | Parametry i wynik |
| --- | --- |
| `GET /api/announcements` | Publiczna lista opublikowanych ogłoszeń. Akceptuje `type=TENDER\|RENTAL`, `page`, `limit` oraz filtry opisane niżej. Element zawiera `id, type, title, deadline_at, procedure_status, rental_type, area, price, availability, details_url`. |
| `GET /api/announcements/{slug}` lub `GET /api/announcements/id/{id}` | Publiczne szczegóły. Obie trasy zwracają 404 dla szkiców, ukrytych ogłoszeń i nieistniejących rekordów. |
| `GET /api/announcements/id/{id}/documents/{document_id}` | Publiczne przekierowanie do dokumentu tylko wtedy, gdy dokument należy do opublikowanego przetargu; pozostałe przypadki zwracają 404. |
| `GET /api/admin/announcements` | Stronicowana lista wszystkich statusów dla administratora. Akceptuje `type`, `page`, `limit`. Element zawiera status postępowania i parametry wynajmu. |
| `GET /api/admin/announcements/{id}` | Pełny rekord do formularza administratora. |
| `POST /api/admin/announcements` | Tworzy szkic i zwraca 201, `{id}` oraz nagłówek `Location`. |
| `PUT /api/admin/announcements/{id}` | Zastępuje dane formularza i zwraca 204. Status pozostaje taki sam. |
| `PATCH /api/admin/announcements/{id}/publication` | JSON `{"published":true}` publikuje, a `{"published":false}` ukrywa opublikowany wpis. Zwraca 204, także przy powtórzeniu tej samej operacji. |

Publiczna lista jest sortowana malejąco według daty publikacji lub utworzenia
oraz ID. Filtry przetargów: `procedure_status=ANNOUNCED|IN_PROGRESS|EVALUATION|CLOSED|CANCELLED`
i `deadline_status=ACTIVE|ARCHIVED` (termin odpowiednio nieupłynięty lub miniony).
Filtry wynajmu: `rental_type=PREMISES|PARKING_SPACE|ROOM`, `min_area`, `max_area`,
`min_price`, `max_price` oraz `availability=AVAILABLE|RESERVED|RENTED`.
Zakresy są inkluzywne. Nie można łączyć filtrów dla obu rodzajów ogłoszeń.

Publiczne szczegóły zawierają `id, type, title, slug, content, deadline_at`,
`procedure_status`, parametry wynajmu, jeśli dotyczą ogłoszenia, oraz listę
dokumentów przetargowych. Dokument publiczny zawiera `id, name, file_type,
download_url`, bez ujawniania źródłowego URL. Szczegóły w przeglądarce są
dostępne pod `/ogloszenia/{slug}` i `/ogloszenia/id/{id}`.

Formularz administratora przyjmuje `type, title, slug, content, deadline_at,
procedure_status, documents, rental_type, area, price, availability,
premises_description, contact_info`. `procedure_status` przyjmuje
`ANNOUNCED, IN_PROGRESS, EVALUATION, CLOSED, CANCELLED`. Dokument to
`{name, url, file_type}` z adresem HTTP/HTTPS; lista może zawierać do 10 pozycji
i jest zastępowana przy każdej edycji. Dokumenty są pobierane przez endpoint
sprawdzający, czy przetarg jest opublikowany. `rental_type` przyjmuje
`PREMISES, PARKING_SPACE, ROOM`, a `availability` `AVAILABLE, RESERVED, RENTED`.
`area` (m²) i `price` (zł/miesiąc) są opcjonalnymi wartościami dziesiętnymi
z najwyżej dwoma miejscami po przecinku.
Przetarg wymaga opisu i terminu RFC 3339. Oferta wynajmu wymaga opisu lokalu
i danych kontaktowych, pozwala na dodatkowy opis i przekazuje `deadline_at: null`.
Tytuł ma do 200 znaków, a adres do 220 małych liter ASCII, cyfr i pojedynczych
myślników między częściami. Pola tekstowe typu `TEXT` przyjmują do 65 535
bajtów. Dane niespełniające reguł zwracają 400, a zajęty adres zwraca 409
z kodem `announcement_slug_in_use`. Aktywna sesja administratora jest wymagana
dla całego panelu API.

- Model `investments` przygotowuje pola edytowane przez administratora:
  `title, description, budget, start_date, end_date, contractor, gallery_urls,
  status, progress`. Statusy to `PLANNING`, `IN_PROGRESS`, `COMPLETED`,
  `ON_HOLD`; postęp musi być liczbą całkowitą z zakresu 0–100. Publiczne ani
  administracyjne endpointy inwestycji nie są jeszcze częścią tego etapu.

### Wnioski i załączniki

- `resident_requests` zawiera `id, user_id, type, subject, description,
  signature_simulated_at, status, created_at, updated_at`.
  `request_status_history` zapisuje wniosek, status, czas i konto wykonujące
  zmianę. Statusy to `submitted`, `in_progress`, `closed` i `rejected`
  (wysłany, w trakcie, zakończony, odrzucony).
- `POST /api/resident/requests` przyjmuje multipart z częścią `request`
  zawierającą JSON `{type, subject, description, signature_simulated}`
  i opcjonalnie powtarzanym polem `attachments`. Symulację oznaczamy
  jawnie w UI i zapisujemy czas jej wykonania przy wartości `true`.
  Odpowiedź 201 zwraca `{id, status}`. Typ to identyfikator o długości do
  50 znaków, np. `general`. Temat ma do 200, a opis do 5000 znaków.
- `GET /api/resident/requests` listuje własne wnioski, a
  `GET /api/resident/requests/{id}` zwraca dane, historię i metadane plików.
  `GET /api/admin/requests` i `GET /api/admin/requests/{id}` służą adminowi.
  `PATCH /api/admin/requests/{id}/status` przyjmuje `{status}`.
  Przejścia to `submitted` → `in_progress` lub `rejected`, a następnie
  `in_progress` → `closed` lub `rejected`. Pierwszy zapis i każda zmiana
  tworzą wpis historii. Ponowienie bieżącego statusu zwraca 200, a
  niedozwolone przejście 409 z kodem `invalid_status_transition`.
- `request_attachments` wiąże plik z wnioskiem. Przechowuje
  `id, request_id, filename, content_type, size_bytes, payload`.
  W JSON udostępnia `id, filename, content_type, size_bytes`.
  `GET /api/requests/{id}/attachments/{attachment_id}` wymaga właściciela
  lub administratora i potwierdzenia związku pliku z wnioskiem.
  Limity to 3 pliki na wniosek, 5 MiB na plik oraz formaty PDF, PNG
  i JPEG. Serwer sprawdza nazwę, zgodność rozszerzenia z danymi i nagłówki formatu.
  Pobrany plik jest
  wysyłany jako załącznik z `Cache-Control: private, no-store`.
  Zapis wniosku, wpisu historii i plików odbywa się w jednej transakcji.

### Czat i kalendarz

- `chat_messages` przechowuje `id, user_id, body, created_at, hidden_at`.
  `GET /api/chat/messages` zwraca widoczne komunikaty z `id, author,
  body, created_at`. Parametry `after_id` i `before_id` obsługują
  odpytywanie i historię. `POST /api/chat/messages` wymaga aktywnego
  mieszkańca i JSON `{body}`. Dopuszcza do 1000 znaków i zwraca 201.
  `DELETE /api/admin/chat/messages/{id}` ukrywa wiadomość i zwraca 204.
- `GET /api/calendar?from=2026-12-01&to=2027-01-01` zwraca
  `{items}` z publicznymi terminami. Zakres `from` włącznie i `to`
  wyłącznie określają dni w `Europe/Warsaw`. Element zawiera `id,
  category, title, starts_at, ends_at, href`. Kategorie to `event`,
  `important`, `urgent`, `request_deadline`, `survey_deadline`.
- Gotowe źródło terminów ogłoszeń to
  `GET /api/calendar/announcement-deadlines?from=2030-03-01&to=2030-04-01`.
  Zakres jest półotwarty według dni w `Europe/Warsaw` i ma najwyżej 366 dni.
  Odpowiedź zawiera `items` i `pagination` z opcjonalnymi parametrami
  `page` i `limit`. Źródło zwraca terminy opublikowanych przetargów rosnąco
  według terminu i ID. Punkt w czasie ma równe `starts_at` i `ends_at`.
  Przykładowy element to
  `{"id":"announcement:12","category":"important","title":"Przetarg na remont","starts_at":"2030-03-15T11:00:00Z","ends_at":"2030-03-15T11:00:00Z","href":"/ogloszenia/id/12"}`.
- Terminy wydarzeń mają pochodzić z `cultural_events`. Planowana tabela
  `calendar_entries` obejmuje
  pozostałe publiczne wpisy. Administrator zarządza nimi przez
  `GET/POST /api/admin/calendar` i `PUT/DELETE /api/admin/calendar/{id}`.

### Dokumenty i kontakt

- Strony `/druki` i `/regulaminy` udostępniają wzory demonstracyjne
  z nazwą, formatem i celem. Prywatne załączniki obsługuje API wniosków.
- `POST /api/contact` przyjmuje JSON `{name, email, subject, message}`,
  zapisuje wiadomość i zwraca 201 `{"status":"received"}`. Treść przyjmuje do
  5000 znaków Unicode, a całe żądanie do 64 KiB.
- `GET /api/admin/messages` zwraca stronicowaną listę z filtrem
  `status=new`, `status=handled` albo `status=all` (domyślnie wszystkie).
  `GET /api/admin/messages/{id}` zwraca szczegóły. Rekord zawiera pola
  formularza oraz `id, created_at, handled_at, status`.
- `PATCH /api/admin/messages/{id}/status` przyjmuje JSON
  `{"status":"handled"}`, zapisuje czas obsłużenia i zwraca 204. Ponowienie
  zwraca 204 i zachowuje pierwotny czas. Brak wiadomości zwraca 404.
  Wszystkie trzy trasy skrzynki wymagają aktywnej sesji administratora.

## Kolejność migracji modułów

Migracje dodawaj do `database/migrations`. Schemat czystej instalacji
uzupełnij w `database/schema.sql`, a seed w wybranej bazie QA.

| Numer | Właściciel | Model |
| --- | --- | --- |
| 001 | Istniejący | `cultural_events` |
| 002 | D1 | status konta i indeks listy mieszkańców |
| 003 | Istniejący | `contact_messages` |
| 004 | D4 | wspólny model `announcements` |
| 005 | D4 | model `investments` |
| 006, 007 | D3 | wnioski, historia statusów i załączniki |
| 008, 009 | D5 | czat i dodatkowe wpisy kalendarza |
| 010 | Kontakt | czas obsłużenia wiadomości |
| 011 | Ogłoszenia | status postępowania, parametry wynajmu i dokumenty przetargowe |