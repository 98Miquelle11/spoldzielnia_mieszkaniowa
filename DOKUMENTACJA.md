# Spółdzielnia Mieszkaniowa „Mirmiłowo” — dokumentacja projektu

**Nazwa projektu:** Spółdzielnia Mieszkaniowa „Mirmiłowo”  

**Repozytorium:** `spoldzielnia_mieszkaniowa`  

**Rodzaj:** Aplikacja internetowa dla współdzielni mieszkaniowej 

**Środowisko docelowe:** lokalne środowisko deweloperskie — backend Go, frontend Next.js oraz MySQL/MariaDB 

**Technologie:** Go 1.26+, Next.js, React, TypeScript, Node.js 20.9+, MySQL 8 / MariaDB

**Zespół:** 12 osób  

**Stan projektu:** etapy 1–6 i 8–11 wykonane; etapy 7 i 12 częściowo wykonane

---

## 1. Opis projektu

Spółdzielnia Mieszkaniowa „Mirmiłowo” to projekt aplikacji internetowej obsługującej **jedno fikcyjne osiedle mieszkaniowe**. Ma stanowić wspólne miejsce publikowania informacji o spółdzielni, ogłoszeń, dokumentów i terminów oraz umożliwiać mieszkańcom kontakt ze spółdzielnią i elektroniczną obsługę wybranych spraw.

Aplikacja jest podzielona na dwa główne elementy: backend napisany w języku Go, który udostępnia API i obsługuje m.in. uwierzytelnianie oraz sesje, oraz frontend oparty na Next.js, React i TypeScript. Dane są przechowywane w bazie MySQL/MariaDB. Żądania przeglądarki do API są obsługiwane pod ścieżką `/api` przez Next.js, który przekazuje je do backendu Go.

Docelowo aplikacja będzie przeznaczona dla trzech grup użytkowników: gości, zalogowanych mieszkańców i administratorów. Zakres dostępnych funkcji będzie zależeć od roli użytkownika.

Projekt ma charakter dydaktyczny i jest przeznaczony do lokalnego uruchamiania. Nie zakłada wykorzystywania rzeczywistych danych mieszkańców. Planowany podpis za pomocą Profilu Zaufanego będzie **wyłącznie symulacją**, a nie integracją z usługą państwową.

## 2. Aktualny stan realizacji

### 2.1. Postęp według etapów

| Etap | Zakres | Stan na podstawie aktualnego kodu |
| --- | --- | --- |
| 1 | Repozytorium, struktura projektu, szkielet strony, nawigacja i README | **Wykonany** - elementy są obecne w projekcie |
| 2 | Baza danych, konta użytkowników, logowanie, wylogowanie, role i uprawnienia | **wykonany** - dodano rejestrację mieszkańców z akceptacją przez administratora oraz statusy kont (`pending`, `active`, `rejected`). |
| 3 | Spółdzielnia: Struktura i Historia | **wykonany** - strony „Struktura” i „Historia” zawierają treść demonstracyjną. |
| 4 | Ogłoszenia: Imprezy kulturalne | **Wykonany w aktualnym zakresie** - działa publiczna lista wydarzeń, szczegóły, filtrowanie oraz panel administratora umożliwiający zarządzanie wydarzeniami. |
| 5 | Ogłoszenia: Przetargi | **Wykonany** - lista `/przetargi` z filtrami (status postępowania, termin), szczegóły, dokumenty przetargowe, panel `/admin/ogloszenia`. |
| 6 | Ogłoszenia: Wynajem | **Wykonany** - lista `/wynajem` z filtrami (rodzaj, powierzchnia, cena, dostępność), szczegóły, panel `/admin/ogloszenia`. |
| 7 | Kalendarz wydarzeń i terminów | **Częściowo wykonany** - widok `/kalendarz` łączy wydarzenia kulturalne i terminy przetargów; brak własnych wpisów administratora i kategorii „pilne”, „termin wniosków”, „termin ankiet”. |
| 8 | Inwestycje | **Wykonany** - lista `/inwestycje` z filtrem statusu i paskiem postępu, szczegóły `/inwestycje/{id}`, panel `/admin/inwestycje` z publikacją. |
| 9 | Strefa mieszkańca: Druki i wnioski, Statut i regulaminy | **wykonany** - 9 dokumentów demonstracyjnych do otwarcia i pobrania. |
| 10 | Czat mieszkańców | **Wykonany** - `/czat` dla zalogowanych mieszkańców i administratora (historia, odświeżanie co 5 s), moderacja w `/admin/czat`. |
| 11 | E-mieszkaniec | **Wykonany** - wnioski z załącznikami, szczegóły `/wnioski/{id}`, symulowany podpis, obsługa w panelu `/admin/wnioski`. |
| 12 | Kontakt, integracja oraz testy końcowe | **Częściowo wykonany**: dodano formularz kontaktowy zapisujący wiadomości w bazie oraz testy Playwright. |

### 2.2. Co jest już dostępne

W obecnej wersji projektu znajdują się:

- strona główna oraz sześć kafelków prowadzących do sekcji aplikacji;
- wszystkie pozycje nawigacji znane z wcześniejszej wersji projektu;
- podstrony informacyjne „Etap w przygotowaniu” dla modułów, których funkcjonalność nie została jeszcze wdrożona;
- logowanie, odczyt informacji o bieżącej sesji i wylogowanie, obsługiwane przez API backendu Go;
- konta użytkowników z rolami `mieszkaniec` i `admin`, tworzone za pomocą narzędzia konsolowego uruchamianego w PowerShell;
- możliwość ustawienia hasła podczas tworzenia konta; wpisywane hasło nie jest widoczne w konsoli, a w bazie danych przechowywany jest jego skrót wygenerowany za pomocą bcrypt;
- weryfikacja adresu e-mail i hasła podczas logowania; w przypadku nieprawidłowych danych wyświetlany jest komunikat „Nieprawidłowy e-mail lub hasło”;
- trwałe sesje przechowywane w MySQL, które pozostają aktywne po restarcie backendu i wygasają po 8 godzinach;
- panel wydarzeń administratora dostępny pod adresem `/admin/wydarzenia`, umożliwiający wyświetlanie listy wydarzeń, dodawanie, edytowanie, publikowanie, ukrywanie i usuwanie;
- testy backendu obejmujące m.in. logowanie, obsługę sesji, błędne hasła, role i błędy SQL.
- publiczna lista wydarzeń kulturalnych dostępna pod adresem `/imprezy`;
- widok szczegółów pojedynczego wydarzenia dostępny pod adresem `/imprezy/{id}`;
- filtrowanie wydarzeń na nadchodzące i archiwalne;
- wyświetlanie terminów wydarzeń z uwzględnieniem strefy czasowej `Europe/Warsaw`;
- stronicowanie listy wydarzeń, ograniczające liczbę wyświetlanych rekordów do 20 na stronę;
- obsługa pustych wyników wyszukiwania oraz błędów pobierania danych;
- możliwość dodawania, edytowania, publikowania, ukrywania i usuwania wydarzeń przez administratora;
- zabezpieczenie operacji administracyjnych poprzez weryfikację sesji i roli `admin` po stronie backendu Go.
- samodzielna rejestracja mieszkańca pod adresem `/rejestracja`; nowe konto czeka na akceptację administratora;
- panel administratora `/admin/uzytkownicy` do akceptowania i odrzucania kont mieszkańców;
- składanie wniosków w E-mieszkańcu (`/wnioski/nowy`) i lista własnych wniosków (`/wnioski`);
- do 3 załączników PDF, PNG lub JPEG po maks. 5 MiB; serwer sprawdza rzeczywisty typ pliku;
- statusy wniosków (wysłany, w trakcie, zakończony, odrzucony) z historią zmian;
- symulacja podpisu Profilem Zaufanym, bez skutków prawnych;
- formularz kontaktowy na stronie `/kontakt`, zapisujący wiadomości w bazie;
- strony „Struktura” i „Historia” z treścią demonstracyjną;
- dokumenty do pobrania w „Druki i wnioski” oraz „Statut i regulaminy”;
- publiczne API ogłoszeń (przetargi i wynajem) i strona szczegółów `/ogloszenia/{slug}`;
- testy przeglądarkowe Playwright w katalogu `frontend/tests/`;
- listy przetargów (`/przetargi`) i ofert wynajmu (`/wynajem`) z filtrami i stronicowaniem; dokumenty przetargowe do pobrania;
- panel ogłoszeń `/admin/ogloszenia`: tworzenie, edycja, publikowanie i ukrywanie przetargów i ofert wynajmu;
- kalendarz `/kalendarz` z wydarzeniami kulturalnymi i terminami przetargów (strefa `Europe/Warsaw`);
- lista inwestycji `/inwestycje` i szczegóły `/inwestycje/{id}` (opis, terminy, budżet, wykonawca, galeria, postęp);
- panel inwestycji `/admin/inwestycje`; nowa inwestycja jest ukryta do czasu publikacji;
- czat mieszkańców `/czat`: autor widoczny jako „Mieszkaniec #id” lub „Administrator”, bez adresu e-mail; limit 10 wiadomości na 30 s;
- moderacja czatu `/admin/czat`: ukrywanie i przywracanie wiadomości (historia zostaje w bazie);
- panel treści `/admin/tresci`: edycja struktury i historii spółdzielni oraz dodawanie dokumentów (PDF, DOC, DOCX, ODT, RTF, TXT, HTML, do 10 MiB) z publikacją;
- panel wniosków `/admin/wnioski` i szczegóły wniosku mieszkańca `/wnioski/{id}`;
- skrzynka wiadomości kontaktowych `/admin/wiadomosci` z oznaczaniem jako obsłużone.

**Ograniczenie zakresu:** pozostałe moduły opisane w dokumentacji nadal są planowane. Czat, wnioski, kalendarz i inne funkcjonalności wymagają dalszej implementacji.
**Aktualizacja:** do wykonania pozostają rozszerzenia kalendarza (własne wpisy administratora i dodatkowe kategorie terminów).

## 3. Funkcjonalności aplikacji — obecnie i docelowo

### 3.1. Strona główna i nawigacja

**Obecnie:** działa szkielet serwisu. Użytkownik może przechodzić pomiędzy zdefiniowanymi podstronami, a większość z nich wyświetla informację o planowanej funkcjonalności.

**Docelowo:** strona główna ma kierować do rzeczywistych treści i usług, w tym bieżących ogłoszeń, istotnych terminów, inwestycji i funkcji przeznaczonych dla mieszkańców.

### 3.2. Spółdzielnia

**Obecnie:** obie strony zawierają już treść demonstracyjną — opis organów spółdzielni (walne zgromadzenie, zarząd, rada nadzorcza, administracja) oraz historię osiedla.

**Docelowo:**

