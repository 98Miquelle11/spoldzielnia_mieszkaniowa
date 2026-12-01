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

## Kontrakty do implementacji przez właścicieli modułów

Poniższe trasy określają interfejs do równoległej pracy w Next.js i Go.
Dostępne już trasy wydarzeń `/api/events` i `/api/admin/events` zachowują
dotychczasowe metody i format odpowiedzi.

### Przetargi, wynajem i inwestycje

- `announcements` zawiera `id, kind, title, description, deadline_at,
  location, contact, is_published, created_at, updated_at`. Typ `kind`
  przyjmuje `tender` albo `rental`. Przetarg wymaga terminu, wynajem opisu
  lokalu oraz kontaktu. Termin jest opcjonalny dla wynajmu.
- `GET /api/announcements?kind=tender\|rental` i
  `GET /api/announcements/{id}` udostępniają tylko publikowane rekordy.
  Lista korzysta ze wspólnej paginacji. Admin korzysta z listy
  `GET /api/admin/announcements`, zapisu `POST /api/admin/announcements`
  i aktualizacji `PUT /api/admin/announcements/{id}`. Pole
  `is_published` steruje opublikowaniem albo ukryciem.
- `investments` zawiera `id, title, description, status, progress,
  created_at, updated_at`. Status to `planned`, `in_progress` lub
  `completed`, a postęp to liczba całkowita 0–100. Publiczne
  `GET /api/investments` i `GET /api/investments/{id}` odczytują dane.
  Admin tworzy i edytuje przez `POST /api/admin/investments` i
  `PUT /api/admin/investments/{id}`.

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
  Odpowiedź 201 zwraca `{id, status}`. Dane demo mogą używać typu `general`.
- `GET /api/resident/requests` listuje własne wnioski, a
  `GET /api/resident/requests/{id}` zwraca dane, historię i metadane plików.
  `GET /api/admin/requests` i `GET /api/admin/requests/{id}` służą adminowi.
  `PATCH /api/admin/requests/{id}/status` przyjmuje `{status}`.
  Przejścia to `submitted` → `in_progress` lub `rejected`, a następnie
  `in_progress` → `closed` lub `rejected`. Zmiana zapisuje historię.
- `request_attachments` wiąże plik z wnioskiem. Przechowuje
  `id, request_id, storage_key, filename, content_type, size_bytes`.
  W JSON udostępnia `id, filename, content_type, size_bytes`.
  `GET /api/requests/{id}/attachments/{attachment_id}` wymaga właściciela
  lub administratora i potwierdzenia związku pliku z wnioskiem.
  Limity do wspólnego wdrożenia to 3 pliki na wniosek, 5 MiB na plik
  oraz formaty PDF, PNG i JPEG. Zapis pliku i metadanych musi zachować
  spójność po błędzie lub ponowieniu.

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
- Terminy wydarzeń pochodzą z `cultural_events`, terminy ogłoszeń
  z opublikowanych `announcements`. `calendar_entries` obejmuje
  pozostałe publiczne wpisy. Administrator zarządza nimi przez
  `GET/POST /api/admin/calendar` i `PUT/DELETE /api/admin/calendar/{id}`.

### Dokumenty i kontakt

- Strony `/druki` i `/regulaminy` udostępniają wzory demonstracyjne
  z nazwą, formatem i celem. Prywatne załączniki obsługuje API wniosków.
- `POST /api/contact` przyjmuje JSON `{name, email, subject, message}`
  i zapisuje wiadomość. Zwraca 201 `{"ok":true}`. Administrator odczytuje
  wpisy z listy `GET /api/admin/contact` i szczegółów
  `GET /api/admin/contact/{id}`. `contact_messages` zachowuje wszystkie
  pola formularza, `id` i `created_at`.

## Kolejność migracji modułów

Migracje dodawaj do `database/migrations`. Schemat czystej instalacji
uzupełnij w `database/schema.sql`, a seed w wybranej bazie QA.

| Numer | Właściciel | Model |
| --- | --- | --- |
| 001 | Istniejący | `cultural_events` |
| 002 | D1 | status konta i indeks listy mieszkańców |
| 003, 004 | D4 | ogłoszenia i inwestycje |
| 005, 006 | D3 | wnioski, historia statusów i załączniki |
| 007, 008 | D5 | czat i dodatkowe wpisy kalendarza |
| 009 | D6 | wiadomości kontaktowe |
