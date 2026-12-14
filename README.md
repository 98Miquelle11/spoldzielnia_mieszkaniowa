# Mirmiłowo — Go + Next.js + MySQL

Backend jest napisany w Go, frontend w Next.js/React/TypeScript. Baza to
MySQL/MariaDB.

## Co działa

Pełny opis funkcji, ról, API i znanych problemów jest w
[`DOKUMENTACJA.md`](DOKUMENTACJA.md), a wyniki testów w
[`docs/WYNIKI.md`](docs/WYNIKI.md). W skrócie:

- konta `mieszkaniec` i `admin`, rejestracja z akceptacją administratora,
  trwałe sesje w bazie (8 h);
- imprezy kulturalne, przetargi, wynajem, inwestycje i kalendarz terminów
  z panelami administratora;
- struktura, historia oraz druki i regulaminy do pobrania, edytowane
  w panelu treści;
- E-mieszkaniec: wnioski z załącznikami, statusy z historią i symulowany
  podpis;
- formularz kontaktowy ze skrzynką administratora;
- czat mieszkańców z moderacją.

> ⚠️ W bieżącej wersji (`67b32e8`) backend **nie kompiluje się**, bo brakuje
> handlerów HTTP czatu (`backend/internal/app/chat.go` jest kopią pakietu
> `chat`). Szczegóły: `DOKUMENTACJA.md`, rozdz. 16.1.

## Wymagania

- Go 1.26 lub nowszy — https://go.dev/dl/
- Node.js 20.9 lub nowszy (zalecany aktualny LTS) — https://nodejs.org/
- MySQL 8 lub MariaDB; można użyć MySQL/MariaDB z istniejącego XAMPP.

Apache i PHP nie obsługują nowej aplikacji. W XAMPP możesz korzystać z Apache
wyłącznie po to, aby otworzyć phpMyAdmin i zaimportować bazę.

## 1. Utwórz bazę

W XAMPP uruchom MySQL oraz Apache. Otwórz http://localhost/phpmyadmin
i utwórz bazę `mirmilowo` z porównywaniem `utf8mb4_unicode_ci`. Kliknij
bazę `mirmilowo` w lewym panelu, przejdź do zakładki **Import** i wskaż
`database/schema.sql`. Plik tworzy tabele w wybranej bazie.

Alternatywnie w terminalu klienta MySQL:

```sql
CREATE DATABASE IF NOT EXISTS mirmilowo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mirmilowo;
SOURCE /pelna/sciezka/do/mirmilowo/database/schema.sql;
SOURCE /pelna/sciezka/do/mirmilowo/database/seed.sql;
SOURCE /pelna/sciezka/do/mirmilowo/database/migrations/012_content_management.sql;
SOURCE /pelna/sciezka/do/mirmilowo/database/migrations/013_investments_publication.sql;
SOURCE /pelna/sciezka/do/mirmilowo/database/migrations/014_chat.sql;
```

W phpMyAdmin po `schema.sql` zaimportuj w ten sam sposób kolejno poniższe pliki
(polecenia SQL wyżej robią to od razu):

1. `database/seed.sql` — przykładowe wydarzenia i ogłoszenia;
2. `database/migrations/012_content_management.sql` — struktura, historia
   i dokumenty demonstracyjne;
3. `database/migrations/013_investments_publication.sql` — kolumna publikacji
   inwestycji (bez niej `/api/investments` zwraca 503);
4. `database/migrations/014_chat.sql` — tabela czatu.

`schema.sql` nie zawiera jeszcze zmian z migracji 013 i 014. Migracja 012 nie
ustawia kodowania, więc w kliencie konsolowym użyj
`--default-character-set=utf8mb4`, a w phpMyAdmin kodowania UTF-8. Inaczej
polskie znaki w dokumentach zapiszą się błędnie.

Jeśli aktualizujesz istniejącą bazę z wcześniejszej wersji, wybierz ją i wykonaj
brakujące migracje z `database/migrations/` w kolejności numeracji (001–007,
010–014; numerów 008 i 009 nie ma).