- **Struktura** — informacje o organizacji spółdzielni, zarządzie i podziale odpowiedzialności.
- **Historia** — informacje o powstaniu i rozwoju osiedla Mirmiłowo.

### 3.3. Ogłoszenia

**Obecnie:** działają listy `/przetargi` i `/wynajem` z filtrami, strony szczegółów `/ogloszenia/{slug}` oraz panel `/admin/ogloszenia`. Przetarg ma status postępowania i do 10 dokumentów do pobrania; oferta wynajmu ma rodzaj, powierzchnię, cenę i dostępność. Kalendarz `/kalendarz` pokazuje wydarzenia kulturalne i terminy przetargów.

**Docelowo:**

- **Imprezy kulturalne** — publikowanie wydarzeń i informacji o spotkaniach dla mieszkańców.
- **Przetargi** — prezentacja ogłoszeń o przetargach i związanych z nimi terminów.
- **Wynajem** — przegląd ofert wynajmu lokali lub pomieszczeń.
- **Kalendarz** — wspólny widok wydarzeń, ważnych terminów, spraw pilnych oraz terminów składania wniosków i ankiet. Kategorie powinny być oznaczane kolorami z czytelną legendą.

### 3.4. Inwestycje

**Obecnie:** publiczna lista `/inwestycje` z filtrem statusu i paskiem postępu oraz strona `/inwestycje/{id}` (opis, terminy, budżet, wykonawca, galeria). Administrator dodaje i edytuje inwestycje w `/admin/inwestycje`; nowa inwestycja jest ukryta, dopóki jej nie opublikuje. Statusy: planowana, w realizacji, wstrzymana, zakończona.

**Docelowo:** lista inwestycji realizowanych na osiedlu, ich opisy, szczegóły, statusy oraz postęp prac.

### 3.5. Strefa mieszkańca

**Obecnie:** „Druki i wnioski” oraz „Statut i regulaminy” udostępniają 9 dokumentów demonstracyjnych (katalog `frontend/public/dokumenty/`). Czat `/czat` działa dla zalogowanych mieszkańców i administratora. Wiadomości odświeżają się co 5 sekund, a e-mail autora nie jest pokazywany innym. Administrator moderuje czat w `/admin/czat`, ukrywając wiadomości (nie są usuwane z bazy). Dokumenty i treści stron „Struktura” i „Historia” są przechowywane w bazie i edytowane w panelu `/admin/tresci`.

**Docelowo:**

- **Druki i wnioski** — udostępnianie dokumentów i formularzy do pobrania.
- **Statut i regulaminy** — prezentacja zasad działania spółdzielni i dokumentów organizacyjnych.
- **Czat mieszkańców** — komunikacja między uprawnionymi, zalogowanymi mieszkańcami; przewidziana jest możliwość moderacji.

Dostęp do funkcji wymagających uwierzytelnienia powinien być sprawdzany po stronie serwera PHP, nie wyłącznie przez ukrywanie pozycji menu.
Sprostowanie: projekt nie używa PHP. Uprawnienia są sprawdzane po stronie backendu Go za pomocą `RequireRole`.

### 3.6. E-mieszkaniec

**Obecnie:** zalogowany mieszkaniec może już złożyć wniosek z załącznikami, wykonać symulację podpisu i śledzić status wniosku. Wniosek i załączniki widzi tylko ich właściciel oraz administrator. Administrator przegląda wnioski i zmienia ich status w panelu `/admin/wnioski`.

**Docelowo:**

- elektroniczne wypełnianie i przesyłanie wniosków;
- dołączanie załączników;
- podgląd statusu zgłoszenia;
- demonstracja procesu podpisywania dokumentów Profilem Zaufanym.

**Zastrzeżenie:** podpis elektroniczny będzie symulowany, bez rzeczywistego uwierzytelnienia państwowego i bez skutków prawnych.

### 3.7. Kontakt

**Obecnie:** na stronie `/kontakt` działa formularz kontaktowy. Wiadomości są zapisywane w tabeli `contact_messages`, a administrator przegląda je w panelu `/admin/wiadomosci` i oznacza jako obsłużone.

**Docelowo:** dane kontaktowe spółdzielni oraz formularz umożliwiający przesłanie wiadomości.

### 3.8. Konta i administracja

**Obecnie:** rejestracja jest już zaimplementowana. Formularz `/rejestracja` tworzy konto mieszkańca ze statusem `pending`. Administrator akceptuje lub odrzuca je w panelu `/admin/uzytkownicy`. Logować się mogą tylko konta o statusie `active`.

Dostępny jest również panel administracyjny wydarzeń pod adresem `/admin/wydarzenia`, który umożliwia dodawanie, edytowanie, publikowanie, ukrywanie i usuwanie wydarzeń.
Operacje administracyjne są zabezpieczone po stronie backendu Go. Dostęp do endpointów `/api/admin/events` wymaga zalogowania i posiadania roli `admin`. Kontrola uprawnień realizowana jest za pomocą mechanizmu `RequireRole`.

**Ograniczenia:** nie ma jeszcze pełnego panelu zarządzania kontami użytkowników ani wszystkich planowanych funkcji administracyjnych.

**Docelowo:** system kont z rolami i ograniczonym dostępem do funkcji, panel mieszkańca oraz panel administracyjny umożliwiający zarządzanie treściami, obsługę zgłoszeń i moderowanie czatu. Możliwość samodzielnej rejestracji została wymieniona w pierwotnym opisie projektu, ale jej sposób działania nie jest jeszcze określony i nie jest zaimplementowany.

## 4. Role użytkowników

| Rola | Stan obecny |
| --- | --- |
| **Gość** | Strony publiczne, wydarzenia, ogłoszenia, kalendarz, inwestycje, dokumenty, formularz kontaktowy, rejestracja |
| **Mieszkaniec** | Po akceptacji konta: własne wnioski z załącznikami oraz czat |
| **Administrator** | Panele: wydarzeń, ogłoszeń, inwestycji, treści, użytkowników, wniosków, wiadomości i moderacji czatu; udział w czacie |

Gość nie musi posiadać konta. Mieszkaniec i administrator docelowo mają być użytkownikami zapisanymi w tabeli `users`, z hasłami przechowywanymi jako hashe, a nie tekst jawny.

**Obecnie** Uprawnienia są egzekwowane po stronie backendu Go (`RequireRole`); dostęp do wniosków dodatkowo sprawdza właściciela rekordu.

## 5. Technologie i struktura projektu

Rozdział przedstawia stan kodu zawartego w aktualnym archiwum `spoldzielnia_mieszkaniowa-main (1).zip` (pliki z 15.12.2026). Wersje technologii, struktura katalogów, schemat bazy i dostępne operacje API zostały ustalone na podstawie plików źródłowych i konfiguracyjnych. Zachowano zakres techniczny wcześniejszego opracowania, odpowiadający zadaniu W3. W razie rozbieżności z README lub materiałami opisowymi pierwszeństwo ma aktualny kod. Opis jest wynikiem analizy statycznej; nie stanowi potwierdzenia pomyślnego uruchomienia ani wykonania testów tej wersji.

### 5.1. Technologie

| Technologia | Zastosowanie |
| --- | --- |
| Go `1.26.0` | Backend, serwer API, walidacja, logika biznesowa, sesje, uprawnienia, narzędzia konsolowe i testy. Wersja zadeklarowana w `backend/go.mod`. |
| `net/http`, `encoding/json`, `database/sql` | Biblioteka standardowa Go: routing według metody i ścieżki, obsługa HTTP/JSON, zapytania SQL i transakcje. |
| Next.js `16.4.6` | Framework frontendowy z App Router: trasy, layout, renderowanie stron oraz przekazywanie `/api/*` do Go przez rewrites. |
| React / React DOM `19.3.1` | Komponenty interfejsu, formularze, stan sesji i reaktywne aktualizacje widoków. |
| TypeScript `5.9.3` | Typowanie komponentów, danych API, parametrów i formularzy; weryfikacja typów przed kompilacją. |
| Bootstrap `5.3.8` | Siatka responsywna, nawigacja, przyciski, tabele, formularze i karty. |
| CSS | Własne style w `frontend/app/globals.css`, uzupełniające Bootstrap. Nie jest to osobny numerowany pakiet projektu. |
| Node.js / npm | Środowisko i menedżer pakietów frontendu; `engines.node` wskazuje minimum `20.9.0`. Dokładne wersje zainstalowanych Node.js i npm nie są zadeklarowane. |
| MySQL 8 / MariaDB | Relacyjny silnik bazy danych. Schemat SQL wykorzystuje InnoDB, `utf8mb4`, klucze, indeksy i ograniczenia integralności. README wskazuje MySQL 8 lub MariaDB, bez potwierdzonej wersji konkretnej instalacji. |
| `github.com/go-sql-driver/mysql` `v1.10.1` | Sterownik umożliwiający Go komunikację z MySQL/MariaDB przez `database/sql`. |
| `golang.org/x/crypto` `v0.58.0` | Wykorzystywana biblioteka bcrypt do haszowania i porównywania haseł. |
| `golang.org/x/term` `v0.47.0` | Ukryte wprowadzanie hasła w narzędziu konsolowym `create-user`. |
| `github.com/DATA-DOG/go-sqlmock` `v1.5.2` | Atrapa bazy SQL w testach zachowania zapytań, transakcji i obsługi błędów. |
| `filippo.io/edwards25519` `v1.2.0`, `golang.org/x/sys` `v0.49.0` | Zależności pośrednie Go zapisane w `go.mod`, nie odrębne moduły funkcjonalne aplikacji. |
| `@playwright/test` `1.64.1` | Testy HTTP i przeglądarkowe, m.in. tras, wydarzeń, kont, ogłoszeń, kontaktu, wniosków, inwestycji, czatu i zarządzania treścią. |
| `@types/node` `26.6.5`, `@types/react` i `@types/react-dom` `19.3.0` | Deklaracje typów Node.js, React i React DOM używane przy sprawdzaniu TypeScript. |
| XAMPP (opcjonalnie) | Może dostarczyć lokalny serwer MySQL/MariaDB i Apache dla phpMyAdmin. Nie uruchamia aplikacji Go ani Next.js. |
| phpMyAdmin (opcjonalnie) | Import schematu i migracji oraz lokalna administracja bazą; w projekcie nie ustalono wersji narzędzia. |

**Źródła wersji:** `backend/go.mod`, `backend/go.sum`, `frontend/package.json` i `frontend/package-lock.json` (`lockfileVersion: 3`). Wersje wymienionych bezpośrednich zależności frontendu są takie same w manifeście i pliku blokady. `go.sum` przechowuje sumy kontrolne modułów. Są to wersje zadeklarowane w projekcie, nie odczyt z faktycznie uruchomionego środowiska.

