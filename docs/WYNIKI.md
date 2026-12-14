# Wyniki analizy dynamicznej (W5, punkty 2–7 sylabusa)

Raport dotyczy commitu `67b32e8` (gałąź `main`, 13.12.2026). Próby wykonano
14.12.2026. Liczby poniżej pochodzą z faktycznych uruchomień w opisanym
środowisku. Wynik lokalny nie jest prognozą działania na serwerze produkcyjnym.

## Środowisko prób

| Element | Wartość |
| --- | --- |
| System | Linux (kontener), 4 vCPU |
| Go | 1.26.0 |
| Node.js / npm | 22.23.5 / 10.9.9 |
| Baza | MariaDB 10.11.14, pusta baza `mirmilowo`, `utf8mb4_unicode_ci` |
| Instalacja bazy | `schema.sql`, `seed.sql`, migracje 012, 013, 014 (patrz `DOKUMENTACJA.md`, rozdz. 12.1) |
| Konta testowe | Utworzone narzędziem `backend/cmd` (`DEMO_PASSWORD`): admin, 2 aktywnych mieszkańców, 1 oczekujący, 1 odrzucony |
| Przeglądarka | Chromium dla Playwright 1.64.1 |

### Warunek wstępny: tymczasowa poprawka kompilacji

Kod w commicie `67b32e8` **nie kompiluje się** (przypadek [D1](#d1-backend-nie-kompiluje-się)).
Żeby przetestować pozostałe moduły, próby wykonano na **kopii** backendu poza
repozytorium:

1. usunięto błędny plik `internal/app/chat.go`;
2. dodano 4 puste funkcje (`listChatMessages`, `createChatMessage`,
   `listAdminChatMessages`, `setChatMessageVisibility`), które nic nie robią.

Repozytorium nie zostało zmienione. Wyniki dotyczące **czatu** są przez to
nieważne. Wszystkie pozostałe moduły testowano bez zmian w kodzie.

---

## S2. Testy jednostkowe

**Narzędzia:** `go test`, `go-sqlmock` (atrapa bazy: test sprawdza wysłane
zapytania SQL i symuluje odpowiedzi lub awarie), `net/http/httptest`
(wywołanie handlera bez sieci).

**Zakres zestawów (17 plików `_test.go`):**

| Pakiet | Co sprawdzają testy |
| --- | --- |
| `internal/app` | Logowanie, rotacja i usuwanie sesji, błędne hasło, kontrola `Origin`/CSRF, role, awarie SQL → 503, rejestracja i decyzje o kontach, ścisły JSON, stronicowanie, wysyłanie plików do wniosków, publiczne wydarzenia i ogłoszenia, regresje zgłoszonych błędów |
| `internal/events` | Walidacja pól i dat, stronicowanie, zapytania repozytorium |
| `internal/announcements` | Walidacja przetargów i ofert wynajmu |
| `internal/investments` | Walidacja statusu, postępu, budżetu i dat |
| `internal/requests` | Dozwolone przejścia statusów wniosku |
| `internal/chat` | Normalizacja i walidacja treści wiadomości |

**Polecenia i wyniki:**

```text
$ go test -count=1 -v ./... | grep -c -- '--- PASS'
131
$ go test -count=1 -v ./... | grep -- '--- FAIL'
(brak)
$ go test -count=1 -race ./...
ok  mirmilowo/backend/internal/announcements
ok  mirmilowo/backend/internal/app
ok  mirmilowo/backend/internal/chat
ok  mirmilowo/backend/internal/events
ok  mirmilowo/backend/internal/investments
ok  mirmilowo/backend/internal/requests
$ go test -cover ./...
internal/announcements  27.6%    internal/events       74.2%
internal/app            38.7%    internal/investments  40.5%
internal/chat           13.5%    internal/requests     13.6%
razem (go tool cover -func): 37.7% instrukcji
```

**Wnioski:**
- 131 przypadków (testy i podtesty) przechodzi. Detektor wyścigów (`-race`)
  nie zgłosił problemów.
- Pokrycie 37,7% mierzy wykonany kod, nie poprawność zachowań. Najsłabiej
  pokryte są `requests` (13,6%) i `chat` (13,5%). Repozytorium wniosków ma
  transakcje i kontrolę właściciela, które testuje dopiero test integracyjny S3.
- Pakiety `accounts` i `database` nie mają testów.
- `go vet ./...`: brak uwag na kopii z poprawką.

## S3. Testy integracyjne

**Strategia:** od dołu do góry.
1. **Baza:** świeża instalacja na pustej bazie.
2. **Go + baza:** prawdziwe żądania HTTP do backendu połączonego z MariaDB,
   skrypt [`wyniki/smoke-api.sh`](wyniki/smoke-api.sh).
3. **Next.js → Go → baza:** testy Playwright przez proxy Next.js (S4).

### Instalacja bazy

| Krok | Wynik |
| --- | --- |
| `schema.sql`, `seed.sql`, migracje 012, 013, 014 | Wszystkie bez błędów. Powstaje 14 tabel |
| Sam `schema.sql` (bez 013) + `GET /api/investments` | **503**, przypadek [D2](#d2-inwestycje-zwracają-503-po-instalacji-z-schemasql) |
| Migracja 012 klientem z `character_set_client=latin1` | Polskie znaki zepsute, przypadek [D3](#d3-zepsute-polskie-znaki-w-dokumentach) |

### Przepływ API na prawdziwej bazie

Uruchomienie:

```bash
API=http://127.0.0.1:8080 ORIGIN=http://localhost:3000 DEMO_PASSWORD='...' docs/wyniki/smoke-api.sh
```

| # | Przypadek | Oczekiwano | Otrzymano |
| --- | --- | --- | --- |
| 1 | `GET /api/health` | 200 | 200 |
| 2 | Rejestracja mieszkańca | 201 `pending` | 201 |
| 3 | Rejestracja z dopisanym `"role":"admin"` | 400 | 400 |
| 4 | Logowanie konta `pending` | 403 `account_pending` | 403 |
| 5 | Logowanie złym hasłem | 401 | 401 |
| 6 | Logowanie bez nagłówka `Origin` (CSRF) | 403 | 403 |
| 7 | Logowanie administratora | 200 | 200 |
| 8 | Administrator zatwierdza konto | 200 | 200 |
| 9 | Logowanie zatwierdzonego mieszkańca | 200 | 200 |
| 10 | Mieszkaniec → `GET /api/admin/users` | 403 | 403 |
| 11 | Gość → `GET /api/resident/requests` | 401 | 401 |
| 12 | Wniosek z prawdziwym PDF i symulacją podpisu | 201 `submitted` | 201 |
| 13 | Wniosek z plikiem `.pdf`, który nie jest PDF | 400 | 400 |
| 14 | Status `submitted` → `closed` (niedozwolony) | 409 | 409 |
| 15 | Status `submitted` → `in_progress` | 200 | 200 |
| 16 | Mieszkaniec odczytuje nowy status i historię | 200 | 200 |
| 17 | Inny mieszkaniec → cudzy wniosek | 404 | 404 |
| 18 | Formularz kontaktowy (gość) | 201 | 201 |
| 19–22 | Publiczne wydarzenia, przetargi, inwestycje, dokumenty | 200 | 200 |
| 23 | Wylogowanie | 200 | 200 |
| 24 | `GET /api/auth/me` po wylogowaniu | `{"user":null}` | `{"user":null}` |

**Wynik: 24/24 zgodne.** Przepływ z sylabusa (rejestracja → zatwierdzenie →
logowanie → złożenie wniosku → obsługa → odczyt statusu) działa na prawdziwej
bazie. Nie przetestowano integracyjnie czatu (D1) ani zachowania przy
restarcie backendu.

## S4. Testy funkcjonalne

**Narzędzie:** Playwright 1.64.1, Chromium.

**Stos:** produkcyjny build Next.js (`npm run build`, `next start`), backend Go
i MariaDB z danymi z S3.

**Dane testowe:** konta demonstracyjne podane w `E2E_ADMIN_*` i
`E2E_RESIDENT_*`.

```bash
cd frontend
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... E2E_RESIDENT_EMAIL=... E2E_RESIDENT_PASSWORD=... \
  npm run test:e2e -- --trace off --reporter=line
```

**Wynik (dwa pełne przebiegi):**

| Przebieg | Przechodzi | Nie przechodzi | Pominięte |
| --- | --- | --- | --- |
| 1 | 40 | 5 | 1 |
| 2 | 41 | 4 | 1 |

- Różnica między przebiegami to test `announcements.spec.ts:282`, niestabilny
  przy równoległym uruchomieniu.
- Pominięty test `requests.spec.ts:48` wymaga drugiego konta mieszkańca
  (`E2E_OTHER_RESIDENT_EMAIL`, `E2E_OTHER_RESIDENT_PASSWORD`). Uruchomiony
  osobno z tymi zmiennymi: **przechodzi**.
- Po uwzględnieniu tego: **42 z 46 testów przechodzi.** 4 stałe niepowodzenia:
  2 × czat (D1) i 2 × błąd w teście (D4).

| Plik | Scenariusze (wybrane) | Wynik |
| --- | --- | --- |
| `routes.spec.ts` | Wszystkie 14 tras menu się otwierają, powrót z kontaktu, menu admina na laptopie, pobieranie dokumentów | 16/17. Błąd „katalogi udostępniają pliki”, przypadek [D4b](#d4-błędy-w-testach-e2e) |
| `events.spec.ts` | Lista, szczegóły, czas Warszawy niezależny od strefy przeglądarki, archiwum, błąd połączenia, układ mobilny, blokada gościa i mieszkańca, pełny CRUD admina, zmiana czasu jesienią | Wszystkie przechodzą |
| `api.spec.ts` | Publiczne API w UTC, CRUD wydarzeń, blokada mieszkańca, stronicowanie bez pomijania rekordów | Wszystkie przechodzą |
| `announcements.spec.ts` | Zapis obu rodzajów ogłoszeń, długie listy, admin tworzy, publikuje i ukrywa ofertę, formularz przetargu | 3/4. Jeden błąd w teście ([D4a](#d4-błędy-w-testach-e2e)). Test `:282` niestabilny: nie przeszedł w przebiegu 1, przeszedł w przebiegu 2 i osobno |
| `requests.spec.ts` | API wniosków (dostęp do cudzych, błędne załączniki), mieszkaniec składa wniosek w przeglądarce, admin zmienia status | Wszystkie przechodzą (test API po podaniu drugiego konta) |
| `investments.spec.ts` | Lista z postępem, szczegóły, walidacja w panelu, uprawnienia API | Wszystkie przechodzą |
| `contact.spec.ts` | 5000 znaków Unicode, odczyt i oznaczenie w skrzynce | Przechodzi |
| `chat.spec.ts` | Gość, odświeżanie, wysyłanie, limit, moderacja, API | 2 nie przechodzą: brak handlerów czatu ([D1](#d1-backend-nie-kompiluje-się)) |

**Wnioski:** kluczowe ścieżki użytkownika (konta, wnioski, wydarzenia,
ogłoszenia, inwestycje, kontakt, dokumenty) działają w przeglądarce. Żaden
z błędów poza czatem nie wynika z błędu aplikacji. Wymagają poprawy testów.

## S5. Testy wydajności

**Kryteria przyjęte dla lokalnego pokazu:**
- brak błędów HTTP;
- p95 czasu odpowiedzi poniżej 100 ms przy 20 równoległych klientach.

**Narzędzie:** prosty generator obciążenia w Go
([`wyniki/loadgen/main.go`](wyniki/loadgen/main.go)). Wysyła *n* żądań GET
przez *c* równoległych klientów i liczy żądania na sekundę, percentyle czasu
odpowiedzi i kody HTTP.

**Stanowisko:** backend Go bezpośrednio, bez Next.js, z bazą MariaDB na tej
samej maszynie (4 vCPU). Generator też działa na tej maszynie i zabiera część
CPU.

```bash
go run docs/wyniki/loadgen/main.go -url "http://127.0.0.1:8080/api/events?period=upcoming" -n 3000 -c 20
```

| Endpoint | n | c | Żądań/s | p50 | p95 | p99 | max | Błędy |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/api/health` | 3000 | 20 | 23 124 | 0,67 ms | 2,02 ms | 3,22 ms | 8,71 ms | 0 |
| `/api/events?period=upcoming` | 3000 | 20 | 7 271 | 2,47 ms | 5,09 ms | 6,70 ms | 10,78 ms | 0 |
| `/api/announcements?type=TENDER` | 3000 | 20 | 8 171 | 2,18 ms | 4,69 ms | 6,53 ms | 10,28 ms | 0 |
| `/api/content/documents?section=druki` | 3000 | 20 | 4 239 | 4,35 ms | 8,26 ms | 11,22 ms | 17,08 ms | 0 |
| `/api/events?period=upcoming` | 3000 | **100** | 4 842 | 14,48 ms | 52,00 ms | 73,49 ms | 163,63 ms | 0 |

**Analiza:**
- Kryteria spełnione: 0 błędów, p95 ≤ 8,3 ms przy 20 klientach.
- Lista dokumentów jest najwolniejsza. Wykonuje dwa zapytania (lista i
  kategorie).
- Przy 100 klientach przepustowość spada o ok. 1/3, a p95 rośnie
  dziesięciokrotnie. **Hipoteza:** pula ma najwyżej 10 połączeń z bazą
  (`database.go`), więc pozostałe żądania czekają w kolejce. Hipotezy nie
  zweryfikowano zmianą konfiguracji.

**Do wykonania:** sylabus wymaga udokumentowania efektu konkretnej zmiany.
Proponowany eksperyment: zmienić `maxConnections` w `database.go` (np. 10 →
25), powtórzyć pomiar dla c=100 i porównać p95. Wymaga zmiany kodu przez
zespół backendu. Nie zmierzono też logowania, które celowo jest kosztowne
(bcrypt, koszt 12).

## S6. Debugowanie

### D1. Backend nie kompiluje się

- **Odtworzenie:** `cd backend && go build ./...` na commicie `67b32e8`.
- **Objaw:**
  ```text
  cmd/server/main.go:15:2: found packages app (admin_announcements.go) and chat (chat.go) in .../internal/app
  ```
- **Śledzenie:**
  1. `diff internal/app/chat.go internal/chat/chat.go` → pliki są identyczne.
  2. `git log -- backend/internal/app/chat.go` → plik dodano przez „Add files
     via upload” / „Create chat.go”.
  3. Po usunięciu kopii kompilator zgłasza kolejną przyczynę:
     ```text
     internal/app/app.go:120:70: a.listChatMessages undefined
     internal/app/app.go:121:82: a.createChatMessage undefined
     internal/app/app.go:122:72: a.listAdminChatMessages undefined
     internal/app/app.go:123:101: a.setChatMessageVisibility undefined
     ```
- **Przyczyna:** zamiast pliku z handlerami HTTP czatu (pakiet `app`) do
  katalogu `internal/app` wgrano kopię repozytorium czatu (pakiet `chat`).
  `app.go` rejestruje trasy do nieistniejących metod.
- **Poprawka:** dopisać 4 handlery w pakiecie `app` zgodnie z kontraktem
  [`INWESTYCJE_I_CZAT.md`](INWESTYCJE_I_CZAT.md) i usunąć kopię. Należy to do
  zespołu backendu.
- **Sprawdzenie obejścia:** z pustymi funkcjami `go build`, `go vet` i
  `go test` przechodzą (S2).

### D2. Inwestycje zwracają 503 po instalacji z `schema.sql`

- **Odtworzenie:** pusta baza i import samego `schema.sql`, potem
  `curl -i http://127.0.0.1:8081/api/investments`.
- **Objaw:**
  ```text
  HTTP 503 {"error":"Baza danych jest chwilowo niedostępna."}
  ```
- **Informacja z logu:** odpowiedź ma nagłówek `X-Request-ID`. Ten sam
  identyfikator jest w logu Go razem z błędem SQL:
  ```text
  database error request_id=BPQE7WI466QSPQGSS45UB7DRBV method=GET path="/api/investments"
    error="Error 1054 (42S22): Unknown column 'is_published' in 'SELECT'"
  ```
- **Przyczyna:** kolumnę `investments.is_published` (a także tabelę
  `chat_messages`) dodają tylko migracje 013 i 014. `schema.sql` nie został
  uzupełniony.
- **Poprawka / obejście:** po `schema.sql` wykonać migracje 012–014
  (`DOKUMENTACJA.md`, rozdz. 12.1).
- **Sprawdzenie:** po migracji 013 ten sam endpoint zwraca 200 (S3, przypadek
  21).

### D3. Zepsute polskie znaki w dokumentach

- **Odtworzenie:** import `012_content_management.sql` klientem `mariadb` z
  domyślnym `character_set_client=latin1`, potem
  `GET /api/content/documents?section=druki`.
- **Objaw:** `"title":"WzÃ³r wniosku o remont lokalu"` zamiast „Wzór”.
- **Śledzenie:**
  1. `file 012_content_management.sql` → plik jest poprawnym UTF-8 (bajty
     `303 263` = „ó”).
  2. `seed.sql` zawiera `SET NAMES utf8mb4` i jego dane są poprawne. Plik 012
     tego nie zawiera.
  3. `SHOW VARIABLES LIKE 'character_set_client'` → `latin1`.
- **Przyczyna:** klient wysłał bajty UTF-8 jako `latin1`. Serwer przekodował
  każdy bajt osobno (podwójne kodowanie).
- **Poprawka / obejście:** import z `--default-character-set=utf8mb4`.
  Docelowo dodać `SET NAMES utf8mb4;` na początku migracji.
- **Sprawdzenie:** po ponownym imporcie z poprawnym kodowaniem API zwraca
  `"Wzór wniosku o remont lokalu"`.

### D4. Błędy w testach E2E

**a) `announcements.spec.ts:219`**
- **Objaw:**
  ```text
  strict mode violation: getByRole('alert') resolved to 2 elements
  ```
- **Śledzenie:** pierwszy element to poprawny komunikat aplikacji („Powierzchnia:
  wartość „od” nie może być większa…”). Drugi to pusty `<div role="alert"
  id="__next-route-announcer__">`, który Next.js dodaje sam do każdej strony.
- **Przyczyna:** zbyt ogólny lokator w teście. Aplikacja działa poprawnie.
- **Poprawka (do zespołu testów):** zawęzić lokator, np.
  `guest.locator('#announcement-filter-error')`.

**b) `routes.spec.ts:63` „katalogi udostępniają pliki dokumentów do pobrania”**
- **Objaw:**
  ```text
  expect(count).toBeGreaterThan(0)  Received: 0
  ```
- **Śledzenie:** skrypt Playwright liczący linki zaraz po wejściu na stronę i
  po 2 s:
  ```text
  /druki       od razu: 0   po 2 s: 3
  /regulaminy  od razu: 0   po 2 s: 2
  ```
- **Przyczyna:** lista dokumentów wczytuje się asynchronicznie, a
  `locator.count()` nie czeka. Aplikacja działa poprawnie.
- **Poprawka:** przed liczeniem poczekać na pierwszy link, np.
  `await expect(links.first()).toBeVisible()`.

## S7. Narzędzia i zasady ich doboru

### Użyte w tym raporcie

| Narzędzie | Zastosowanie | Dlaczego |
| --- | --- | --- |
| `go test` | Testy jednostkowe backendu (S2) | Wbudowane w Go, bez dodatkowych zależności |
| `go test -race` | Wykrywanie wyścigów danych | Backend obsługuje żądania równolegle w gorutynach |
| `go test -cover`, `go tool cover` | Pokrycie kodu | Pokazuje nieprzetestowane miejsca (`requests`, `chat`) |
| `go-sqlmock` | Atrapa bazy w testach jednostkowych | Pozwala testować błędy SQL i transakcje bez prawdziwej bazy |
| `go vet`, `tsc --noEmit` | Kontrole statyczne uzupełniające analizę | Szybko wykrywają błędy typów i podejrzane konstrukcje |
| `curl` + skrypt Bash | Testy integracyjne API (S3) | Zero zależności, czytelny wynik, łatwe powtórzenie |
| MariaDB 10.11 | Prawdziwa baza do S3–S5 | Zgodna z XAMPP używanym przez zespół |
| Playwright | Testy funkcjonalne w przeglądarce (S4) | Projekt ma już 46 testów. Obsługuje Chromium i scenariusze wieloużytkownikowe |
| Generator `loadgen` (Go) | Testy obciążeniowe (S5) | Narzędzia `ab`/`hey` nie były zainstalowane. 66 linii Go daje percentyle i kody HTTP |
| Logi Go z `X-Request-ID` | Debugowanie (S6) | Łączą odpowiedź klienta z błędem SQL w logu serwera |
| `git log`, `diff`, `file` | Debugowanie (S6) | Ustalenie, skąd i kiedy pojawił się błędny plik i kodowanie |

### Rozważane, nieużyte

| Narzędzie | Do czego mogłoby służyć | Dlaczego nie teraz |
| --- | --- | --- |
| k6, JMeter, `hey` | Bardziej rozbudowane scenariusze obciążenia | Wymagają instalacji. Proste GET-y pokrywa `loadgen` |
| Delve (`dlv`) | Debugowanie krokowe Go | Przypadki D1–D4 rozwiązały komunikaty kompilatora i logi |
| `pprof` | Profilowanie CPU i pamięci przy obciążeniu | Przydatne przy weryfikacji hipotezy z S5 |
| Testcontainers / Docker Compose | Powtarzalna baza do testów integracyjnych | Projekt nie ma konfiguracji Dockera |
| OWASP ZAP | Automatyczne testy bezpieczeństwa | Poza zakresem W5 |
