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

### 5.1. Technologie

| Technologia | Zastosowanie |
| --- | --- |
| Go 1.26+ | Backend aplikacji: serwer HTTP, API, logika uwierzytelniania, obsługa sesji i kontrola ról |
| Next.js | Framework frontendowy; obsługa stron aplikacji oraz przekazywanie żądań przeglądarki do API backendu |
| React | Budowanie komponentów i interfejsu użytkownika |
| TypeScript | Typowanie kodu frontendowego |
| Node.js 20.9+ | Środowisko uruchomieniowe i narzędzia wymagane przez frontend Next.js |
| MySQL 8 / MariaDB | Przechowywanie danych aplikacji, kont użytkowników i sesji |
| XAMPP (opcjonalnie) | Może dostarczać lokalny serwer MySQL/MariaDB; Apache służy w tym przypadku do uruchomienia phpMyAdmin, a nie do obsługi aplikacji |
| phpMyAdmin (opcjonalnie) | Import schematu i lokalna administracja bazą danych |

W przeglądarce API jest dostępne pod ścieżką `/api`; Next.js przekazuje żądania do backendu Go. Nie ma potrzeby włączania CORS ani przechowywania tokena w `localStorage`. Cookie sesji ma ustawienia `HttpOnly` i `SameSite=Lax`, a dla połączeń HTTPS również `Secure`.

### 5.2. Aktualna struktura plików

Poniższe zestawienie przedstawia rzeczywistą strukturę projektu na podstawie dostarczonego archiwum ZIP. Projekt został podzielony na backend napisany w Go, frontend oparty na Next.js oraz katalogi zawierające bazę danych i dokumentację.

```text
spoldzielnia_mieszkaniowa/
├── .gitignore
├── README.md
├── DOKUMENTACJA.md
├── LICENSE
│
├── backend/
│   ├── .env.example
│   ├── go.mod
│   ├── go.sum
│   │
│   ├── cmd/
│   │   ├── server/
│   │   │   └── main.go
│   │   └── create-user/
│   │       └── main.go
│   │
│   └── internal/
│       ├── app/
│       │   ├── admin_events.go
│       │   ├── app.go
│       │   ├── app_test.go
│       │   ├── auth.go
│       │   ├── public_events.go
│       │   └── public_events_test.go
│       │
│       ├── database/
│       │   └── database.go
│       │
│       └── events/
│           ├── event.go
│           ├── input.go
│           ├── repository.go
│           ├── repository_public_test.go
│           └── repository_test.go
│
├── database/
│   ├── schema.sql
│   └── seed.sql
│
├── docs/
│   ├── MIGRACJA.md
│   ├── PLAN_PRAC.md
│   └── WERYFIKACJA.md
│
└── frontend/
    ├── .env.example
    ├── next-env.d.ts
    ├── next.config.ts
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    │
    ├── app/
    │   ├── [slug]/
    │   │   └── page.tsx
    │   ├── admin/
    │   │   └── wydarzenia/
    │   │       └── page.tsx
    │   ├── index.php/
    │   │   └── page.tsx
    │   ├── login/
    │   │   └── page.tsx
    │   ├── src/
    │   │   └── logout.php/
    │   │       └── page.tsx
    │   ├── wyloguj/
    │   │   └── page.tsx
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── not-found.tsx
    │   └── page.tsx
    │
    ├── components/
    │   ├── admin-events.tsx
    │   ├── auth.tsx
    │   ├── header.tsx
    │   ├── login-form.tsx
    │   └── logout-button.tsx
    │
    └── lib/
        └── routes.ts
```

Struktura nie obejmuje katalogów generowanych automatycznie podczas instalacji zależności i uruchamiania aplikacji, takich jak node_modules czy .next.

### 5.3. Najważniejsze pliki i sposób działania

W projekcie wyróżnić można kilka najważniejszych plików i katalogów odpowiedzialnych za działanie aplikacji. Backend napisany w Go odpowiada za logikę aplikacji, komunikację z bazą danych i obsługę użytkowników, natomiast frontend Next.js odpowiada za interfejs oraz interakcję z użytkownikiem.