Projekt nie wymaga PHP, Apache, Composer ani Docker Compose. Kalendarz i czat korzystają z komponentów React oraz zwykłych żądań HTTP — bez osobnej biblioteki kalendarza i bez WebSocketów. Ścieżki kompatybilności `/index.php` i `/src/logout.php` obsługują pliki TSX w Next.js, nie kod PHP.

### 5.2. Aktualna struktura plików

Zestawienie przedstawia pełne drzewo plików dostarczonych w archiwum (w tym testy, konfigurację, dokumentację, pliki SQL i dokumenty demonstracyjne).

```text
spoldzielnia_mieszkaniowa-main/
├── .gitignore
├── DOKUMENTACJA.md
├── LICENSE
├── README.md
├── backend/
│   ├── .env.example
│   ├── go.mod
│   ├── go.sum
│   ├── cmd/
│   │   ├── main.go
│   │   ├── create-user/
│   │   │   └── main.go
│   │   └── server/
│   │       └── main.go
│   └── internal/
│       ├── accounts/
│       │   └── accounts.go
│       ├── announcements/
│       │   ├── announcement.go
│       │   ├── announcement_test.go
│       │   └── repository.go
│       ├── app/
│       │   ├── admin_announcements.go
│       │   ├── admin_events.go
│       │   ├── app.go
│       │   ├── app_test.go
│       │   ├── auth.go
│       │   ├── chat.go
│       │   ├── contact_messages.go
│       │   ├── content.go
│       │   ├── event_regression_test.go
│       │   ├── investments.go
│       │   ├── pagination.go
│       │   ├── pagination_test.go
│       │   ├── public_announcements.go
│       │   ├── public_announcements_test.go
│       │   ├── public_events.go
│       │   ├── public_events_test.go
│       │   ├── report_regression_test.go
│       │   ├── request_logging.go
│       │   ├── request_upload.go
│       │   ├── request_upload_test.go
│       │   ├── resident_accounts.go
│       │   ├── resident_accounts_test.go
│       │   └── resident_requests.go
│       ├── chat/
│       │   ├── chat.go
│       │   └── chat_test.go
│       ├── database/
│       │   └── database.go
│       ├── events/
│       │   ├── event.go
│       │   ├── input.go
│       │   ├── input_regression_test.go
│       │   ├── pagination.go
│       │   ├── pagination_test.go
│       │   ├── repository.go
│       │   ├── repository_public_test.go
│       │   └── repository_test.go
│       ├── investments/
│       │   ├── input.go
│       │   ├── input_test.go
│       │   ├── investment.go
│       │   ├── investment_test.go
│       │   └── repository.go
│       └── requests/
│           ├── repository.go
│           ├── repository_test.go
│           └── request.go
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   └── migrations/
│       ├── 001_cultural_events.sql
│       ├── 002_resident_account_status.sql
│       ├── 003_contact_messages.sql
│       ├── 004_announcements.sql
│       ├── 005_investments.sql
│       ├── 006_resident_requests.sql
│       ├── 007_request_attachments.sql
│       ├── 010_contact_handled_status.sql
│       ├── 011_announcement_details.sql
│       ├── 012_content_management.sql
│       ├── 013_investments_publication.sql
│       └── 014_chat.sql
├── docs/
│   ├── API.md
│   ├── INWESTYCJE_I_CZAT.md
│   ├── MIGRACJA.md
│   ├── PLAN_PRAC.md
│   ├── WERYFIKACJA.md
│   ├── WYNIKI.md
│   └── wyniki/
│       ├── smoke-api.sh
│       └── loadgen/
│           └── main.go
└── frontend/
    ├── .env.example
    ├── next-env.d.ts
    ├── next.config.ts
    ├── package-lock.json
    ├── package.json
    ├── playwright.config.ts
    ├── tsconfig.json
    ├── app/
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── loading.tsx
    │   ├── not-found.tsx
    │   ├── page.tsx
    │   ├── [slug]/
    │   │   └── page.tsx
    │   ├── admin/
    │   │   ├── czat/
    │   │   │   └── page.tsx
    │   │   ├── inwestycje/
    │   │   │   └── page.tsx
    │   │   ├── ogloszenia/
    │   │   │   └── page.tsx
    │   │   ├── tresci/
    │   │   │   └── page.tsx
    │   │   ├── uzytkownicy/
    │   │   │   └── page.tsx
    │   │   ├── wiadomosci/
    │   │   │   └── page.tsx
    │   │   ├── wnioski/
    │   │   │   ├── page.tsx
    │   │   │   └── [id]/
    │   │   │       └── page.tsx
    │   │   └── wydarzenia/
    │   │       └── page.tsx
    │   ├── czat/
    │   │   └── page.tsx
    │   ├── e-mieszkaniec/
    │   │   └── page.tsx
    │   ├── imprezy/
    │   │   ├── loading.tsx
    │   │   ├── page.tsx
    │   │   └── [id]/
    │   │       └── page.tsx
    │   ├── index.php/
    │   │   └── page.tsx
    │   ├── inwestycje/
    │   │   ├── page.tsx
    │   │   └── [id]/
    │   │       └── page.tsx
    │   ├── kalendarz/
    │   │   └── page.tsx
    │   ├── login/
    │   │   └── page.tsx
    │   ├── ogloszenia/
    │   │   ├── page.tsx
    │   │   ├── [slug]/
    │   │   │   └── page.tsx
    │   │   └── id/
    │   │       └── [id]/
    │   │           └── page.tsx
    │   ├── rejestracja/
    │   │   └── page.tsx
    │   ├── src/
    │   │   └── logout.php/
    │   │       └── page.tsx
    │   ├── wnioski/
    │   │   ├── page.tsx
    │   │   ├── [id]/
    │   │   │   └── page.tsx
    │   │   └── nowy/
    │   │       └── page.tsx
    │   └── wyloguj/
    │       └── page.tsx
    ├── components/
    │   ├── admin-announcements.tsx
    │   ├── admin-chat.tsx
    │   ├── admin-content.tsx
    │   ├── admin-events.tsx
    │   ├── admin-investments.tsx
    │   ├── admin-messages.tsx
    │   ├── admin-users.tsx
    │   ├── announcement-pagination.tsx
    │   ├── auth.tsx
    │   ├── contact-form.tsx
    │   ├── content-pages.tsx
    │   ├── header.tsx
    │   ├── login-form.tsx
    │   ├── logout-button.tsx
    │   ├── public-announcement-detail.tsx
    │   ├── public-announcements.tsx
    │   ├── public-calendar.tsx
    │   ├── public-events.tsx
    │   ├── public-investments.tsx
    │   ├── register-form.tsx
    │   ├── request-form.tsx
    │   ├── resident-chat.tsx
    │   └── resident-requests.tsx
    ├── lib/
    │   ├── announcements.ts
    │   ├── api.ts
    │   ├── calendar.ts
    │   ├── chat.ts
    │   ├── content.ts
    │   ├── events.ts
    │   ├── investments.ts
    │   ├── requests.ts
    │   └── routes.ts
    ├── public/
    │   └── dokumenty/
    │       ├── druk-zgloszenie-awarii.html
    │       ├── regulamin-lokali.html
    │       ├── regulamin-ogrodow.html
    │       ├── regulamin-porzadku-domowego.html
    │       ├── statut.html
    │       ├── wniosek-parking.html
    │       ├── wniosek-remont.html
    │       ├── wzor-wniosek-stolarka.html
    │       └── zmiana-danych.html
    └── tests/
        ├── announcements.spec.ts
        ├── api.spec.ts
        ├── chat.spec.ts
        ├── contact.spec.ts
        ├── content.spec.ts
        ├── events.spec.ts
        ├── investments.spec.ts
        ├── requests.spec.ts
        └── routes.spec.ts
```

Nie uwzględniono katalogów generowanych podczas instalacji lub uruchamiania, takich jak `node_modules` i `.next`, ponieważ nie występują w ZIP-ie. Nazwa katalogu głównego odpowiada nazwie w archiwum.

### 5.3. Najważniejsze pliki i sposób działania

Backend zawiera warstwę HTTP oraz pakiety dziedzinowe i repozytoria SQL. Frontend składa się z tras App Router, komponentów React, typów i funkcji pomocniczych. Poniżej opisano najważniejsze pliki i katalogi.