`database/seed.sql` nie dodaje kont ze wspólnymi hasłami. Konta utworzysz w kroku 3.
Ponowny import schematu nie usuwa danych. `IF NOT EXISTS` nie aktualizuje jednak
struktury już istniejących tabel — dla przyszłych zmian przygotuj migracje SQL.

## 2. Uruchom backend Go

Na Windows otwórz PowerShell w głównym folderze projektu. Najpierw zbuduj
serwer jako `backend/server.exe`, a potem uruchom go w tym samym oknie.

```powershell
cd backend
$env:DB_ADDR = "127.0.0.1:3306"
$env:DB_NAME = "mirmilowo"
$env:DB_USER = "root"
$env:DB_PASSWORD = ""
$env:APP_ORIGIN = "http://localhost:3000"
go build -o .\server.exe ./cmd/server
if ($LASTEXITCODE -eq 0) { .\server.exe }
```

Wartości odpowiadają typowej lokalnej instalacji XAMPP. Jeśli konto `root`
ma hasło lub baza działa na innym porcie, ustaw własne wartości. Dostępne
ustawienia opisuje `backend/.env.example`. Go odczytuje zmienne z bieżącego
procesu PowerShell.

Na macOS i Linuksie otwórz terminal w głównym folderze projektu i wykonaj
polecenia poniżej.

```bash
cd backend
export DB_ADDR=127.0.0.1:3306 DB_NAME=mirmilowo DB_USER=root DB_PASSWORD=''
export APP_ORIGIN=http://localhost:3000
go run ./cmd/server
```

Po starcie terminal pokaże `Mirmiłowo API: 127.0.0.1:8080`. Zostaw go otwartego.
W drugim PowerShellu możesz sprawdzić, czy API łączy się z bazą. Pole `ok`
powinno mieć wartość `True`.

```powershell
Invoke-RestMethod http://127.0.0.1:8080/api/health
```

Po zmianie kodu Go na Windows zatrzymaj serwer przez `Ctrl+C`, ponów kompilację
i uruchom nowy plik.

### Windows blokuje `asm.exe`

Komunikat „Zasady kontroli aplikacji zablokowały ten plik” dla `asm.exe`
oznacza, że Windows zatrzymał narzędzie Go w trakcie kompilacji. Sprawdź
instalację poleceniami poniżej. Ostatnie działa także poza folderem projektu.

```powershell
where.exe go
go version
go env GOROOT GOTOOLDIR
go tool asm -V
```