| Plik | Obecne zastosowanie |
| --- | --- |
| `backend/cmd/server/main.go` | Główny punkt uruchomienia backendu. Odpowiada za uruchomienie serwera HTTP i konfigurację aplikacji. |
| `backend/cmd/create-user/main.go` | Narzędzie konsolowe umożliwiające tworzenie kont użytkowników z rolą mieszkańca lub administratora. |
| `backend/internal/app/app.go` | Główna konfiguracja aplikacji backendowej oraz rejestracja endpointów API. |
| `backend/internal/app/auth.go` | Obsługa logowania, wylogowania, sesji użytkowników i kontroli uprawnień. |
| `backend/internal/app/admin_events.go` | Obsługa operacji administracyjnych związanych z wydarzeniami, takich jak tworzenie, edycja, publikowanie, ukrywanie i usuwanie. |
| `backend/internal/app/public_events.go` | Obsługa pobierania opublikowanych wydarzeń dostępnych dla użytkowników. |
| `backend/internal/database/database.go` | Konfiguracja i nawiązywanie połączenia z bazą MySQL/MariaDB. |
| `backend/internal/events/repository.go` | Obsługa operacji na wydarzeniach w bazie danych. |
| `frontend/app/page.tsx` | Strona główna aplikacji zawierająca sekcję powitalną i kafelki prowadzące do poszczególnych sekcji serwisu. |
| `frontend/app/layout.tsx` | Główny układ frontendowy aplikacji, obejmujący wspólne elementy interfejsu. |
| `frontend/app/login/page.tsx` | Strona logowania użytkowników. |
| `frontend/app/admin/wydarzenia/page.tsx` | Strona panelu administracyjnego służącego do zarządzania wydarzeniami. |
| `frontend/components/header.tsx` | Komponent nagłówka i menu nawigacyjnego aplikacji. |
| `frontend/components/auth.tsx` | Obsługa stanu uwierzytelnienia użytkownika po stronie frontendu. |
| `frontend/components/login-form.tsx` | Formularz logowania komunikujący się z backendem. |
| `frontend/components/admin-events.tsx` | Komponent umożliwiający administratorowi zarządzanie wydarzeniami. |
| `frontend/lib/routes.ts` | Definicje podstron, ich tytułów, opisów oraz grup nawigacyjnych. |
| `database/schema.sql` | Definicja struktury bazy danych `mirmilowo`, obejmująca tabele użytkowników, sesji i wydarzeń kulturalnych. |
| `database/seed.sql` | Plik zawierający przykładowe wydarzenia kulturalne. |
| `frontend/next.config.ts` | Konfiguracja Next.js, w tym przekazywanie żądań API do backendu Go. |
| `frontend/package.json` | Definicja zależności frontendu oraz skryptów służących do uruchamiania, budowania i sprawdzania aplikacji. |
| `backend/internal/app/resident_accounts.go` | Rejestracja mieszkańców i decyzje administratora o kontach. |
| `backend/internal/app/resident_requests.go` | Składanie, odczyt i zmiana statusu wniosków. |
| `backend/internal/app/request_upload.go` | Walidacja załączników wniosków. |
| `backend/internal/app/contact_messages.go` | Formularz kontaktowy i skrzynka administratora. |
| `backend/internal/app/admin_announcements.go` | Zarządzanie przetargami i ofertami wynajmu. |
| `backend/internal/app/investments.go` | Publiczne i administracyjne API inwestycji. |
| `backend/internal/app/chat.go` | Czat mieszkańców i moderacja. |
| `backend/internal/app/content.go` | Struktura, historia i dokumenty spółdzielni. |
| `frontend/components/public-calendar.tsx` | Widok kalendarza. |
| `frontend/components/resident-chat.tsx` | Okno czatu. |
| `frontend/components/admin-content.tsx` | Panel treści. |
| `database/migrations/` | Migracje SQL do aktualizacji istniejącej bazy. |

**Sposób działania aplikacji:**

Aplikacja działa w architekturze klient–serwer. Użytkownik korzysta z interfejsu frontendowego dostępnego pod adresem `http://localhost:3000`. Frontend wysyła żądania do API, które są przekazywane przez Next.js do backendu Go. Backend przetwarza żądania, wykonuje odpowiednie operacje na bazie MySQL/MariaDB i zwraca odpowiedzi w formacie JSON.

W przypadku logowania backend weryfikuje dane użytkownika, tworzy sesję i zapisuje ją w bazie danych. W przypadku panelu wydarzeń administrator może zarządzać wydarzeniami, a backend sprawdza jego uprawnienia przed wykonaniem operacji.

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