| Plik | Obecne zastosowanie |
| --- | --- |
| `backend/cmd/server/main.go` | Główny punkt startu Go: konfiguracja originu, połączenie z bazą, start serwera HTTP, limity czasu i kontrolowane zamykanie. |
| `backend/cmd/create-user/main.go` | Konsolowe tworzenie aktywnego konta mieszkańca lub administratora; walidacja adresu i hasła, bcrypt, brak nadpisywania kont. |
| `backend/cmd/main.go` | Narzędzie przygotowujące pięć kont demonstracyjnych o różnych rolach/statusach w wybranej bazie QA; wymaga jawnego `DB_NAME` i `DEMO_PASSWORD`. |
| `backend/go.mod`, `backend/go.sum` | Deklaracja wersji Go i zależności oraz ich sum kontrolnych. |
| `backend/internal/accounts/accounts.go` | Stałe ról i statusów, reguły długości hasła, koszt bcrypt i walidacja e-maila. |
| `backend/internal/app/app.go` | Router API, składanie middleware, ścisły odczyt JSON, jednolita obsługa błędów, kontrola Origin i Content-Type, health check. |
| `backend/internal/app/auth.go` | Logowanie, tworzenie i odczyt sesji, ciasteczka, wylogowanie i kontrola uprawnień `RequireRole`. |
| `backend/internal/app/resident_accounts.go` | Rejestracja mieszkańca, lista kont mieszkańców i decyzja administratora o oczekującym koncie. |
| `backend/internal/app/admin_events.go`, `public_events.go` | Administracyjne operacje na wydarzeniach oraz publiczne listy i szczegóły opublikowanych wydarzeń. |
| `backend/internal/events/` | Model, walidacja danych, paginacja i repozytorium wydarzeń, wraz z testami. |
| `backend/internal/app/admin_announcements.go`, `public_announcements.go` | Administracyjne tworzenie, edycja i publikacja ogłoszeń; publiczne listy, filtry, szczegóły, dokumenty i terminy przetargów. |
| `backend/internal/announcements/` | Modele ogłoszeń, reguły przetargów i wynajmu oraz operacje SQL. |
| `backend/internal/app/contact_messages.go` | Przyjęcie formularza kontaktowego, lista i szczegóły wiadomości oraz oznaczanie ich jako obsłużone. |
| `backend/internal/app/resident_requests.go`, `request_upload.go` | Obsługa składania i odczytu wniosków, statusów, załączników multipart, sprawdzania nazw, typów i limitów plików. |
| `backend/internal/requests/` | Model wniosku, dozwolone przejścia statusów, repozytorium, historia i załączniki; transakcje i ograniczenie dostępu do właściciela. |
| `backend/internal/app/investments.go`, `backend/internal/investments/` | Publiczna lista i szczegóły opublikowanych inwestycji, panel administratora, walidacja budżetu, dat, statusu i postępu, repozytorium i publikacja. |
| `backend/internal/app/chat.go`, `backend/internal/chat/chat.go` | Historia wspólnego czatu, wysyłanie wiadomości, limit antyspamowy, ukrywanie i przywracanie wiadomości przez moderatora. |
| `backend/internal/app/content.go` | Publiczny odczyt struktury, historii i dokumentów spółdzielni oraz ich administracyjna edycja, przesyłanie, publikacja, pobieranie i usuwanie dokumentów. |
| `backend/internal/app/pagination.go`, `request_logging.go` | Walidacja parametrów paginacji, identyfikator żądania, logowanie metody, ścieżki, statusu i czasu wykonania. |
| `backend/internal/database/database.go` | Konfiguracja DSN, połączenia TCP, czasu UTC, kodowania, timeoutów i puli połączeń MySQL/MariaDB. |
| `frontend/app/page.tsx`, `layout.tsx`, `globals.css` | Strona główna, wspólny layout z Bootstrapem i własne style. |
| `frontend/app/[slug]/page.tsx` | Dynamiczne trasy struktury, historii, kontaktu, katalogów druków i regulaminów oraz list przetargów i wynajmu; pozostałe rozpoznane trasy obsługuje widok zastępczy. |
| `frontend/app/login/`, `rejestracja/`, `wyloguj/` | Trasy logowania, rejestracji i wylogowania. |
| `frontend/app/imprezy/`, `ogloszenia/` | Publiczne trasy list i szczegółów wydarzeń i ogłoszeń. |
| `frontend/app/e-mieszkaniec/page.tsx`, `frontend/app/wnioski/` | Wejście do E-mieszkańca, lista, formularz składania i szczegóły własnych wniosków. |
| `frontend/app/kalendarz/page.tsx`, `frontend/components/public-calendar.tsx`, `frontend/lib/calendar.ts` | Miesięczny kalendarz wydarzeń kulturalnych i terminów przetargów; łączenie danych z dwóch grup API oraz filtrowanie kategorii. |
| `frontend/app/inwestycje/`, `frontend/components/public-investments.tsx` | Publiczna lista z filtrem statusu oraz szczegóły inwestycji, postęp, budżet, terminy i galeria. |
| `frontend/app/czat/page.tsx`, `frontend/components/resident-chat.tsx` | Wspólny czat zalogowanych użytkowników, pobieranie historii i okresowe odświeżanie. |
| `frontend/app/admin/` | Widoki administratora: wydarzenia, ogłoszenia, konta mieszkańców, wiadomości kontaktowe, wnioski, inwestycje, moderacja czatu i zarządzanie treścią. |
| `frontend/components/header.tsx`, `auth.tsx` | Menu, dane zalogowanego użytkownika i stan uwierzytelnienia w React. |
| `frontend/components/login-form.tsx`, `register-form.tsx`, `logout-button.tsx` | Formularze kont i operacje sesji przez API. |
| `frontend/components/admin-*.tsx` | Formularze i listy administracyjne do obsługi wydarzeń, ogłoszeń, kont, kontaktu, inwestycji, czatu i treści spółdzielni. |
| `frontend/components/public-*.tsx`, `announcement-pagination.tsx` | Publiczna prezentacja wydarzeń, ogłoszeń, inwestycji i kalendarza; filtry i stronicowanie. |
| `frontend/components/request-form.tsx`, `resident-requests.tsx` | Formularz multipart wniosku, symulacja podpisu, listy i szczegóły, historia, załączniki oraz obsługa wniosków administratora. |
| `frontend/components/contact-form.tsx` | Formularz kontaktowy wysyłany do API. |
| `frontend/components/content-pages.tsx`, `frontend/components/admin-content.tsx` | Publiczne widoki treści spółdzielni i administracyjny panel ich edycji oraz zarządzania dokumentami. |
| `frontend/lib/routes.ts`, `frontend/lib/*.ts` | Definicje nawigacji, typy i funkcje komunikacji z poszczególnymi modułami; `api.ts` jest wspólnym klientem JSON dla inwestycji i czatu, z limitem czasu 15 s i obsługą błędów. |
| `frontend/public/dokumenty/` | Dziewięć przykładowych statycznych dokumentów HTML pozostających w paczce. Aktualny katalog druków i regulaminów pobiera dokumenty z bazy przez API `/api/content/documents`. |
| `frontend/next.config.ts`, `frontend/.env.example`, `backend/.env.example` | Przekazywanie API, limit proxy oraz przykłady konfiguracji procesów. |
| `frontend/package.json`, `package-lock.json`, `tsconfig.json` | Zależności, skrypty uruchomieniowe, plik blokady wersji i konfiguracja TypeScript. |
| `frontend/playwright.config.ts`, `frontend/tests/`, `backend/**/*_test.go` | Konfiguracja Playwright, testy HTTP/przeglądarkowe i testy Go. |
| `database/schema.sql`, `database/seed.sql` | Aktualna definicja 14 tabel i przykładowe dane wydarzeń, ogłoszeń, struktury, historii oraz dokumentów spółdzielni. |
| `database/migrations/` | Dwanaście plików SQL służących do etapowej rozbudowy starszych baz. |
| [README.md](README.md) | Instrukcja konfiguracji, uruchomienia i weryfikacji projektu. |
| [DOKUMENTACJA.md](DOKUMENTACJA.md) | Dokumentacja projektu, funkcjonalności, ról, technologii i instalacji. |
| [docs/API.md](docs/API.md) | Opis interfejsu HTTP; przy ocenie dostępności operacji rozstrzygający jest router w `app.go`. |
| [docs/MIGRACJA.md](docs/MIGRACJA.md) | Informacje dotyczące migracji wcześniejszej aplikacji. |
| [docs/PLAN_PRAC.md](docs/PLAN_PRAC.md) | Plan rozwoju projektu i kolejnych etapów. |
| [docs/WERYFIKACJA.md](docs/WERYFIKACJA.md) | Dotychczasowy opis weryfikacji i ograniczeń środowiska testowego. |
| [docs/INWESTYCJE_I_CZAT.md](docs/INWESTYCJE_I_CZAT.md) | Kontrakty API inwestycji i czatu, reguły walidacji, publikacji, moderacji i znane ograniczenia. |
| [docs/WYNIKI.md](docs/WYNIKI.md), `docs/wyniki/` | Raport wcześniejszych testów dynamicznych oraz skrypty testów HTTP i obciążeniowych. Raport dotyczy commitu z 13.12.2026 i nie potwierdza wyników aktualnej paczki. |

### 5.4. Architektura i komunikacja aplikacji

Aplikacja działa w architekturze klient–serwer z trzema współpracującymi warstwami: interfejsem Next.js, API Go i relacyjną bazą MySQL/MariaDB.

```text
Przeglądarka
    │ HTTP, /api/*, Cookie
    ▼
Next.js — http://localhost:3000
    │ rewrites /api/:path*
    ▼
Go — http://127.0.0.1:8080
    │ database/sql, sterownik mysql — TCP
    ▼
MySQL/MariaDB — 127.0.0.1:3306, mirmilowo
```

1. Użytkownik otwiera widok Next.js. Komponent React wysyła żądanie HTTP pod względny adres `/api/...`; przeglądarka używa jednego originu i automatycznie przesyła ciasteczko sesyjne.
2. Reguła `rewrites()` w `frontend/next.config.ts` przekazuje `/api/:path*` do adresu wskazanego przez `API_INTERNAL_URL`, domyślnie `http://127.0.0.1:8080/api/:path*`. Proxy przekazuje także ciasteczka i odpowiedzi. Nie wymaga to od przeglądarki komunikacji cross-origin ani przechowywania tokena w `localStorage`.
3. Router Go (`http.ServeMux`) dobiera handler na podstawie metody i ścieżki. Backend weryfikuje sesję, rolę, dane wejściowe i reguły biznesowe zależnie od operacji.
4. Handler korzysta z pakietów dziedzinowych i repozytoriów. `database/sql` oraz sterownik MySQL wykonują zapytania i transakcje. Baza nie jest udostępniana bezpośrednio przeglądarce.
5. Odpowiedź wraca przez Next.js do klienta. API zwraca zazwyczaj JSON w UTF-8 z `Cache-Control: no-store`; załączniki wniosków i dokumenty spółdzielni są zwracane binarnie, a endpoint dokumentu opublikowanego przetargu przekierowuje HTTP 302 do zapisanego adresu.

**Najważniejsze grupy API (wybrane operacje, bez powielania pełnej dokumentacji endpointów):**

- `GET /api/health` sprawdza połączenie Go z bazą; `GET /api/auth/me` zwraca użytkownika lub `{"user":null}`. `POST /api/auth/register`, `/api/auth/login` i `/api/auth/logout` realizują operacje na kontach i sesjach.
- `GET /api/events`, `/api/events/{id}` oraz `GET /api/announcements`, `/api/announcements/{slug}` i `/api/announcements/id/{id}` udostępniają opublikowane treści. `GET /api/calendar/announcement-deadlines` zwraca terminy przetargów w zakresie `from`–`to` (maks. 366 dni, data `to` wyłączna, granice w `Europe/Warsaw`); frontend kalendarza łączy je z opublikowanymi wydarzeniami z `/api/events?period=upcoming` i `period=past`, pobierając wszystkie strony danych, usuwając duplikaty oraz filtrując według miesiąca i kategorii. Nie ma osobnej tabeli kalendarza ani niezależnego edytora terminów.
- `POST /api/contact` zapisuje wiadomość publicznego formularza. `/api/admin/messages` służy administratorowi do obsługi wiadomości.
- `/api/admin/events` umożliwia zarządzanie wydarzeniami (GET, POST, PUT, DELETE); `/api/admin/announcements` obejmuje odczyt, tworzenie, edycję i PATCH publikacji. `/api/admin/users` umożliwia odczyt kont mieszkańców i PATCH decyzji o statusie.
- `/api/resident/requests` obsługuje tworzenie i odczyt własnych wniosków, `/api/admin/requests` odczyt wszystkich i PATCH statusu; `GET /api/requests/{id}/attachments/{attachment_id}` pobiera prywatny załącznik.
- `GET /api/investments` oraz `GET /api/investments/{id}` udostępniają tylko opublikowane inwestycje; `/api/admin/investments` służy administratorowi do odczytu, tworzenia i edycji, a `PATCH /api/admin/investments/{id}/publication` zmienia widoczność. Nowa inwestycja jest domyślnie ukryta. Nie zarejestrowano operacji DELETE inwestycji.
- `GET /api/chat/messages` pobiera historię i nowe wiadomości, `POST /api/chat/messages` dodaje wiadomość. Dostęp mają obie zalogowane role. `GET /api/admin/chat/messages` pokazuje także ukryte wpisy, a `PATCH /api/admin/chat/messages/{id}/visibility` umożliwia ich ukrycie i przywrócenie.
- `GET /api/content/structure`, `GET /api/content/history` oraz `GET /api/content/documents` udostępniają treść spółdzielni i opublikowane dokumenty. `GET /api/content/documents/{id}/download` udostępnia plik opublikowanego dokumentu. Administrator korzysta z `/api/admin/content/structure` i `/api/admin/content/history` (GET, PUT) oraz `/api/admin/content/documents` (GET, POST, PUT, PATCH publikacji, DELETE i pobieranie, również dokumentów ukrytych).