Na własnym komputerze sprawdź wersję Go i ścieżkę z `where.exe go`. W razie
potrzeby użyj [oficjalnego instalatora MSI](https://go.dev/dl/) i otwórz nowy
PowerShell. Jeśli Windows nadal blokuje asembler, użyj diagnostyki poniżej.

### Windows blokuje `server.exe`

Komunikat o blokadzie po udanej kompilacji oznacza, że Windows zatrzymał gotowy
program przed startem backendu. Polecenie `go run ./cmd/server` automatycznie
buduje i uruchamia plik z folderu tymczasowego. Oddzielne `go build` i
`.\server.exe` pozwalają sprawdzić oba etapy osobno. Plik wynikowy nadal
podlega aktywnym zasadom Windows.

Zaraz po wystąpieniu blokady sprawdź zdarzenie dla konkretnego pliku.

```powershell
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-CodeIntegrity/Operational', 'Microsoft-Windows-AppLocker/EXE and DLL'
    Id = 3077, 8004
    StartTime = (Get-Date).AddMinutes(-30)
} -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -match 'server\.exe|asm\.exe|create-user\.exe' } |
    Format-List TimeCreated, Id, LogName, Message
```

- [Zdarzenie 3077](https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/operations/event-id-explanations)
  oznacza blokadę przez App Control. Identyfikator
  [`0283ac0f-fff1-49ae-ada1-8a933130cad6`](https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/operations/inbox-appcontrol-policies)
  wskazuje politykę Inteligentnej kontroli aplikacji w Windows 11.
- [Zdarzenie 8004](https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/applocker/using-event-viewer-with-applocker)
  oznacza, że plik zablokował AppLocker.

Na własnym urządzeniu z Inteligentną kontrolą aplikacji użyj
wersji podpisanej zaufanym certyfikatem albo środowiska, w którym możesz
uruchamiać lokalne kompilacje.
[Microsoft opisuje dostępne ustawienia i brak wyjątku dla jednego programu](https://support.microsoft.com/pl-pl/windows/security/threat-malware-protection/smart-app-control-frequently-asked-questions).

## 3. Utwórz konta

Otwórz drugi terminal, przejdź do folderu `backend` i ustaw tam zmienne
`DB_*` z kroku 2. W PowerShellu na Windows zbuduj narzędzie i utwórz konta,
jeśli kompilacja zakończyła się poprawnie.

```powershell
go build -o .\create-user.exe ./cmd/create-user
if ($LASTEXITCODE -eq 0) {
    .\create-user.exe -email admin@example.test -role admin
    .\create-user.exe -email mieszkaniec@example.test -role mieszkaniec
}
```

Na macOS i Linuksie uruchom narzędzie poleceniami poniżej.

```bash
go run ./cmd/create-user -email admin@example.test -role admin
go run ./cmd/create-user -email mieszkaniec@example.test -role mieszkaniec
```

Każde polecenie poprosi o hasło, które nie będzie widoczne podczas wpisywania.
Wybierz hasło o długości 12–72 bajtów (polskie znaki mogą zajmować więcej niż bajt).
W bazie zostanie zapisany wyłącznie hash bcrypt. Powtórzenie polecenia dla tego
samego adresu zgłosi błąd, zamiast nadpisać konto.

## 4. Uruchom frontend Next.js

W kolejnym terminalu, z folderu głównego projektu:

```powershell
cd frontend
npm ci
npm run dev
```

W przypadku blokowania skryptu npm.ps1:

```powershell
npm.cmd ci
npm.cmd run dev
```

Otwórz **http://localhost:3000**. Formularz logowania znajduje się pod `/login`.
Backend Go i MySQL muszą nadal działać. Nie otwieraj pliku HTML bezpośrednio ani
adresu starej aplikacji w `htdocs`.

Domyślne ustawienia działają bez `.env.local`. Jeśli zmienisz adres backendu,
skopiuj `frontend/.env.example` do `frontend/.env.local` i ustaw `API_INTERNAL_URL`.
Po zmianie uruchom Next.js ponownie; dla wersji produkcyjnej wykonaj nowy build.

Używaj dokładnie hosta z `APP_ORIGIN`: `localhost` i `127.0.0.1` to różne originy.
Jeśli Next.js proponuje port 3001, zwolnij port 3000 albo odpowiednio zmień
`APP_ORIGIN` w backendzie i uruchom go ponownie.

## Testy i kompilacja

Backend (w `backend`):

```powershell
go test ./...
go vet ./...
go build ./cmd/server ./cmd/create-user
```

Testy Go używają atrapy SQL i nie wymagają działającej bazy. Sprawdzają m.in.
logowanie, rotację i usuwanie sesji, błędne hasła, origin/CSRF, role i awarie SQL.

Frontend (w `frontend`):

```powershell
npm run typecheck
npm run build
npm start
```

`npm start` uruchamia wcześniej zbudowaną wersję. Nie uruchamiaj go równocześnie
z `npm run dev` na tym samym porcie.

Test ręczny z prawdziwą bazą: zaloguj oba konta; sprawdź komunikat dla błędnego
hasła; odśwież stronę po zalogowaniu; zrestartuj backend i odśwież ponownie;
wyloguj się i sprawdź, że `/api/auth/me` zwraca `{"user":null}`. Otwórz też menu na
telefonie i nieistniejący adres. Szczegóły migracji: `docs/MIGRACJA.md`.

## Struktura

```text
backend/cmd/server/          serwer HTTP Go
backend/cmd/create-user/     tworzenie kont
backend/internal/app/        API, sesje, kontrola ról, testy
backend/internal/database/   połączenie z MySQL
frontend/app/               strony Next.js i CSS
frontend/components/        menu, formularz i stan logowania
frontend/lib/routes.ts      polskie tytuły, grupy i opisy
database/schema.sql         struktura MySQL
database/seed.sql           przykładowe wydarzenia i ogłoszenia
docs/                       kontrakty API, wyniki testów (WYNIKI.md), opis migracji
database/migrations/        migracje SQL 001–007, 010–014
backend/internal/requests/  wnioski mieszkańców
frontend/public/dokumenty/  wzory dokumentów
frontend/tests/             testy Playwright
```

## Konfiguracja i utrzymanie

W przeglądarce API działa pod `/api`; Next.js przekazuje żądania do Go. Nie trzeba
włączać CORS ani przechowywać tokena w localStorage. Cookie sesji ma `HttpOnly`,
`SameSite=Lax`, a dla HTTPS także `Secure`. Zmiany sesji wymagają JSON i dokładnie
zgodnego nagłówka Origin. Wylogowanie używa POST, więc samo wejście na adres
nie kończy sesji. Stary `/src/logout.php` kieruje do strony z przyciskiem.

Wygasłe sesje są odrzucane przy odczycie. Okresowo usuń je poleceniem SQL:

```sql
DELETE FROM mirmilowo.sessions WHERE expires_at <= UTC_TIMESTAMP();
```

Panel wydarzeń jest dostępny dla administratora pod `/admin/wydarzenia`.
Endpointy `/api/admin/events` są zabezpieczone przez `RequireRole` po stronie Go;
sam stan interfejsu nie stanowi kontroli uprawnień.
Przed publicznym wdrożeniem skonfiguruj HTTPS, własne konto bazy z ograniczonymi
uprawnieniami i ograniczanie prób logowania na reverse proxy. Nie udostępniaj
publicznie bazy danych. Hasła i lokalne pliki środowiska pozostaw poza Git.

## Praca z GitHub

Rozpakuj paczkę poza oryginalnym projektem i sprawdź nową wersję lokalnie.
Następnie na osobnej gałęzi oryginalnego repozytorium dodaj strukturę z tej paczki
(bez `node_modules`, `.next` i własnych sekretów), zastępując stary punkt wejścia
PHP oraz nieaktualne instrukcje. Zachowaj historię Git i plik LICENSE. Paczka
nie zawiera metadanych `.git`; niczego nie opublikowano automatycznie na GitHub.


## Weryfikacja modułu wydarzeń

Aby uruchomić testy integracyjne i przeglądarkowe, uruchom MySQL/MariaDB,
backend i produkcyjny frontend według instrukcji powyżej. Użyj osobnej bazy
z danymi testowymi: scenariusze administracyjne tworzą i usuwają wydarzenia.
W folderze `frontend`:

```bash
npx playwright install chromium
export E2E_ADMIN_EMAIL='twoj-admin@example.test'
export E2E_ADMIN_PASSWORD='haslo-konta-testowego'
export E2E_RESIDENT_EMAIL='twoj-mieszkaniec@example.test'
export E2E_RESIDENT_PASSWORD='haslo-konta-testowego'
npm run test:e2e
```

W PowerShell zamiast `export NAZWA='wartosc'` użyj `$env:NAZWA = 'wartosc'`.
Hasła dobierz samodzielnie przez narzędzie `create-user`; nie zapisuj ich w Git.
Brak zmiennych kont pomija scenariusze wymagające tych kont. Same testy HTTP
bez przeglądarki uruchom przez `npm run test:e2e -- tests/api.spec.ts`.
Domyślny adres to `http://localhost:3000`; inny ustaw w `E2E_BASE_URL` i dopasuj
`APP_ORIGIN` backendu. Opcjonalny `E2E_CHROMIUM_PATH` wskazuje własny plik Chromium.