Zwykłe mutacje korzystają z `application/json` i sprawdzania nagłówka `Origin`. Przesyłanie plików korzysta zamiast tego z `multipart/form-data`: wniosek zawiera JSON w polu `request` oraz maksymalnie trzy części `attachments`; dokument spółdzielni zawiera JSON w polu `data` i pojedynczy plik w polu `file` (przy edycji plik jest opcjonalny). Oba rodzaje operacji sprawdzają origin i rolę.

Backend zwraca m.in. 400 przy błędnych danych, 401 bez sesji, 403 bez uprawnień lub przy niezgodnym Origin, 404 dla niedostępnego rekordu, 409 przy konflikcie, 413 przy przekroczeniu limitu rozmiaru żądania (m.in. kontakt lub wniosek), 415 przy niepoprawnym Content-Type w operacjach z wymuszonym typem treści, 429 przy przekroczeniu limitu wiadomości czatu i 503 przy błędzie bazy. Błędne przesłanie dokumentu spółdzielni może zwrócić 400.

Błędy JSON mają pole `error` oraz opcjonalne `code` i `fields`. Standardowe listy objęte paginacją przyjmują `page` i `limit` (domyślnie 20, maksymalnie 50 rekordów). Czat dla mieszkańców korzysta z paginacji według identyfikatora wiadomości (`before_id`, `after_id`, `min_id`), domyślnie 50 i maksymalnie 100 wiadomości na żądanie.

**Przykład przepływu E-mieszkaniec:** aktywny mieszkaniec loguje się, wysyła formularz z ewentualnymi załącznikami; Go sprawdza rolę, dane i pliki, zapisuje w transakcji wniosek, początkowy status i załączniki. Administrator odczytuje wniosek i zmienia status; nowy wpis historii jest zapisywany w tej samej transakcji co zmiana statusu. Przy kolejnym odczycie mieszkaniec widzi zmieniony status.

**Konfiguracja komunikacji**

| Zmienna | Znaczenie / domyślna wartość |
| --- | --- |
| `DB_ADDR` | Adres TCP bazy: `127.0.0.1:3306`. |
| `DB_NAME` | Nazwa bazy: `mirmilowo`. |
| `DB_USER` | Konto SQL: domyślnie `root` w środowisku lokalnym. |
| `DB_PASSWORD` | Hasło bazy ze środowiska procesu; brak wartości oznacza puste hasło. |
| `HTTP_ADDR` | Nasłuch Go: `127.0.0.1:8080`. |
| `APP_ORIGIN` | Dokładny origin frontendu: `http://localhost:3000`, bez końcowego ukośnika. |
| `COOKIE_SECURE` | Wartość `true` wymusza Secure; HTTPS w `APP_ORIGIN` również je włącza. |
| `API_INTERNAL_URL` | Adres Go dla Next.js, domyślnie `http://127.0.0.1:8080`. |

Go odczytuje zmienne procesu, nie ładuje automatycznie `.env`. Frontend może korzystać z `.env.local`. Pliki `.env.example` są wzorami ustawień.

Pula SQL dopuszcza 10 połączeń otwartych i 10 bezczynnych, z czasem życia połączenia 3 minuty; timeouty sterownika wynoszą 5 sekund dla połączenia, odczytu i zapisu. Sesja SQL działa w UTC (daty prezentowane użytkownikowi w odpowiednich widokach w strefie `Europe/Warsaw`).

Serwer HTTP ma limity: nagłówek 5 s, odczyt 10 s, zapis 15 s, bezczynność 60 s i maksymalnie 1 MiB nagłówków. Proxy Next.js ma skonfigurowany limit ciała `16mb` dla przesyłania plików.

README wskazuje wymóg ustawienia `max_allowed_packet` bazy na co najmniej 16 MiB (16 777 216 bajtów). Repozytorium wniosków sprawdza aktualny limit sesji SQL przed zapisem załączników; zbyt mały limit powoduje odpowiedź 503 z kodem `storage_packet_limit`.

### 5.5. Struktura bazy danych

Plik `database/schema.sql` definiuje **14 tabel** w wybranej bazie (domyślnie `mirmilowo`). Sam skrypt nie tworzy bazy; należy ją wcześniej utworzyć i wybrać. Wszystkie używają InnoDB oraz domyślnego zestawu znaków `utf8mb4` i porównywania `utf8mb4_unicode_ci`.

Poniższe zestawienie opisuje najważniejsze kolumny, typy i klucze. PK oznacza klucz główny, FK – obcy, UNIQUE – ograniczenie unikalności. Wszystkie pola `id` będące kluczami głównymi są typu `BIGINT UNSIGNED AUTO_INCREMENT`; wyjątek stanowi tabela `sessions`, której PK jest skrótem tokena. Wymienione identyfikatory FK mają typ `BIGINT UNSIGNED`.

| Tabela | Przeznaczenie |
| --- | --- |
| `users` | Konta mieszkańców i administratorów. PK `id`; `email VARCHAR(254)` (UNIQUE), `password_hash VARCHAR(255)`, `role ENUM('mieszkaniec','admin')`, `status ENUM('pending','active','rejected')`, `created_at TIMESTAMP`. Indeks `(role,status,id)`. Domyślny status to `pending`. |
| `sessions` | Sesje użytkowników. PK `token_hash CHAR(64)` (ASCII, `ascii_bin`), FK `user_id` → `users.id`, `expires_at DATETIME(6)`. Indeksy `expires_at` i `user_id`. |
| `cultural_events` | Wydarzenia kulturalne. PK `id`; `title VARCHAR(200)`, `description TEXT`, `starts_at` i `ends_at DATETIME`, `location VARCHAR(255)`, `is_published BOOLEAN`, `created_at` i `updated_at TIMESTAMP`. Indeksy publikacji z początkiem i końcem; koniec nie może poprzedzać początku. |
| `announcements` | Przetargi i wynajem. PK `id`; `type ENUM('TENDER','RENTAL')`, `title VARCHAR(200)`, `slug VARCHAR(220)` (UNIQUE), `content TEXT`, `status ENUM('DRAFT','PUBLISHED','ARCHIVED')`, `published_at` i `deadline_at DATETIME` (NULL), `procedure_status ENUM('ANNOUNCED','IN_PROGRESS','EVALUATION','CLOSED','CANCELLED')`, `rental_type ENUM('PREMISES','PARKING_SPACE','ROOM')`, `area DECIMAL(10,2)`, `price DECIMAL(12,2)`, `availability ENUM('AVAILABLE','RESERVED','RENTED')`, `premises_description` i `contact_info TEXT`, `created_at` i `updated_at TIMESTAMP`. Indeksy wspierają publikację i filtrowanie. |
| `announcement_documents` | Metadane dokumentów ogłoszeń. PK `id`, FK `announcement_id` → `announcements.id`; `name VARCHAR(255)`, `url VARCHAR(2048)`, `file_type VARCHAR(80)`. Indeks `(announcement_id,id)`. Przechowywane są odnośniki, nie binarna treść dokumentów. |
| `investments` | Dane dotyczące inwestycji. PK `id`; `title VARCHAR(200)`, `description TEXT`, `budget DECIMAL(14,2)`, `start_date` i `end_date DATE`, `contractor VARCHAR(255)`, `gallery_urls JSON`, `status ENUM('PLANNING','IN_PROGRESS','COMPLETED','ON_HOLD')`, `progress INT`, `is_published BOOLEAN` (domyślnie FALSE), `created_at` i `updated_at TIMESTAMP`. Indeksy statusu i publikacji ze statusem; postęp 0–100, budżet nieujemny, poprawna kolejność dat. |
| `contact_messages` | Wiadomości kontaktowe. PK `id`; `name VARCHAR(120)`, `email VARCHAR(254)`, `subject VARCHAR(200)`, `message TEXT`, `created_at TIMESTAMP`, `handled_at DATETIME(6)` (NULL, jeśli nieobsłużona). Indeks `(created_at,id)`. |
| `resident_requests` | Wnioski mieszkańców. PK `id`, FK `user_id` → `users.id`; `type VARCHAR(50)`, `subject VARCHAR(200)`, `description TEXT`, `signature_simulated_at DATETIME(6)` (NULL bez symulacji), `status ENUM('submitted','in_progress','closed','rejected')`, `created_at` i `updated_at DATETIME(6)`. Indeks `(user_id,id)`. |
| `request_status_history` | Historia statusów wniosku. PK `id`, FK `request_id` → `resident_requests.id`, FK `changed_by` → `users.id`, `status ENUM('submitted','in_progress','closed','rejected')`, `created_at DATETIME(6)`. Indeks `(request_id,id)`. |
| `request_attachments` | Prywatne załączniki wniosków. PK `id`, FK `request_id` → `resident_requests.id`; `filename VARCHAR(255)`, `content_type ENUM('application/pdf','image/png','image/jpeg')`, `size_bytes INT UNSIGNED`, `payload MEDIUMBLOB`. Indeks `(request_id,id)`; CHECK wymaga od 1 do 5 242 880 bajtów i zgodności rozmiaru z zawartością. |
| `cooperative_structure` | Struktura organizacyjna spółdzielni. PK `id`; `organ VARCHAR(160)`, `position VARCHAR(160)`, `competencies TEXT`, `sort_order INT`. Indeks `(sort_order,id)`. |
| `cooperative_history` | Historia spółdzielni. PK `id`; `entry_year VARCHAR(32)`, `title VARCHAR(160)`, `description TEXT`, `sort_order INT`. Indeks `(sort_order,id)`. Rok jest tekstem (dopuszcza np. „Dziś”). |
| `content_documents` | Druki, wnioski, statut i regulaminy do pobrania. PK `id`; `section ENUM('DRUKI','REGULAMINY')`, `category VARCHAR(80)`, `title VARCHAR(200)`, `purpose TEXT`, `file_name VARCHAR(255)`, `file_type VARCHAR(120)`, `file_size INT UNSIGNED`, `file_blob MEDIUMBLOB`, `is_published BOOLEAN`, `created_at` i `updated_at TIMESTAMP`. Indeksy `(section,is_published,category)` i `title`; CHECK publikacji oraz rozmiaru 1–10 485 760 bajtów zgodnego z zawartością. |
| `chat_messages` | Historia czatu i moderacja. PK `id`; `author_id BIGINT UNSIGNED`, `body VARCHAR(1000)`, `created_at DATETIME(3)`, `hidden_at DATETIME(3)` (NULL dla widocznej wiadomości), `hidden_by BIGINT UNSIGNED` (NULL bez ukrycia). Indeksy `(author_id,created_at)` i `(hidden_at,id)`. Powiązania z użytkownikami są logiczne, bez zadeklarowanych FK. |

**Relacje pomiędzy tabelami**

| Relacja | Znaczenie |
| --- | --- |
| `users` 1:N `sessions` | Użytkownik może posiadać wiele sesji; usunięcie użytkownika usuwa jego sesje (ON DELETE CASCADE). |
| `users` 1:N `resident_requests` | Każdy wniosek ma jednego właściciela; brak kaskadowego usuwania. |
| `users` 1:N `request_status_history` | Każda zmiana wskazuje autora; brak kaskadowego usuwania. |
| `resident_requests` 1:N `request_status_history` | Wniosek posiada historię; ON DELETE CASCADE. |
| `resident_requests` 1:N `request_attachments` | Wniosek może posiadać załączniki; ON DELETE CASCADE. |
| `announcements` 1:N `announcement_documents` | Ogłoszenie może posiadać dokumenty; ON DELETE CASCADE. |

Tabele `cultural_events`, `investments`, `contact_messages`, `cooperative_structure`, `cooperative_history`, `content_documents` i `chat_messages` nie mają zadeklarowanych kluczy obcych.

Czat odwołuje się logicznie do `users.id` przez `author_id` i `hidden_by`; odczyt wiadomości łączy tabelę czatu z użytkownikami, ale SQL nie wymusza integralności tych dwóch powiązań.

Ograniczenia SQL i walidacja Go uzupełniają się: np. przetarg musi mieć termin, a wynajem – opis i dane kontaktowe bez terminu przetargu. Wnioski i ich historia są powiązane transakcyjnie; liczba załączników (maksymalnie 3) wynika z walidacji backendu, nie z ograniczenia liczby rekordów w SQL.

Nie ma osobnej tabeli ról ani niezależnego kalendarza (widok powstaje z wydarzeń i terminów przetargów); brak tabeli limitów prób logowania. Czat i inwestycje mają własne tabele i zarejestrowane API. Struktura i historia są zapisywane jako uporządkowane listy rekordów: aktualizacja zastępuje całą listę w jednej transakcji.

### 5.6. Migracje bazy danych

Migracje znajdują się w `database/migrations/`. Są to skrypty SQL rozwijające starszą strukturę, a nie automatyczny system wersjonowania uruchamiany przez backend. Kolejność wykonywania w starszej bazie wynika z numeracji plików (brak plików 008 i 009).

| Plik migracji | Przeznaczenie |
| --- | --- |
| `001_cultural_events.sql` | Utworzenie tabeli wydarzeń kulturalnych, indeksów i ograniczeń dat i publikacji. |
| `002_resident_account_status.sql` | Dodanie statusu kont i indeksu, jeśli kolumna nie istnieje. Istniejące konta przy pierwszym dodaniu uzyskują `active`, a następnie ustawiany jest domyślny status nowych kont `pending`. |
| `003_contact_messages.sql` | Utworzenie tabeli wiadomości kontaktowych. |
| `004_announcements.sql` | Utworzenie wspólnej tabeli przetargów i wynajmu z podstawowymi polami i ograniczeniami. |
| `005_investments.sql` | Utworzenie tabeli inwestycji z polami budżetu, terminów, statusu i postępu. |
| `006_resident_requests.sql` | Utworzenie tabel wniosków i historii zmian statusów z kluczami obcymi. |
| `007_request_attachments.sql` | Utworzenie tabeli prywatnych załączników z typami plików, rozmiarem i zawartością binarną. |
| `010_contact_handled_status.sql` | Warunkowe dodanie kolumny `handled_at` do wiadomości kontaktowych. |
| `011_announcement_details.sql` | Po 004 dodaje status postępowania, rodzaj najmu, powierzchnię, cenę, dostępność i indeksy; uzupełnia istniejące oferty wartościami `PREMISES` i `AVAILABLE`, tworzy `announcement_documents`. |
| `012_content_management.sql` | Tworzy `cooperative_structure`, `cooperative_history` i `content_documents`; wypełnia je przykładowymi danymi, gdy odpowiednie tabele są puste. |
| `013_investments_publication.sql` | Dodaje `is_published` i indeks `(is_published,status)` do inwestycji. Istniejące rekordy domyślnie stają się ukryte do czasu publikacji przez administratora. |
| `014_chat.sql` | Tworzy `chat_messages` z historią wiadomości, znacznikami moderacji i indeksami. Nie definiuje kluczy obcych do `users`. |

W przypadku **nowej bazy** należy zaimportować `database/schema.sql`, który zawiera już aktualną strukturę. Opcjonalnie można wczytać `database/seed.sql` – przykładowe wydarzenia, ogłoszenia, strukturę, historię i dokumenty, bez kont użytkowników.

W przypadku **starszej bazy** należy przygotować kopię zapasową, sprawdzić istniejące tabele i kolumny oraz wykonać brakujące migracje w kolejności:

```text
001 → 002 → 003 → 004 → 005 → 006 → 007 → 010 → 011 → 012 → 013 → 014
```

Skrypty zakładają istnienie bazowych tabel, m.in. `users`. Nie zastępują pełnej instalacji od zera.

Nie należy uruchamiać wszystkich migracji po świeżym imporcie aktualnego schematu. W szczególności 011 i 013 wykonują bezwarunkowe `ALTER TABLE ... ADD COLUMN` i dodają indeksy – ponowne wykonanie może zakończyć się błędem duplikatu.

Aktualny `schema.sql` zawiera już także strukturę wprowadzoną przez 012–014. Samo `CREATE TABLE IF NOT EXISTS` nie aktualizuje istniejących tabel. Po zmianach należy sprawdzić zgodność struktury z `schema.sql` i uruchomić testy integracyjne.

Zob. również [README.md](README.md) i [docs/MIGRACJA.md](docs/MIGRACJA.md).

### 5.7. Uwierzytelnianie, sesje i bezpieczeństwo

**Tworzenie kont i role**

- Narzędzie `create-user` umożliwia utworzenie aktywnego konta mieszkańca lub administratora. W aktualnej instrukcji Windows należy najpierw wykonać `go build -o .\create-user.exe ./cmd/create-user` w katalogu backendu, a następnie uruchomić program z argumentami `-email` i `-role`. Na macOS/Linux pozostaje `go run ./cmd/create-user`. Adres e-mail jest unikalny; hasło (12–72 bajty) jest wprowadzane bez wyświetlania na terminalu.
- Publiczne `POST /api/auth/register` przyjmuje e-mail i hasło; nie przyjmuje nazwy mieszkańca, adresu lokalu, statusu ani roli. Backend weryfikuje e-mail (maks. 254 bajty, `net/mail`), sprawdza długość nowego hasła (12–72 bajty) i haszuje je przez bcrypt z kosztem 12. Konto otrzymuje rolę `mieszkaniec` i status `pending`. Powtórny adres powoduje konflikt HTTP 409.
- Administrator w `/admin/uzytkownicy` podejmuje decyzję o oczekującym koncie. `PATCH /api/admin/users/{id}/status` pozwala zaakceptować (`active`) lub odrzucić (`rejected`) rejestrację mieszkańca. Nie stanowi mechanizmu dowolnej zmiany roli, blokowania użytkowników ani zmiany haseł.

**Logowanie i weryfikacja hasła**

Formularz `/login` wysyła e-mail i hasło do `POST /api/auth/login`. Backend odczytuje konto parametryzowanym zapytaniem SQL; `bcrypt.CompareHashAndPassword` porównuje hasło z zapisanym hashem.

Dla nieistniejącego adresu wykorzystywany jest zastępczy hash, aby także wykonać kosztowną operację bcrypt. Błędne dane uwierzytelniające dają HTTP 401. Po poprawnym haśle konto `pending` lub `rejected` otrzymuje HTTP 403 z właściwym kodem; sesję otrzymuje jedynie konto `active`.

Hasła nie są zapisane jawnie. W ZIP-ie nie ma implementacji Argon2id ani migracji hashy na Argon2id.

**Sesja użytkownika**

| Element | Zastosowanie |
| --- | --- |
| Token sesji | 32 losowe bajty z `crypto/rand`, kodowane jako 64 znaki szesnastkowe. |
| Baza `sessions` | Zapis skrótu SHA-256 tekstowego tokena (64 znaki hex), identyfikatora użytkownika i terminu ważności, a nie jawnego tokena. |
| Ciasteczko `mirmilowo_session` | Przechowuje token po stronie przeglądarki; `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=28800` i `Expires`; `Secure` przy konfiguracji HTTPS lub `COOKIE_SECURE=true`. |
| Czas ważności | 8 godzin od zalogowania; czas wygaśnięcia jest zapisywany w UTC. Kod nie przedłuża sesji przy każdym żądaniu. |
| Rotacja | Przy logowaniu utworzenie nowej sesji i usunięcie wcześniejszej sesji z ciasteczka tego klienta odbywa się w jednej transakcji. Nie oznacza unieważnienia wszystkich pozostałych sesji użytkownika. |
| Weryfikacja | `currentUser` odczytuje cookie, sprawdza format tokena, łączy tabele `sessions` i `users`, weryfikuje datę ważności i `active`. `GET /api/auth/me` zwraca aktualne dane lub `{"user":null}`; brak istniejącej ważnej sesji dla poprawnie sformatowanego tokena powoduje wygaszenie cookie. |
| Wylogowanie | `POST /api/auth/logout` z pustym obiektem JSON `{}`; usuwa rekord wskazany przez skrót tokena i ustawia wygasłe ciasteczko. |

Sesje pozostają w bazie po restarcie Go do momentu wygaśnięcia lub usunięcia. Wygasła sesja jest odrzucana przy sprawdzeniu; kod nie zawiera osobnego harmonogramu usuwania wygasłych rekordów.

**Autoryzacja**

| Użytkownik | Dostęp |
| --- | --- |
| Gość | Bez konta: strony publiczne, wydarzenia, ogłoszenia, kalendarz, opublikowane inwestycje, struktura, historia, opublikowane dokumenty, kontakt i rejestracja. Gość nie jest rolą zapisaną w tabeli `users`. |
| Mieszkaniec (`mieszkaniec`) | Funkcje publiczne, wspólny czat, tworzenie i odczyt własnych wniosków oraz pobieranie własnych załączników. |
| Administrator (`admin`) | Funkcje publiczne, wspólny czat, akceptacja lub odrzucanie rejestracji, zarządzanie wydarzeniami, ogłoszeniami, inwestycjami, strukturą, historią i dokumentami, moderowanie czatu, obsługa wiadomości kontaktowych oraz wszystkich wniosków i ich załączników. |

Obie role kont wymagają statusu `active` i ważnej sesji. Administrator nie ma automatycznie dostępu do endpointów przeznaczonych wyłącznie dla roli `mieszkaniec`.

`RequireRole` w `auth.go` zwraca HTTP 401 bez ważnej aktywnej sesji oraz 403 przy niewłaściwej roli. Dodatkowe warunki SQL ograniczają dostęp mieszkańca do jego wniosków i załączników (niezależnie od identyfikatora podanego w URL). Brak uprawnionego rekordu może dać 404. Samo ukrywanie menu we frontendzie nie stanowi zabezpieczenia.

**Integralność wniosków i plików**

Wniosek powstaje ze statusem `submitted`. Administrator może zmienić go na `in_progress` lub `rejected`, a z `in_progress` na `closed` lub `rejected`. `closed` i `rejected` są stanami końcowymi. Historia zawiera autora i czas zmiany.

Przekazanie `signature_simulated` zapisuje znacznik czasu symulacji, bez rzeczywistego podpisu ani połączenia z Profilem Zaufanym.

Załączniki trafiają do `request_attachments.payload` jako dane binarne, nie Base64. Backend dopuszcza maksymalnie 3 pliki PDF, PNG lub JPEG, po 5 MiB. Całe żądanie jest ograniczone do 15 MiB + 64 KiB, a część JSON do 32 KiB.

Sprawdzane są nazwy, rozszerzenie i rozpoznana zawartość (m.in. nagłówki obrazów/format PDF); pobieranie wymaga uprawnienia do wniosku. Kontrole formatu nie stanowią skanowania antywirusowego.

**Publikacja, dokumenty i moderacja**

- Publiczne API wydarzeń, ogłoszeń, inwestycji i dokumentów udostępnia wyłącznie rekordy opublikowane. Dla inwestycji administrator zmienia `is_published` osobną operacją PATCH. Backend wymaga postępu 0–100%, w tym 0% dla statusu `PLANNING` i 100% dla `COMPLETED`; budżet nie może być ujemny, a data zakończenia nie może poprzedzać rozpoczęcia.
- Dokumenty spółdzielni są niezależne od prywatnych załączników wniosków. Jeden plik dokumentu może mieć maksymalnie 10 MiB, całe żądanie 12 MiB, a metadane JSON 64 KiB. Dozwolone formaty to PDF, HTML, DOC, DOCX, ODT, TXT i RTF. Treść jest zapisywana w `content_documents.file_blob`; publiczny odczyt wymaga publikacji, a administrator może pobierać również dokumenty ukryte. Domyślnie pliki są zwracane jako załączniki, z nagłówkiem `X-Content-Type-Options: nosniff`. Podgląd PDF, TXT i HTML jest możliwy przez `view=inline`; dla HTML ustawiona jest polityka CSP z sandboxem. Rozpoznawanie formatu nie jest skanowaniem antywirusowym.
- Czat działa dla obu zalogowanych ról. Wiadomości są zapisywane w MySQL, zawierają 1–1000 znaków Unicode po usunięciu skrajnych białych znaków; niedozwolone znaki sterujące są odrzucane (z wyjątkiem nowej linii i tabulatora). Limit antyspamowy wynosi 10 wiadomości na użytkownika w ciągu 30 sekund, egzekwowany w transakcji SQL z blokadą wiersza użytkownika. Kolejne żądanie przekraczające limit otrzymuje HTTP 429.
- Użytkownicy w zwykłym widoku czatu widzą „Mieszkaniec #id” lub „Administrator”, nie adresy e-mail autorów. Administrator może odczytywać adresy i ukrywać/przywracać wiadomości przez `hidden_at` i `hidden_by`, bez fizycznego usuwania historii. Frontend pobiera nowe wpisy co około 5 sekund, gdy karta jest widoczna, bez WebSocketów. Przywrócenie starszej wiadomości może wymagać ponownego załadowania widoku czatu.

**Pozostałe zabezpieczenia i ograniczenia**

- Operacje zmieniające stan wymagają zgodnego `Origin`; typ treści jest sprawdzany przez middleware lub podczas parsowania danych formularza. Jest to mechanizm ograniczający CSRF, uzupełniony ustawieniem `SameSite=Lax`.
- Dekoder JSON wymaga jednego obiektu, odrzuca nieznane lub powtórzone pola oraz dodatkową treść. Handlery wprowadzają limity rozmiaru i walidację zależną od operacji.
- Parametryzowane zapytania i transakcje SQL ograniczają ryzyko wstrzyknięcia SQL oraz niespójnych zapisów; zabezpieczenia integralności obejmują klucze obce, unikalność i CHECK.
- Logi HTTP zawierają `X-Request-ID`, metodę, ścieżkę, status i czas realizacji; nie zapisują standardowo ciała formularza, cookie ani query string. Błędy bazy są logowane po stronie serwera, a klient otrzymuje ogólny komunikat.
- Domyślna konfiguracja korzysta z HTTP i adresów lokalnych. Ustawienie Secure nie tworzy samodzielnie serwera HTTPS.
- W tej wersji nie ma zarejestrowanych funkcji zmiany hasła, blokowania kont, JWT, wieloskładnikowego logowania ani mechanizmu limitowania prób logowania w SQL. Limit antyspamowy czatu nie jest limitem prób logowania.

Opis dotyczy mechanizmów obecnych w kodzie, nie potwierdza odporności na wszystkie zagrożenia ani gotowości do wdrożenia produkcyjnego.

## 6. Instalacja i uruchamianie

Poniższa instrukcja dotyczy **systemu Windows i pobrania gotowego archiwum ZIP**, bez klonowania repozytorium i bez używania Git. Oddzielnie opisano uruchomienie obecnej strony oraz wymagania do działania logowania.

### 6.1. Wymagania systemowe

Przed rozpoczęciem instalacji należy przygotować następujące oprogramowanie:

1. **Go 1.26 lub nowszy** – środowisko wymagane do uruchomienia backendu aplikacji. Instalator dostępny jest na stronie https://go.dev/dl/.
2. **Node.js 20.9 lub nowszy** – wymagany do uruchomienia frontendu. Zalecana jest aktualna wersja LTS. Instalator dostępny jest na stronie https://nodejs.org/.
3. **MySQL 8 lub MariaDB** – system zarządzania bazą danych wykorzystywaną przez aplikację.
4. **XAMPP** – może zostać wykorzystany do uruchomienia MySQL/MariaDB oraz phpMyAdmin.
5. **Przeglądarka internetowa** – np. Google Chrome, Mozilla Firefox lub Microsoft Edge.
6. **Program do rozpakowywania plików ZIP** – w systemie Windows można skorzystać z wbudowanej funkcji „Wyodrębnij wszystkie”.

Do uruchomienia aplikacji nie jest wymagany Git, GitHub Desktop ani Composer.

### 6.2. Przygotowanie bazy danych

Aplikacja wykorzystuje bazę danych MySQL/MariaDB o nazwie `mirmilowo`.

W przypadku korzystania z XAMPP należy wykonać następujące czynności:

1. Uruchomić XAMPP Control Panel.
2. Włączyć usługi MySQL oraz Apache.
3. Otworzyć przeglądarkę internetową i przejść pod adres:

   `http://localhost/phpmyadmin`

4. Utworzyć bazę `mirmilowo` z porównywaniem `utf8mb4_unicode_ci`.
5. Wybrać bazę `mirmilowo` w lewym panelu. W zakładce **Import** wskazać plik `database/schema.sql` z katalogu projektu.
6. Wykonać import pliku.

Plik `schema.sql` tworzy w wybranej bazie między innymi tabele `users` dla kont,
`sessions` dla sesji oraz `cultural_events` dla wydarzeń kulturalnych.
Schemat tworzy również tabele `announcements`, `announcement_documents`, `investments`, `contact_messages`, `resident_requests`, `request_status_history`, `request_attachments`, `cooperative_structure`, `cooperative_history`, `content_documents` i `chat_messages`.

Migracje mają numery 001–007 oraz 010–014 (numerów 008 i 009 nie ma). Przy imporcie migracji z terminala użyj kodowania `--default-character-set=utf8mb4`, inaczej polskie znaki w dokumentach mogą się zepsuć.

Aby baza przyjmowała pliki (dokumenty do 10 MiB, załączniki do 5 MiB), ustaw w `my.ini` (XAMPP: `C:\xampp\mysql\bin\my.ini`, sekcja `[mysqld]`) wartość `max_allowed_packet=16M` i zrestartuj MySQL. Szczegóły są w README w sekcji „Limit plików w bazie”.

Alternatywnie można wykonać import za pomocą terminala klienta MySQL:

```sql
CREATE DATABASE IF NOT EXISTS mirmilowo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mirmilowo;
SOURCE /pelna/sciezka/do/mirmilowo/database/schema.sql;
```

Po zaimportowaniu struktury można wczytać plik `database/seed.sql` do tej samej bazy, aby dodać przykładowe wydarzenia i ogłoszenia.

W przypadku aktualizacji istniejącej bazy z wcześniejszej wersji należy wybrać ją i wykonać brakujące migracje z `database/migrations/` w kolejności numeracji.

Plik `seed.sql` nie tworzy kont użytkowników. Konta administratora i mieszkańca zostaną utworzone w kolejnym etapie instalacji.

Ponowny import schematu nie usuwa istniejących danych. Należy jednak pamiętać, że instrukcje `IF NOT EXISTS` nie aktualizują struktury już istniejących tabel. W przypadku przyszłych zmian struktury bazy należy przygotowywać osobne migracje SQL.

### 6.3. Konfiguracja i uruchomienie backendu

Backend aplikacji został napisany w języku Go i odpowiada za obsługę komunikacji z bazą danych, logowania, sesji użytkowników oraz funkcjonalności dostępnych przez API.

> **Ważna uwaga dotycząca pakietu XAMPP i serwera Apache:**
> Projekt nie jest aplikacją PHP serwowaną przez serwer Apache. Nawet jeśli archiwum projektu zostało rozpakowane do katalogu `C:\xampp\htdocs\`, próba otwarcia adresu `http://localhost/spoldzielnia_mieszkaniowa/` w przeglądarce wyświetli jedynie surową listę plików i katalogów (`Index of /spoldzielnia_mieszkaniowa`). Z pakietu XAMPP aplikacja wymaga do działania wyłącznie uruchomionej usługi **MySQL/MariaDB** (serwer Apache służy jedynie do obsługi narzędzia `phpMyAdmin` podczas importu bazy danych w kroku 6.2).

W celu uruchomienia backendu należy:

1. Otworzyć folder główny projektu.
2. Uruchomić PowerShell.
3. Przejść do katalogu `backend`:

```powershell
cd backend
```

4. Ustawić zmienne środowiskowe odpowiedzialne za połączenie z bazą danych:

```powershell
$env:DB_ADDR = "127.0.0.1:3306"
$env:DB_NAME = "mirmilowo"
$env:DB_USER = "root"
$env:DB_PASSWORD = ""
$env:APP_ORIGIN = "http://localhost:3000"
```

Powyższe wartości odpowiadają typowej lokalnej konfiguracji XAMPP. Jeżeli konto `root` posiada hasło lub serwer MySQL/MariaDB działa na innym porcie, należy odpowiednio zmienić wartości zmiennych.

Dostępne ustawienia opisuje plik `backend/.env.example`. Backend odczytuje zmienne ze środowiska procesu i nie wczytuje automatycznie pliku `.env`.

5. Pobrać wymagane zależności:

```powershell
go mod download
```

6. Uruchomić serwer backendowy:

```powershell
go run ./cmd/server
```

Po poprawnym uruchomieniu w oknie terminala pojawi się komunikat potwierdzający start serwera API:

`RRRR/MM/DD GG:MM:SS Mirmiłowo API: 127.0.0.1:8080; frontend: http://localhost:3000`

Jeśli Windows blokuje `asm.exe`, skorzystaj z [instrukcji diagnostyki w README](README.md#windows-blokuje-asmexe).

Terminal, w którym uruchomiono backend, musi pozostać otwarty podczas korzystania z aplikacji.
Alternatywnie na Windows można najpierw zbudować plik `server.exe` (`go build -o .\server.exe ./cmd/server`), a potem uruchomić go poleceniem `.\server.exe`. Pozwala to odróżnić błąd kompilacji od blokady uruchomienia przez Windows. Poprawność połączenia z bazą sprawdza polecenie `Invoke-RestMethod http://127.0.0.1:8080/api/health` (pole `ok` powinno mieć wartość `True`). Instrukcje dla zablokowanych plików `asm.exe` i `server.exe` są w README.

W systemach macOS/Linux odpowiednikiem konfiguracji zmiennych środowiskowych jest:

```bash
export DB_ADDR=127.0.0.1:3306 DB_NAME=mirmilowo DB_USER=root DB_PASSWORD=''
export APP_ORIGIN=http://localhost:3000
go mod download
go run ./cmd/server
```

### 6.4. Tworzenie kont użytkowników

Po uruchomieniu backendu należy utworzyć konta użytkowników, które umożliwią logowanie do aplikacji.

Projekt udostępnia narzędzie konsolowe `create-user`, pozwalające tworzyć konta z odpowiednimi rolami.

W tym celu należy:

1. Otworzyć drugi terminal PowerShell. Nie należy zamykać pierwszego terminala, w którym działa backend.
2. Przejść do katalogu `backend`.
3. Ustawić ponownie te same zmienne środowiskowe połączenia z bazą danych, które zostały wykorzystane podczas uruchamiania backendu:

```powershell
$env:DB_ADDR = "127.0.0.1:3306"
$env:DB_NAME = "mirmilowo"
$env:DB_USER = "root"
$env:DB_PASSWORD = ""
$env:APP_ORIGIN = "http://localhost:3000"
```

Zmienne środowiskowe PowerShell obowiązują wyłącznie w terminalu, w którym zostały ustawione.

4. Utworzyć konto administratora:

```powershell
go run ./cmd/create-user -email admin@example.test -role admin
```

5. Utworzyć konto mieszkańca:

```powershell
go run ./cmd/create-user -email mieszkaniec@example.test -role mieszkaniec
```

Każde polecenie poprosi o podanie hasła, które nie będzie widoczne podczas wpisywania.

Hasło powinno mieć długość od 12 do 72 bajtów. Polskie znaki mogą zajmować więcej niż jeden bajt.

W bazie danych przechowywany jest wyłącznie skrót hasła wygenerowany przy użyciu algorytmu bcrypt.

Ponowne wykonanie polecenia dla tego samego adresu e-mail spowoduje wyświetlenie błędu zamiast nadpisania istniejącego konta.

Podane adresy e-mail są przykładowe i mogą zostać zastąpione własnymi danymi.

### 6.5. Uruchomienie frontendu Next.js

Frontend został przygotowany z wykorzystaniem Next.js, React oraz TypeScript. Odpowiada za wyświetlanie interfejsu użytkownika i komunikację z backendem.

W celu uruchomienia frontendu należy:

1. Otworzyć **nowe, osobne okno PowerShell** (pierwsze okno terminala z uruchomionym w kroku 6.3 backendem Go musi pozostać otwarte).
2. Przejść do głównego katalogu projektu, a następnie do folderu `frontend`:

```powershell
cd frontend
```

3. Zainstalować wymagane zależności:

```powershell
npm ci
```

albo

```powershell
npm install
```

> [!NOTE]
> **Uwaga dotycząca instalacji pakietów (`npm ci` a `npm install`):**
> Polecenie `npm ci` (*Clean Install*) jest zalecane przy odtwarzaniu środowiska, ponieważ instaluje dokładnie te wersje bibliotek, które zostały zamrożone w pliku `package-lock.json`, nie modyfikując go i usuwając wcześniej ewentualny folder `node_modules`. Alternatywnie podczas lokalnej pracy można użyć polecenia `npm install`.
>
> Po zakończeniu pobierania paczek w konsoli pojawi się podsumowanie (np. `added 32 packages...` oraz `found 0 vulnerabilities`). Pojawiające się komunikaty informacyjne, takie jak `packages are looking for funding` lub `npm notice New major version of npm available!`, mają charakter wyłącznie informacyjny i można je bezpiecznie zignorować.

4. Uruchomić aplikację w trybie deweloperskim:

```powershell
npm run dev
```

W przypadku problemów z wykonywaniem skryptu `npm.ps1` w PowerShell (błąd polityki wykonywania skryptów `ExecutionPolicy`) można wykorzystać alternatywne polecenia:

```powershell
npm.cmd ci
npm.cmd run dev
```

Okno PowerShell z działającym procesem npm run dev również musi pozostać otwarte podczas korzystania z aplikacji.

Po poprawnym uruchomieniu frontendu należy otworzyć przeglądarkę i wpisać adres:

`http://localhost:3000`

Formularz logowania znajduje się pod adresem:

`http://localhost:3000/login`

Podczas korzystania z aplikacji backend Go oraz serwer MySQL/MariaDB muszą pozostawać uruchomione.

Domyślna konfiguracja działa bez konieczności tworzenia pliku `.env.local`.

W przypadku zmiany adresu backendu należy skopiować plik `frontend/.env.example` do `frontend/.env.local` i ustawić odpowiednią wartość `API_INTERNAL_URL`.

Po zmianie konfiguracji należy ponownie uruchomić Next.js. W przypadku wersji produkcyjnej wymagane jest ponowne wykonanie kompilacji.

Należy używać dokładnie tego samego hosta, który został ustawiony w zmiennej `APP_ORIGIN`. Adresy `localhost` i `127.0.0.1` są traktowane jako różne originy.

Jeżeli Next.js zaproponuje uruchomienie aplikacji na porcie 3001 z powodu zajętego portu 3000, należy zwolnić port 3000 albo odpowiednio zmienić wartość `APP_ORIGIN` w backendzie i ponownie go uruchomić.

### 6.6. Testowanie i kompilacja aplikacji

Po uruchomieniu wszystkich elementów systemu można sprawdzić poprawność działania backendu i frontendu.

**Testowanie backendu**

W katalogu `backend` należy wykonać następujące polecenia:

```powershell
go test ./...
go vet ./...
go build ./cmd/server ./cmd/create-user
```

Poszczególne polecenia odpowiadają za:

- `go test ./...` – uruchomienie testów jednostkowych backendu;
- `go vet ./...` – sprawdzenie potencjalnych błędów i nieprawidłowości w kodzie;
- `go build ./cmd/server ./cmd/create-user` – kompilację programów backendowych.

Testy Go wykorzystują atrapę SQL i nie wymagają uruchomionej bazy danych.

Sprawdzają między innymi:

- proces logowania;
- rotację i usuwanie sesji;
- obsługę nieprawidłowych haseł;
- kontrolę origin i zabezpieczenia CSRF;
- kontrolę ról użytkowników;
- obsługę awarii SQL.

**Testowanie i kompilacja frontendu**

W katalogu `frontend` należy wykonać:

```powershell
npm run typecheck
npm run build
```

Polecenie `npm run typecheck` sprawdza poprawność typów TypeScript, natomiast `npm run build` przygotowuje produkcyjną wersję aplikacji.

Uruchomienie wcześniej zbudowanej wersji produkcyjnej odbywa się za pomocą polecenia:

```powershell
npm start
```

Polecenia `npm start` nie należy uruchamiać równocześnie z `npm run dev` na tym samym porcie.

**Testowanie ręczne z wykorzystaniem rzeczywistej bazy danych**

Po uruchomieniu MySQL/MariaDB, backendu oraz frontendu należy wykonać podstawowe testy:

1. Zalogować się na utworzone konto administratora.
2. Zalogować się na utworzone konto mieszkańca.
3. Sprawdzić komunikat pojawiający się po podaniu nieprawidłowego hasła.
4. Odświeżyć stronę po zalogowaniu i sprawdzić, czy sesja nadal jest aktywna.
5. Zrestartować backend i ponownie odświeżyć stronę.
6. Wylogować użytkownika.
7. Sprawdzić, czy endpoint `/api/auth/me` zwraca odpowiedź:

```json
{"user":null}
```

8. Otworzyć menu aplikacji na urządzeniu mobilnym.
9. Sprawdzić zachowanie aplikacji po wejściu na nieistniejący adres.
10. Zarejestrować konto pod `/rejestracja` i sprawdzić, że nie da się zalogować przed akceptacją.
11. Zaakceptować konto w `/admin/uzytkownicy` i zalogować się.
12. Złożyć wniosek z załącznikiem i sprawdzić jego status pod `/wnioski`; zmienić status w `/admin/wnioski`.
13. Wysłać wiadomość przez `/kontakt` i oznaczyć ją jako obsłużoną w `/admin/wiadomosci`.
14. Dodać i opublikować przetarg w `/admin/ogloszenia`, sprawdzić go na `/przetargi` i w `/kalendarz`.
15. Dodać i opublikować inwestycję w `/admin/inwestycje`, sprawdzić ją na `/inwestycje`.
16. Wysłać wiadomość na `/czat` z dwóch kont i ukryć jedną w `/admin/czat`.

Testy Playwright opisano w README w sekcji „Weryfikacja modułu wydarzeń”. Wyniki testów jednostkowych, integracyjnych, funkcjonalnych i wydajnościowych są w `docs/WYNIKI.md`.
