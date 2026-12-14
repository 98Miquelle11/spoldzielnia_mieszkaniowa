# Mirmiłowo — dokumentacja portalu spółdzielni mieszkaniowej

| | |
| --- | --- |
| **Projekt** | Spółdzielnia Mieszkaniowa „Mirmiłowo” — projekt DAO |
| **Repozytorium** | `spoldzielnia_mieszkaniowa` |
| **Opisywana wersja kodu** | commit `67b32e8` na gałęzi `main` (stan z 13.12.2026) |
| **Data weryfikacji** | 14.12.2026 |
| **Stos** | Go 1.26 (backend), Next.js 16 + React 19 + TypeScript (frontend), MySQL 8 / MariaDB (baza) |
| **Wyniki prób** | [`docs/WYNIKI.md`](docs/WYNIKI.md) |

Dokument opisuje **to, co jest w kodzie opisywanej wersji**. Każda funkcja ma
odnośnik do implementacji. Rzeczy zaplanowane lub zapisane we wcześniejszych
wersjach dokumentacji, których kod nie zawiera, są zebrane w
[rozdziale 16](#16-znane-problemy-i-rozbieżności). Nie są opisane jako działające.

### Mapa wymagań prowadzącego

| Kod | Wymaganie | Gdzie w dokumencie |
| --- | --- | --- |
| W1 | Działający program zgodny z ustaleniami | Rozdz. 12 (uruchomienie), 14 (demonstracja), 16 (znane problemy) |
| W2 | Dokładny opis funkcjonalności | Rozdz. 2–7 |
| W3 | Opis narzędzi i technologii | Rozdz. 8–11 |
| W5 | Analiza dynamiczna wg punktów 2–7 sylabusa (S2–S7) | Rozdz. 13 i [`docs/WYNIKI.md`](docs/WYNIKI.md) |

| Kod | Funkcjonalność | Rozdział |
| --- | --- | --- |
| F1 | Konta, role, rejestracja z akceptacją | 2 |
| F2 | Strona główna i nawigacja | 3.1 |
| F3 | Struktura i Historia | 3.2 |
| F4 | Imprezy kulturalne | 3.4 |
| F5 | Przetargi i Wynajem | 3.3 |
| F6 | Kalendarz | 3.5 |
| F7 | Inwestycje | 3.6 |
| F8 | Druki, statut, regulaminy | 4 |
| F9 | Czat mieszkańców | 5 |
| F10 | E-mieszkaniec | 6 |
| F11 | Kontakt | 7.1 |

---

## 1. Cel i zakres wydania

Mirmiłowo to aplikacja internetowa dla mieszkańców jednego **fikcyjnego**
osiedla. Łączy w jednym miejscu:

- informacje o spółdzielni;
- publiczne ogłoszenia: imprezy, przetargi, wynajem, inwestycje;
- kalendarz terminów;
- dokumenty do pobrania;
- elektroniczną obsługę spraw mieszkańców (wnioski z załącznikami).

Administrator zarządza publikacjami, kontami, wnioskami, skrzynką kontaktową
i moderacją czatu. Dane trwałe przechowuje relacyjna baza MySQL/MariaDB.
Wszystkie operacje i kontrolę uprawnień wykonuje backend Go.

Projekt jest dydaktyczny. Spółdzielnia, osoby, adresy i dokumenty przykładowe
są fikcyjne. Podpis w E-mieszkańcu to **jawnie oznaczona symulacja**. Nie łączy
się z państwowym Profilem Zaufanym i nie ma skutków prawnych.

Zakres wymagań prowadzącego obejmuje W1, W2, W3 i W5 (punkty 2–7 sylabusa).
Punkty W4 („przygody”) i W6 (wkład poszczególnych osób) wyłączono zgodnie z
ustaleniami. Punkt 6 **sylabusa** (debugowanie) pozostaje częścią analizy.

## 2. Role, konta i sesje

### 2.1. Uprawnienia

W bazie istnieją dwie role: `mieszkaniec` i `admin`. Gość nie ma konta ani
sesji. Stan konta (`pending`, `active`, `rejected`) jest osobną cechą. Backend
sprawdza go przy logowaniu i przy **każdym** odczycie sesji na chronionej trasie.

| Funkcja | Gość | Aktywny mieszkaniec | Aktywny administrator |
| --- | --- | --- | --- |
| Strony publiczne: struktura, historia, imprezy, przetargi, wynajem, inwestycje, kalendarz | Tak | Tak | Tak |
| Pobieranie opublikowanych dokumentów (druki, regulaminy) | Tak | Tak | Tak |
| Formularz kontaktowy | Tak | Tak | Tak |
| Czat: odczyt i pisanie | Nie | Tak | Tak |
| Czat: ukrywanie wiadomości (moderacja) | Nie | Nie | Tak |
| Złożenie wniosku z załącznikami | Nie | Tak | Nie (API przyjmuje tylko rolę `mieszkaniec`) |
| Odczyt własnych wniosków i załączników | Nie | Tak | — |
| Odczyt wszystkich wniosków i załączników | Nie | Nie | Tak |
| Zmiana statusu wniosku | Nie | Nie | Tak |
| Zarządzanie wydarzeniami, ogłoszeniami, inwestycjami, treściami i dokumentami | Nie | Nie | Tak |
| Akceptacja lub odrzucenie rejestracji | Nie | Nie | Tak |
| Skrzynka wiadomości kontaktowych | Nie | Nie | Tak |

Ograniczenia egzekwuje API Go (`RequireRole` w
[`backend/internal/app/auth.go`](backend/internal/app/auth.go)). Ukrycie
odnośników w menu to tylko wygoda. Ręczne wpisanie adresu albo żądanie wysłane
poza przeglądarką nie daje uprawnień:

- brak aktywnej sesji na prywatnym endpoincie → **HTTP 401**;
- niewłaściwa rola → **HTTP 403**;
- próba odczytu cudzego wniosku lub załącznika przez mieszkańca → **HTTP 404**
  (nie ujawnia, że rekord istnieje).

### 2.2. Rejestracja wymagająca akceptacji

1. Użytkownik wypełnia formularz `/rejestracja`: e-mail i hasło (12–72 bajty
   UTF-8).
2. Serwer tworzy wyłącznie konto z rolą `mieszkaniec` w stanie `pending`,
   bez sesji. Dopisanie roli lub stanu do JSON jest odrzucane (HTTP 400, bo
   dekoder nie dopuszcza nieznanych pól). Zajęty e-mail daje HTTP 409
   `email_in_use`.
3. Administrator w `/admin/uzytkownicy` filtruje konta (oczekujące, aktywne,
   odrzucone, wszystkie) i zatwierdza albo odrzuca konto oczekujące.
4. Dopiero stan `active` umożliwia zalogowanie.

| Stan | Znaczenie | Logowanie i funkcje prywatne |
| --- | --- | --- |
| `pending` | Oczekuje na decyzję | Niedostępne. Po poprawnym haśle HTTP 403 z kodem `account_pending` |
| `active` | Konto zatwierdzone | Dostęp zgodnie z rolą |
| `rejected` | Rejestracja odrzucona | Niedostępne. HTTP 403 z kodem `account_rejected` |

Decyzję zapisuje warunkowy `UPDATE ... WHERE status = 'pending'`. Przy dwóch
równoległych, sprzecznych decyzjach wygrywa pierwsza, a druga dostaje HTTP 409
`account_already_decided`. Ponowienie tej samej decyzji zwraca 200.

Konto administratora powstaje tylko z konsoli, narzędziem
[`backend/cmd/create-user`](backend/cmd/create-user/main.go). Nie istnieje
publiczna rejestracja administratora. Narzędzie pyta o hasło bez wyświetlania
znaków i nie nadpisuje istniejącego konta.

Implementacja: [`resident_accounts.go`](backend/internal/app/resident_accounts.go),
[`accounts.go`](backend/internal/accounts/accounts.go),
widok [`admin-users.tsx`](frontend/components/admin-users.tsx).

### 2.3. Logowanie, hasła i sesje

- **Logowanie:** pod `/login`. Przy błędnych danych pojawia się jeden wspólny
  komunikat „Nieprawidłowy e-mail lub hasło” (HTTP 401).
- **Hasła:** zapisywane jako skrót **bcrypt** (koszt 12). Jawne hasło nie
  trafia do bazy.
- **Ochrona przed wykrywaniem kont po czasie odpowiedzi:** dla nieistniejącego
  e-maila backend i tak wykonuje porównanie bcrypt z atrapą skrótu. Dzięki temu
  po czasie odpowiedzi nie da się poznać, czy konto istnieje.
- **Sesja:** trwa 8 godzin. Przeglądarka dostaje losowy, 32-bajtowy token w
  ciasteczku `mirmilowo_session` z flagami `HttpOnly` i `SameSite=Lax` oraz
  ścieżką `/`. Baza przechowuje tylko skrót SHA-256 tokenu (tabela `sessions`),
  więc sesje przetrwają restart backendu.
- **Flaga `Secure`:** ciasteczko dostaje ją, gdy `APP_ORIGIN` zaczyna się od
  `https://` albo gdy ustawiono `COOKIE_SECURE=true`.
- **Ponowne logowanie:** w tej samej przeglądarce usuwa starą sesję (rotacja
  tokenu).
- **Wylogowanie:** `POST` z `{}` usuwa sesję z bazy i wygasza ciasteczko.
  Samo wejście na adres `/wyloguj` niczego nie kończy. Strona pokazuje przycisk.

Implementacja: [`auth.go`](backend/internal/app/auth.go).

## 3. Funkcje publiczne

### 3.1. Strona główna i nawigacja

Strona `/` wita użytkownika i pokazuje sześć kafelków: Ogłoszenia, Kalendarz,
Inwestycje, Strefa mieszkańca, E-mieszkaniec i Kontakt. Menu dzieli się na:

- **Spółdzielnia:** struktura, historia;
- **Ogłoszenia:** imprezy, przetargi, wynajem, kalendarz;
- **Inwestycje**;
- **Strefa mieszkańca:** druki, regulaminy, czat;
- **E-mieszkaniec**;
- **Kontakt**;
- **Logowanie**.

Menu zwija się na małych ekranach (Bootstrap). Po zalogowaniu administratora
pojawiają się odnośniki do paneli `/admin/*`.

Adresy dawnej wersji PHP (`/index.php?page=...` i `/src/logout.php`) obsługuje
Next.js przekierowaniami, bez wykonywania PHP. Nieistniejący adres pokazuje
stronę 404.

Implementacja: [`app/page.tsx`](frontend/app/page.tsx),
[`lib/routes.ts`](frontend/lib/routes.ts),
[`components/header.tsx`](frontend/components/header.tsx).

### 3.2. Struktura i historia

- `/struktura` pokazuje organy fikcyjnej spółdzielni: organ, stanowisko,
  kompetencje.
- `/historia` pokazuje chronologię osiedla: rok, tytuł, opis.

Dane są w tabelach `cooperative_structure` i `cooperative_history`.
Demonstracyjne wpisy dodaje migracja `012_content_management.sql`.
Administrator edytuje obie listy w `/admin/tresci`. Zapis podmienia całą listę.
Teksty są wyświetlane jako zwykły tekst renderowany przez React, bez wykonywania
HTML.

Implementacja: [`content.go`](backend/internal/app/content.go),
[`content-pages.tsx`](frontend/components/content-pages.tsx).

### 3.3. Przetargi i wynajem

Oba rodzaje ogłoszeń są w jednej tabeli `announcements` (`type` = `TENDER` albo
`RENTAL`). `/przetargi` i `/wynajem` pokazują listę ze stronicowaniem i
filtrami. Szczegóły są pod `/ogloszenia/{slug}` oraz `/ogloszenia/id/{id}`.
Goście i mieszkańcy widzą tylko rekordy opublikowane.

| Rodzaj | Zawartość | Filtry publiczne |
| --- | --- | --- |
| Przetarg (`TENDER`) | Tytuł, opis, wymagany termin składania ofert, status postępowania (`ANNOUNCED`, `IN_PROGRESS`, `EVALUATION`, `CLOSED`, `CANCELLED`), do 10 nazwanych odnośników do dokumentów | Status postępowania; termin aktywny lub archiwalny |
| Wynajem (`RENTAL`) | Opis lokalu, dane kontaktowe, rodzaj (`PREMISES`, `PARKING_SPACE`, `ROOM`), powierzchnia (m²), cena (zł/mies.), dostępność (`AVAILABLE`, `RESERVED`, `RENTED`) | Rodzaj, zakres powierzchni, zakres ceny, dostępność |

Powierzchnia i cena to `DECIMAL` z dwoma miejscami po przecinku. Spójność pól
(przetarg ma termin i nie ma danych lokalu, wynajem odwrotnie) wymusza też
`CHECK` w bazie.

Moduł wynajmu tylko publikuje oferty, bez rezerwacji i płatności. Przetargi
publikują informacje i terminy, nie przyjmują ofert elektronicznie.

**Panel administratora** `/admin/ogloszenia` pozwala:
- utworzyć ogłoszenie jako szkic (`DRAFT`);
- edytować je;
- opublikować (`PUBLISHED`, ustawia datę publikacji);
- ukryć opublikowane (`ARCHIVED`).

Ukryte i szkicowe ogłoszenie daje 404 także pod bezpośrednim adresem. Dokument
przetargu jest wydawany przez endpoint, który sprawdza, czy przetarg jest
opublikowany, i nie ujawnia źródłowego URL. Usuwania ogłoszeń nie ma.

Implementacja: [`public_announcements.go`](backend/internal/app/public_announcements.go),
[`admin_announcements.go`](backend/internal/app/admin_announcements.go),
[`internal/announcements`](backend/internal/announcements/),
[`public-announcements.tsx`](frontend/components/public-announcements.tsx),
[`admin-announcements.tsx`](frontend/components/admin-announcements.tsx).

### 3.4. Imprezy kulturalne

`/imprezy` pokazuje wydarzenia nadchodzące albo archiwalne (przełącznik), po 20
na stronę. Każde prowadzi do szczegółów `/imprezy/{id}`. Wydarzenie ma tytuł,
opis, miejsce, początek i koniec. Koniec nie może poprzedzać początku, co
sprawdzają walidacja i `CHECK` w bazie.

W `/admin/wydarzenia` administrator przegląda wszystkie wydarzenia, także
nieopublikowane. Może je tworzyć, edytować, publikować i ukrywać (pole
`is_published` w formularzu) oraz usuwać po potwierdzeniu.

Baza przechowuje daty w UTC. Widoki publiczne pokazują je w strefie
`Europe/Warsaw`, z uwzględnieniem zmiany czasu (test „druga godzina jesienna”
w `events.spec.ts`).

Implementacja: [`internal/events`](backend/internal/events/),
[`public_events.go`](backend/internal/app/public_events.go),
[`admin_events.go`](backend/internal/app/admin_events.go),
[`public-events.tsx`](frontend/components/public-events.tsx),
[`admin-events.tsx`](frontend/components/admin-events.tsx).

### 3.5. Kalendarz

`/kalendarz` pokazuje siatkę miesiąca z nawigacją („Poprzedni”, „Następny”),
filtr kategorii i kolorową legendę. Kalendarz łączy dwa źródła:

| Kategoria | Źródło | Oznaczenie |
| --- | --- | --- |
| `culture` — imprezy kulturalne | Opublikowane wydarzenia z `/api/events` | Kolor „culture” |
| `important` — ważne terminy | Terminy opublikowanych przetargów z `/api/calendar/announcement-deadlines` | Kolor „important” |

Zakres zapytania o terminy jest półotwarty (`from` włącznie, `to` wyłącznie),
liczony w dniach strefy `Europe/Warsaw`, najwyżej 366 dni.

**Ograniczenie wydania:** kalendarz nie ma jeszcze ręcznie dodawanych terminów
(sprawy pilne, terminy wniosków, ankiety). Patrz [rozdział 16](#16-znane-problemy-i-rozbieżności).

Implementacja: [`lib/calendar.ts`](frontend/lib/calendar.ts),
[`public-calendar.tsx`](frontend/components/public-calendar.tsx),
`listAnnouncementDeadlines` w [`public_announcements.go`](backend/internal/app/public_announcements.go).

### 3.6. Inwestycje

`/inwestycje` pokazuje przedsięwzięcia na osiedlu, a `/inwestycje/{id}` ich
szczegóły:
- opis;
- budżet;
- daty rozpoczęcia i zakończenia;
- wykonawca;
- galeria (do 20 adresów URL);
- status;
- procentowy postęp.

Statusy: `PLANNING`, `IN_PROGRESS`, `COMPLETED`, `ON_HOLD`. Postęp to liczba
całkowita 0–100. Planowana inwestycja wymaga postępu 0, a zakończona 100.

Lista publiczna pokazuje kolejno: w realizacji, planowane, wstrzymane,
zakończone.

Nowa inwestycja jest **ukryta**, dopóki administrator jej nie opublikuje w
`/admin/inwestycje`. Ukryta daje 404. Administrator aktualizuje postęp ręcznie;
nie ma automatycznego pomiaru prac. Usuwania inwestycji nie ma.

Implementacja: [`internal/investments`](backend/internal/investments/),
[`investments.go`](backend/internal/app/investments.go),
[`public-investments.tsx`](frontend/components/public-investments.tsx),
[`admin-investments.tsx`](frontend/components/admin-investments.tsx).
Kontrakt szczegółowy: [`docs/INWESTYCJE_I_CZAT.md`](docs/INWESTYCJE_I_CZAT.md).

## 4. Druki, statut, regulaminy i pliki

`/druki` udostępnia formularze i wzory wniosków, a `/regulaminy` statut i
regulaminy. Każda pozycja pokazuje tytuł, przeznaczenie, kategorię, nazwę
pliku i rozmiar. Lista ma filtr kategorii i przyciski „Pobierz …”.

W `/admin/tresci` administrator:
- dodaje plik, wybierając sekcję (`DRUKI` albo `REGULAMINY`), kategorię (dowolny
  tekst), tytuł i przeznaczenie;
- zmienia metadane, a opcjonalnie podmienia plik;
- publikuje lub ukrywa pozycję;
- usuwa dokument.

| Zasada | Wartość |
| --- | --- |
| Dozwolone formaty | PDF, HTML, DOC, DOCX, ODT, TXT, RTF |
| Maksymalny rozmiar pliku | 10 MiB |
| Miejsce przechowywania | Kolumna `MEDIUMBLOB` tabeli `content_documents`, nie system plików |
| Kto pobiera | Każdy, ale tylko dokumenty opublikowane |
| Nagłówki pobrania | `Content-Disposition: attachment`, `Cache-Control: no-store` |

Typ pliku wykrywa serwer z zawartości (`http.DetectContentType`) w połączeniu z
rozszerzeniem. To nie jest pełna analiza pliku ani skan antywirusowy.
Migracja 012 dodaje 9 dokumentów demonstracyjnych w formacie HTML.

Implementacja: [`content.go`](backend/internal/app/content.go),
[`content-pages.tsx`](frontend/components/content-pages.tsx),
[`admin-content.tsx`](frontend/components/admin-content.tsx).

## 5. Czat mieszkańców

> ⚠️ **Stan w opisywanej wersji:** frontend czatu, logika bazy danych i
> migracja są w repozytorium. **Brakuje jednak handlerów HTTP**, przez co
> **backend nie kompiluje się** (szczegóły w [rozdz. 16.1](#161-błędy-blokujące-w1)).
> Opis poniżej przedstawia zachowanie zapisane w kodzie i kontrakcie API, a
> nie zachowanie zweryfikowane w działaniu.

`/czat` to jedna wspólna rozmowa aktywnych mieszkańców i administratorów.
Gość widzi zaproszenie do logowania.

- **Zapis i odświeżanie:** wiadomości zapisuje baza (`chat_messages`). Interfejs
  co 5 sekund dopytuje o nowe wiadomości (`after_id`), a starszą historię
  doczytuje na żądanie (`before_id`).
- **Autor:** jest pokazywany jako „Mieszkaniec #id” albo „Administrator”, bez
  adresu e-mail.
- **Treść:** 1–1000 znaków, bez znaków sterujących (poza nową linią i
  tabulatorem).
- **Antyspam:** najwyżej 10 wiadomości na 30 sekund na konto.
- **Moderacja:** w `/admin/czat` administrator ukrywa wiadomość. Rekord zostaje
  w bazie z czasem i autorem ukrycia (`hidden_at`, `hidden_by`). Interfejs
  usuwa ukryte wiadomości przy kolejnym odświeżeniu.

Czat działa przez odpytywanie HTTP. Nie używa WebSocketów, prywatnych rozmów,
pokoi ani załączników.

Implementacja: [`internal/chat/chat.go`](backend/internal/chat/chat.go),
[`resident-chat.tsx`](frontend/components/resident-chat.tsx),
[`admin-chat.tsx`](frontend/components/admin-chat.tsx),
[`014_chat.sql`](database/migrations/014_chat.sql),
kontrakt: [`docs/INWESTYCJE_I_CZAT.md`](docs/INWESTYCJE_I_CZAT.md).

## 6. E-mieszkaniec — wnioski i obsługa spraw

### 6.1. Złożenie wniosku

`/e-mieszkaniec` prowadzi do „Złóż wniosek” (`/wnioski/nowy`) i „Moje wnioski”
(`/wnioski`). Mieszkaniec wybiera rodzaj sprawy: ogólna, awaria lub naprawa,
remont lokalu, miejsce parkingowe. Następnie podaje temat (do 200 znaków) i
opis (do 5000 znaków). Opcjonalnie dołącza pliki.

| Zasada dla załączników | Wartość |
| --- | --- |
| Liczba | do 3 plików |
| Rozmiar | do 5 MiB na plik |
| Formaty | PDF, PNG, JPEG |
| Sprawdzenie zawartości | Rozszerzenie musi zgadzać się z zawartością. PDF musi mieć nagłówek `%PDF-` i znacznik `%%EOF`, a PNG i JPEG muszą dać się zdekodować |
| Nazwa pliku | Odrzucane są ścieżki, znaki sterujące i zarezerwowane nazwy Windows |

Wniosek, początkowy wpis historii i wszystkie pliki zapisują się **w jednej
transakcji**. Błąd dowolnego elementu wycofuje całość.

Mieszkaniec widzi tylko swoje wnioski. Właściciela wniosku i załącznika backend
sprawdza przy każdym odczycie: cudzy numer daje 404. Pobranie pliku ma nagłówki
`Cache-Control: private, no-store` i `X-Content-Type-Options: nosniff`.

### 6.2. Symulacja podpisu

Formularz ma wyraźnie oznaczone pole „Symulacja podpisu elektronicznego” z
informacją, że to nie jest prawdziwy podpis. Zaznaczenie zapisuje czas
symulacji (`signature_simulated_at`). Mechanizm nie uwierzytelnia w systemie
państwowym i nie podpisuje kryptograficznie treści ani plików.

### 6.3. Statusy i historia

| Stan | Znaczenie | Dozwolony kolejny krok (administrator) |
| --- | --- | --- |
| `submitted` | Wysłany | `in_progress` albo `rejected` |
| `in_progress` | W trakcie | `closed` albo `rejected` |
| `closed` | Zakończony | Stan końcowy |
| `rejected` | Odrzucony | Stan końcowy |

Administrator obsługuje wnioski w `/admin/wnioski` i `/admin/wnioski/{id}`.
Niedozwolone przejście (np. `submitted` → `closed`) daje HTTP 409
`invalid_status_transition`. Każda zmiana zapisuje się w
`request_status_history` (status, czas, kto zmienił) w tej samej transakcji
co zmiana statusu, z blokadą wiersza `SELECT ... FOR UPDATE`. Mieszkaniec widzi
status i historię w `/wnioski/{id}`.

Nie ma powiadomień e-mail, odpowiedzi mieszkańca, edycji ani usuwania
złożonego wniosku.

Implementacja: [`resident_requests.go`](backend/internal/app/resident_requests.go),
[`request_upload.go`](backend/internal/app/request_upload.go),
[`internal/requests`](backend/internal/requests/),
[`request-form.tsx`](frontend/components/request-form.tsx),
[`resident-requests.tsx`](frontend/components/resident-requests.tsx).

## 7. Kontakt i administracja

### 7.1. Kontakt

`/kontakt` zawiera formularz: imię i nazwisko (do 120 znaków), e-mail, temat
(do 200 znaków) i wiadomość (do 5000 znaków). Całe żądanie może mieć do 64 KiB.
Formularz nie wymaga konta. Poprawne wysłanie zapisuje rekord w
`contact_messages` (HTTP 201).

Administrator czyta wiadomości w `/admin/wiadomosci`: stronicowana lista z
filtrem nowe, obsłużone lub wszystkie, szczegóły i oznaczenie jako
obsłużonej (`handled_at`).

Formularz nie wysyła e-maili (brak SMTP). Wiadomość trafia wyłącznie do
skrzynki w aplikacji.

Implementacja: [`contact_messages.go`](backend/internal/app/contact_messages.go),
[`contact-form.tsx`](frontend/components/contact-form.tsx),
[`admin-messages.tsx`](frontend/components/admin-messages.tsx).

### 7.2. Panele administratora

| Adres | Zastosowanie |
| --- | --- |
| `/admin/wydarzenia` | Imprezy kulturalne |
| `/admin/ogloszenia` | Przetargi i wynajem |
| `/admin/inwestycje` | Inwestycje i ich publikacja |
| `/admin/tresci` | Struktura, historia, dokumenty (druki i regulaminy) |
| `/admin/uzytkownicy` | Akceptacja i odrzucanie rejestracji mieszkańców |
| `/admin/wnioski`, `/admin/wnioski/{id}` | Obsługa wniosków i zmiana statusów |
| `/admin/wiadomosci` | Skrzynka formularza kontaktowego |
| `/admin/czat` | Moderacja czatu (patrz rozdz. 5) |

Listy mają stronicowanie, a formularze stany oczekiwania i komunikaty błędów.
Backend niezależnie sprawdza rolę przy każdym żądaniu.

## 8. Architektura i technologie

### 8.1. Przepływ danych

```text
Przeglądarka ──► Next.js (http://localhost:3000)
                   │  strony React + proxy /api/*  (rewrites w next.config.ts)
                   ▼
                 Backend Go (http://127.0.0.1:8080)
                   │  routing, sesje, role, walidacja, transakcje
                   ▼
                 MySQL 8 / MariaDB (baza mirmilowo)
```

Przeglądarka komunikuje się tylko z Next.js. Żądania `/api/...` Next.js
przekazuje do Go. Przeglądarka pracuje więc w jednym originie i wysyła
ciasteczko sesji bez konfiguracji CORS. Trwałych danych nie przechowuje
`localStorage`.

Go używa standardowej biblioteki: `net/http` z routingiem po metodzie i
ścieżce, `database/sql` i sterownika MySQL. Nie potrzebuje frameworka, PHP ani
Apache. XAMPP może dostarczyć lokalną bazę MariaDB, ale nie zastępuje procesów
Go i Next.js.

### 8.2. Technologie i zależności

Wersje pochodzą z plików projektu (`go.mod`, `package.json`,
`package-lock.json`). Nie oznaczają „najnowszych dostępnych”.

| Technologia | Wersja | Do czego służy w projekcie |
| --- | --- | --- |
| **Go** | `1.26.0` | Backend HTTP, logika biznesowa, testy, narzędzia CLI. Wybrany za kompilację do jednego pliku, mocną bibliotekę standardową (`net/http`, `database/sql`) i wbudowane narzędzia testowe |
| **MySQL / MariaDB** | MySQL 8 lub MariaDB (weryfikacja: MariaDB 10.11.14) | Relacyjna baza z transakcjami InnoDB, kluczami obcymi i `CHECK` |
| **Next.js** | `16.4.6` | App Router: routing stron, renderowanie po stronie serwera i proxy `/api` do Go |
| **React / React DOM** | `19.3.1` | Komponenty interfejsu i stan formularzy |
| **TypeScript** | `5.9.3` | Typowanie frontendu, kontrola `tsc --noEmit` |
| **Bootstrap** | `5.3.8` | Siatka, nawigacja, formularze, responsywność |
| **CSS** | [`frontend/app/globals.css`](frontend/app/globals.css) | Własny wygląd: karty, kalendarz, kolory kategorii |
| **Node.js / npm** | min. `20.9.0` (weryfikacja: Node 22) | Uruchamianie i budowanie Next.js, testy Playwright |
| `github.com/go-sql-driver/mysql` | `v1.10.1` | Sterownik bazy dla `database/sql` |
| `golang.org/x/crypto` | `v0.58.0` | bcrypt do haseł |
| `golang.org/x/term` | `v0.47.0` | Ukryte wpisywanie hasła w `create-user` |
| `github.com/DATA-DOG/go-sqlmock` | `v1.5.2` | Atrapa bazy w testach jednostkowych |
| **Playwright** | `1.64.1` | Testy przeglądarkowe i HTTP (E2E) |

### 8.3. Organizacja kodu

| Katalog | Odpowiedzialność |
| --- | --- |
| `backend/cmd/server` | Start serwera HTTP, konfiguracja ze zmiennych, łagodne zamykanie (`SIGTERM`) |
| `backend/cmd/create-user` | Tworzenie konta (`admin` lub `mieszkaniec`) z konsoli |
| `backend/cmd` (`main.go`) | Konta demonstracyjne do bazy QA (hasło z `DEMO_PASSWORD`) |
| `backend/internal/app` | Routing, sesje, role, CSRF, handlery wszystkich modułów, logowanie żądań |
| `backend/internal/accounts` | Stałe ról i stanów kont, walidacja e-maila |
| `backend/internal/events` | Reguły, stronicowanie i repozytorium wydarzeń |
| `backend/internal/announcements` | Przetargi i wynajem: walidacja i repozytorium |
| `backend/internal/investments` | Inwestycje: walidacja i repozytorium |
| `backend/internal/requests` | Wnioski, statusy, historia, załączniki |
| `backend/internal/chat` | Repozytorium czatu i moderacja |
| `backend/internal/database` | Połączenie z bazą, UTC, pula połączeń |
| `frontend/app` | Trasy (strony) Next.js, layout, CSS |
| `frontend/components` | Widoki i formularze wszystkich ról |
| `frontend/lib` | Typy, klient API, daty, trasy menu |
| `frontend/tests` | Testy Playwright |
| `database` | `schema.sql`, `seed.sql`, migracje `001`–`014` |
| `docs` | Kontrakty API, wyniki prób, archiwum decyzji |

### 8.4. Konfiguracja

| Zmienna | Gdzie | Znaczenie / domyślna wartość |
| --- | --- | --- |
| `DB_ADDR` | Go | Adres bazy, `127.0.0.1:3306` |
| `DB_NAME` | Go | `mirmilowo` |
| `DB_USER` | Go | `root` |
| `DB_PASSWORD` | Go | Puste |
| `HTTP_ADDR` | Go | Adres nasłuchu, `127.0.0.1:8080` |
| `APP_ORIGIN` | Go | Dokładny origin frontendu, `http://localhost:3000`, bez końcowego `/` |
| `COOKIE_SECURE` | Go | `true` wymusza flagę `Secure`. HTTPS w `APP_ORIGIN` też ją włącza |
| `API_INTERNAL_URL` | Next.js | Adres backendu dla proxy, `http://127.0.0.1:8080`. Ustaw przed `npm run build` |

Go nie wczytuje pliku `.env` automatycznie. Zmienne ustawia się w procesie
(PowerShell: `$env:NAZWA = "..."`, Bash: `export NAZWA=...`). Do zwykłej pracy
konto bazy potrzebuje `SELECT`, `INSERT`, `UPDATE` i `DELETE`. Import schematu i
migracji wymaga uprawnień DDL.

## 9. Dane i integralność

| Tabela | Zawartość |
| --- | --- |
| `users` | E-mail (unikalny), skrót hasła, rola, stan konta |
| `sessions` | Skrót SHA-256 tokenu, użytkownik, termin wygaśnięcia |
| `cultural_events` | Wydarzenia i flaga publikacji |
| `announcements` | Przetargi i oferty wynajmu, status publikacji i postępowania |
| `announcement_documents` | Nazwane odnośniki do dokumentów przetargów |
| `investments` | Inwestycje, status, postęp, flaga publikacji (migracja 013) |
| `cooperative_structure`, `cooperative_history` | Treści stron Struktura i Historia |
| `content_documents` | Metadane i bajty dokumentów (druki, regulaminy) |
| `contact_messages` | Skrzynka formularza kontaktowego |
| `resident_requests` | Wnioski mieszkańców i czas symulowanego podpisu |
| `request_status_history` | Historia statusów wniosku |
| `request_attachments` | Prywatne załączniki wniosków (`MEDIUMBLOB`) |
| `chat_messages` | Wiadomości czatu i dane moderacji (migracja 014) |

**Silnik i powiązania.** Tabele używają InnoDB, `utf8mb4` i
`utf8mb4_unicode_ci`. Klucze obce łączą sesje i wnioski z użytkownikiem oraz
historię i załączniki z wnioskiem. Usunięcie wniosku kasuje kaskadowo jego
historię i pliki. `chat_messages` nie ma kluczy obcych do `users`, co zaznaczono
w komentarzu migracji.

**Warunki `CHECK`** obejmują między innymi:
- kolejność dat wydarzeń i inwestycji;
- zakres postępu 0–100;
- nieujemny budżet;
- spójność pól przetargu i wynajmu;
- zgodność deklarowanego rozmiaru pliku z faktycznym rozmiarem bajtów.

Nie wszystkie reguły biznesowe są powielone w SQL. Przejścia statusów, prawa
dostępu i typy plików sprawdza aplikacja.

**Połączenie z bazą.** Sterownik ustawia `time_zone='+00:00'` i `parseTime`.
Wszystkie daty w bazie są w UTC. Pula ma najwyżej 10 połączeń otwartych i 10
bezczynnych, każde żyje do 3 minut. Zapytania mają limity czasu (zwykle 5 s, a
połączenie z bazą 5 s). Szczegóły:
[`schema.sql`](database/schema.sql), [`database.go`](backend/internal/database/database.go).

## 10. API

### 10.1. Konwencje i błędy

- Dane przesyła się jako JSON, poza wysyłaniem plików (`multipart/form-data`)
  i pobieraniem plików.
- **Każda operacja zmieniająca dane** wymaga nagłówka `Origin` równego
  `APP_ORIGIN` (ochrona CSRF) oraz właściwego `Content-Type`. Brak lub
  niezgodność daje 403 albo 415.
- Dekoder JSON przyjmuje dokładnie jeden obiekt. Odrzuca nieznane pola i
  powtórzone nazwy pól (także różniące się wielkością liter).
- Identyfikatory są dodatnimi liczbami całkowitymi. Daty JSON mają format
  RFC 3339 w UTC.
- Listy zwracają `{items, pagination: {page, limit, has_more}}`. Domyślnie
  `page=1` i `limit=20`, maksimum 50.
- Błąd ma postać `{error}`, opcjonalnie z `code` (np. `account_pending`) i
  `fields` (błędy poszczególnych pól).

Kody odpowiedzi:

| Kod | Znaczenie |
| --- | --- |
| 400 | Niepoprawne dane |
| 401 | Brak sesji |
| 403 | Rola, stan konta lub origin |
| 404 | Brak dostępnego zasobu |
| 409 | Konflikt stanu albo zajęty e-mail lub adres |
| 413 | Za duże dane |
| 415 | Zły format |
| 503 | Błąd bazy. Szczegół SQL trafia tylko do logu serwera z `request_id` |

Pełny kontrakt pól: [`docs/API.md`](docs/API.md),
[`docs/INWESTYCJE_I_CZAT.md`](docs/INWESTYCJE_I_CZAT.md). Routing:
[`app.go`](backend/internal/app/app.go).

### 10.2. Sesje i konta

| Metoda i adres | Dostęp / działanie |
| --- | --- |
| `GET /api/health` | Publiczny. Sprawdza połączenie z bazą |
| `GET /api/auth/me` | Użytkownik sesji albo `{"user": null}` |
| `POST /api/auth/register` | Publiczny. Tworzy oczekującego mieszkańca |
| `POST /api/auth/login` | Publiczny. Hasło, stan konta, nowa sesja |
| `POST /api/auth/logout` | Kończy bieżącą sesję |
| `GET /api/admin/users` | Admin. Lista mieszkańców, `status=pending\|active\|rejected\|all` |
| `PATCH /api/admin/users/{id}/status` | Admin. `{"status":"active"\|"rejected"}` dla konta oczekującego |

### 10.3. Wydarzenia, ogłoszenia, inwestycje i kalendarz

| Metoda i adres | Dostęp / działanie |
| --- | --- |
| `GET /api/events`, `GET /api/events/{id}` | Publiczne. `period=upcoming\|past`, stronicowanie |
| `GET /api/admin/events`, `GET /api/admin/events/{id}` | Admin. Także nieopublikowane |
| `POST /api/admin/events` | Admin. Utworzenie |
| `PUT /api/admin/events/{id}` | Admin. Pełna edycja z `is_published` |
| `DELETE /api/admin/events/{id}` | Admin. Usunięcie |
| `GET /api/announcements` | Publiczne. `type`, filtry przetargu lub wynajmu, stronicowanie |
| `GET /api/announcements/{slug}`, `GET /api/announcements/id/{id}` | Publiczne. Szczegóły opublikowanego |
| `GET /api/announcements/id/{id}/documents/{document_id}` | Publiczne. Dokument opublikowanego przetargu |
| `GET /api/admin/announcements`, `GET /api/admin/announcements/{id}` | Admin |
| `POST /api/admin/announcements` | Admin. Utworzenie szkicu |
| `PUT /api/admin/announcements/{id}` | Admin. Pełna edycja |
| `PATCH /api/admin/announcements/{id}/publication` | Admin. `{"published": bool}` |
| `GET /api/investments`, `GET /api/investments/{id}` | Publiczne. Tylko opublikowane, filtr `status` |
| `GET /api/admin/investments`, `GET /api/admin/investments/{id}` | Admin |
| `POST /api/admin/investments`, `PUT /api/admin/investments/{id}` | Admin. Utworzenie (ukryte) i edycja |
| `PATCH /api/admin/investments/{id}/publication` | Admin. `{"published": bool}` |
| `GET /api/calendar/announcement-deadlines?from=&to=` | Publiczne. Terminy przetargów |

### 10.4. Treści, dokumenty i kontakt

| Metoda i adres | Dostęp / działanie |
| --- | --- |
| `GET /api/content/structure`, `GET /api/content/history` | Publiczne |
| `PUT /api/admin/content/structure`, `PUT /api/admin/content/history` | Admin. Zapis całej listy |
| `GET /api/content/documents?section=druki\|regulaminy` | Publiczne. Opublikowane, kategorie |
| `GET /api/content/documents/{id}/download` | Publiczne. Plik opublikowanego dokumentu |
| `GET /api/admin/content/documents?section=` | Admin. Wszystkie, filtry |
| `POST /api/admin/content/documents` | Admin. Multipart: metadane i plik |
| `PUT /api/admin/content/documents/{id}` | Admin. Metadane i opcjonalnie nowy plik |
| `PATCH /api/admin/content/documents/{id}/publication` | Admin |
| `DELETE /api/admin/content/documents/{id}` | Admin. Usunięcie |
| `POST /api/contact` | Publiczny. Wiadomość do skrzynki |
| `GET /api/admin/messages`, `GET /api/admin/messages/{id}` | Admin. `status=new\|handled\|all` |
| `PATCH /api/admin/messages/{id}/status` | Admin. `{"status":"handled"}` |

### 10.5. Wnioski i czat

| Metoda i adres | Dostęp / działanie |
| --- | --- |
| `POST /api/resident/requests` | Mieszkaniec. Multipart: część `request` (JSON) i do 3 części `attachments` |
| `GET /api/resident/requests`, `GET /api/resident/requests/{id}` | Mieszkaniec. Tylko własne, szczegóły z historią i plikami |
| `GET /api/admin/requests`, `GET /api/admin/requests/{id}` | Admin. Wszystkie |
| `PATCH /api/admin/requests/{id}/status` | Admin. `{"status":"in_progress"\|"closed"\|"rejected"}` |
| `GET /api/requests/{id}/attachments/{attachment_id}` | Właściciel lub admin |
| `GET /api/chat/messages`, `POST /api/chat/messages` | Mieszkaniec lub admin. ⚠️ Zarejestrowane w routingu, handler nie istnieje (rozdz. 16) |
| `GET /api/admin/chat/messages`, `PATCH /api/admin/chat/messages/{id}/visibility` | Admin. ⚠️ jw. |

## 11. Walidacja, bezpieczeństwo i diagnostyka

| Obszar | Mechanizm |
| --- | --- |
| SQL injection | Wyłącznie zapytania parametryzowane (`?`). Limity czasu zapytań. Transakcje dla operacji złożonych |
| Hasła | bcrypt, koszt 12, długość 12–72 bajty. Atrapa skrótu dla nieistniejących kont |
| Sesje | Losowy token 32 B, w bazie tylko SHA-256. Ważność 8 h. Stan konta sprawdzany przy każdym żądaniu |
| CSRF | Dokładny `Origin` przy każdej zmianie. Wymagany `Content-Type`. Ciasteczko `SameSite=Lax` |
| XSS | Treści renderowane przez React jako tekst. Brak wstawiania surowego HTML z danych |
| Dostęp do danych | `RequireRole` na każdej trasie prywatnej. Własność wniosku i pliku sprawdzana w zapytaniu SQL |
| Wejście | Ścisły dekoder JSON, limity rozmiaru (`MaxBytesReader`), limity długości pól |
| Pliki | Biała lista typów, zgodność rozszerzenia z zawartością, limity rozmiaru. Bajty w bazie, nie na dysku. `nosniff`, `attachment` |
| Antyspam | Czat: 10 wiadomości / 30 s na konto |
| Diagnostyka | Każde żądanie dostaje `X-Request-ID`. Log zawiera metodę, ścieżkę, status i czas, bez query stringa, ciasteczek i treści formularzy. Błąd bazy trafia do logu z tym samym ID |
| Serwer HTTP | Limity czasu: nagłówki 5 s, odczyt 10 s, zapis 15 s, bezczynność 60 s |

**Czego nie ma:** limitu prób logowania (brute force) ani limitu formularza
kontaktowego i rejestracji. README zaleca ograniczanie prób na reverse proxy
przed publicznym wdrożeniem. Obecność mechanizmu nie dowodzi braku wszystkich
możliwych podatności. Zakres wykonanych prób opisuje
[`docs/WYNIKI.md`](docs/WYNIKI.md).

## 12. Instalacja i migracja

Pełne polecenia dla Windows (PowerShell) i Linux/macOS (Bash) są w
[`README.md`](README.md). Poniżej kolejność, którą sprawdzono na pustej bazie
MariaDB 10.11.

### 12.1. Świeża instalacja bazy

```sql
CREATE DATABASE mirmilowo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mirmilowo;
SOURCE database/schema.sql;
SOURCE database/seed.sql;
SOURCE database/migrations/012_content_management.sql;
SOURCE database/migrations/013_investments_publication.sql;
SOURCE database/migrations/014_chat.sql;
```

**Dlaczego migracje 012–014 przy świeżej instalacji:**
- `schema.sql` nie zawiera kolumny `investments.is_published` ani tabeli
  `chat_messages`. Bez migracji 013 lista inwestycji kończy się błędem 503
  (`Unknown column 'is_published'`, patrz [WYNIKI.md, D2](docs/WYNIKI.md#d2-inwestycje-zwracają-503-po-instalacji-z-schemasql)).
- Migracja 012 dodaje dane demonstracyjne struktury, historii i dokumentów.
  `seed.sql` zawiera tylko wydarzenia i ogłoszenia.

**Kodowanie znaków.** Plik 012 nie ustawia `SET NAMES utf8mb4`. Jeśli klient
MySQL ma domyślnie `latin1`, polskie znaki zapiszą się błędnie (np. „WzÃ³r”
zamiast „Wzór”). Uruchamiaj klienta z `--default-character-set=utf8mb4`.
W phpMyAdmin wybierz kodowanie UTF-8 przy imporcie.

Konta tworzy się osobno: `go run ./cmd/create-user -email ... -role admin`.
Seed nie zawiera haseł.

### 12.2. Aktualizacja istniejącej bazy

Zrób kopię bazy, zatrzymaj backend i wykonaj brakujące migracje z
`database/migrations/` **rosnąco według numeru**: 001–007, 010–014. Numerów 008
i 009 nie ma w repozytorium. `CREATE TABLE IF NOT EXISTS` nie zmienia
istniejących tabel. Zmiany struktury wymagają migracji `ALTER`.

### 12.3. Uruchomienie

1. Backend: w `backend` ustaw zmienne z rozdz. 8.4 i uruchom
   `go run ./cmd/server`. Sprawdź `GET /api/health` → `{"ok":true}`.
2. Frontend: w `frontend` uruchom `npm ci`, potem `npm run dev` (albo
   `npm run build` i `npm start`).
3. Otwórz `http://localhost:3000`. Host musi być dokładnie taki jak w
   `APP_ORIGIN`: `localhost` i `127.0.0.1` to różne originy.

> ⚠️ W opisywanej wersji krok 1 kończy się błędem kompilacji (rozdz. 16.1).

## 13. Analiza dynamiczna (W5, punkty 2–7 sylabusa)

Opis funkcji nie zastępuje testów. Wszystkie wyniki, polecenia i środowisko
prób są w [`docs/WYNIKI.md`](docs/WYNIKI.md). Poniżej podsumowanie.

| Punkt | Co zrobiono | Wynik (14.12.2026) |
| --- | --- | --- |
| **S2 Testy jednostkowe** | `go test ./...` z `go-sqlmock`: walidacja wydarzeń, inwestycji i ogłoszeń, reguły kont, przejścia statusów wniosków, wykrywanie typów plików, ścisły JSON, stronicowanie, sesje, CSRF, błędy SQL | **131 przypadków przechodzi, 0 błędów.** Pokrycie instrukcji 37,7% (najwyżej `events` 74,2%, najniżej `chat` 13,5% i `requests` 13,6%). Wymaga tymczasowej poprawki kompilacji czatu (rozdz. 16.1) |
| **S3 Testy integracyjne** | Backend Go z prawdziwą bazą MariaDB po świeżej instalacji. Skrypt [`docs/wyniki/smoke-api.sh`](docs/wyniki/smoke-api.sh) sprawdza przepływ rejestracja → akceptacja → logowanie → wniosek z plikiem → zmiana statusu, oraz uprawnienia i CSRF | **24/24 zgodne z oczekiwaniami** |
| **S4 Testy funkcjonalne** | Playwright na pełnym stosie (Next.js → Go → MariaDB): scenariusze użytkownika w przeglądarce i przez HTTP, 46 testów w 8 plikach | **42 z 46 przechodzi** (po uruchomieniu z drugim kontem mieszkańca i osobnym powtórzeniu jednego niestabilnego testu). 4 stałe niepowodzenia: 2 × brak handlerów czatu, 2 × błąd w samym teście (zbyt ogólny lokator, brak czekania na dane) |
| **S5 Wydajność** | Własny generator obciążenia ([`docs/wyniki/loadgen`](docs/wyniki/loadgen/main.go)), 3000 żądań GET na endpoint, 20 i 100 równoległych klientów | Przy 20 klientach: 4,2–8,2 tys. żądań/s, p95 ≤ 8,3 ms, 0 błędów. Przy 100 klientach p95 rośnie z 5 do 52 ms (hipoteza: kolejka do puli 10 połączeń) |
| **S6 Debugowanie** | Odtworzenie, logi z `request_id`, przyczyna, poprawka lub obejście, sprawdzenie | 4 udokumentowane przypadki: kompilacja czatu, 503 inwestycji, zepsute polskie znaki, 2 błędy testów E2E |
| **S7 Narzędzia** | `go test`, `-race`, `-cover`, `go vet`, `sqlmock`, `tsc`, Playwright, `curl`, generator obciążenia, logi z `X-Request-ID` | Opis doboru i podział na użyte i proponowane w WYNIKI.md, rozdz. S7 |

Podstawowe polecenia:

```bash
cd backend
go test ./...
go test -race ./...
go test -coverprofile=cover.out ./... && go tool cover -func=cover.out
go vet ./...
```

```bash
cd frontend
npm ci
npm run typecheck
npm run build
npm run test:e2e -- --trace off
```

## 14. Scenariusz demonstracji

1. Zaimportuj bazę wg rozdz. 12.1, utwórz administratora, uruchom Go i Next.js.
   Sprawdź `/api/health` przez frontend.
2. Jako gość obejrzyj strukturę, historię, imprezy, przetargi, wynajem,
   inwestycje i kalendarz. Pobierz dokument z `/druki` i wyślij wiadomość
   kontaktową.
3. Zarejestruj mieszkańca. Pokaż odmowę logowania przed akceptacją („Konto
   oczekuje na zatwierdzenie”).
4. Jako administrator zatwierdź konto w `/admin/uzytkownicy`. Utwórz szkic
   przetargu i pokaż, że publicznie daje 404. Opublikuj go, potem pokaż termin
   w kalendarzu i ukryj przetarg.
5. Jako mieszkaniec złóż wniosek z plikiem PDF i symulacją podpisu.
6. Jako administrator zmień status na „w trakcie”, a potem na „zakończony”.
   Pokaż odrzucenie niedozwolonego przejścia. Mieszkaniec odczytuje historię.
7. Odczytaj wiadomość kontaktową w `/admin/wiadomosci` i oznacz ją jako
   obsłużoną. Pokaż odmowę wejścia mieszkańca do API administratora (403).
8. Zrestartuj backend bez czyszczenia bazy i pokaż, że sesja i dane przetrwały.
9. Przedstaw raport testów z `docs/WYNIKI.md`.

To instrukcja pokazu, nie deklaracja wykonania. Czat można pokazać dopiero po
naprawie z rozdz. 16.1.

## 15. Granice demonstracji i utrzymanie

- Podpis jest symulowany, bez uwierzytelnienia państwowego i skutków prawnych.
- Kontakt zapisuje wiadomości w aplikacji. Brak SMTP, powiadomień e-mail,
  weryfikacji e-maila i odzyskiwania hasła.
- Konto zatwierdza administrator. Aplikacja nie weryfikuje, czy osoba mieszka
  na osiedlu.
- Brak zmiany hasła przez użytkownika, blokowania kont i zmiany ról w panelu.
- Przetargi i wynajem publikują informacje. Nie prowadzą aukcji, rezerwacji ani
  płatności.
- Złożonego wniosku nie można edytować ani usunąć z interfejsu.
- Kontrola plików ma opisany zakres. Pełna analiza plików i antywirus nie są
  częścią wydania.
- Konfiguracja służy lokalnemu pokazowi i testom. Publiczna usługa wymagałaby
  HTTPS, limitu prób logowania, kopii zapasowych, monitoringu i konta bazy z
  ograniczonymi uprawnieniami.

**Rozwiązywanie problemów.**
- **503:** sprawdź bazę, konfigurację i wykonanie wszystkich migracji.
  Nagłówek `X-Request-ID` z odpowiedzi łączy ją z wpisem w logu Go.
- **403 po zmianie adresu przeglądarki:** sprawdź `APP_ORIGIN`.
- **Wygasłe sesje:** usuwaj je okresowo poleceniem
  `DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP();`.

**Kopie zapasowe.** Kopia musi obejmować całą bazę, bo przechowuje także bajty
dokumentów i załączników. Sam katalog kodu nie zachowuje wniosków, sesji ani
plików.

## 16. Znane problemy i rozbieżności

### 16.1. Błędy blokujące W1

| # | Problem | Skutek | Dowód | Co zrobić |
| --- | --- | --- | --- | --- |
| B1 | Plik `backend/internal/app/chat.go` jest kopią `backend/internal/chat/chat.go` (`package chat` w katalogu pakietu `app`). Brakuje handlerów `listChatMessages`, `createChatMessage`, `listAdminChatMessages` i `setChatMessageVisibility` (commity `a0b478c`, `5f40fb7`, `67b32e8`) | **`go build` i `go test` dla backendu kończą się błędem.** Backend się nie uruchomi | [WYNIKI.md, D1](docs/WYNIKI.md#d1-backend-nie-kompiluje-się) | Zespół backendu musi dopisać handlery czatu w pakiecie `app` zgodnie z [`docs/INWESTYCJE_I_CZAT.md`](docs/INWESTYCJE_I_CZAT.md) i usunąć błędną kopię |
| B2 | `schema.sql` nie zawiera zmian z migracji 013 i 014 | Instalacja wg samego `schema.sql` daje 503 dla inwestycji i brak tabeli czatu | [WYNIKI.md, D2](docs/WYNIKI.md#d2-inwestycje-zwracają-503-po-instalacji-z-schemasql) | Obejście w rozdz. 12.1. Docelowo uzupełnić `schema.sql` |
| B3 | Migracja 012 nie ustawia `SET NAMES utf8mb4` | Zepsute polskie znaki w dokumentach przy kliencie `latin1` | [WYNIKI.md, D3](docs/WYNIKI.md#d3-zepsute-polskie-znaki-w-dokumentach) | Obejście w rozdz. 12.1. Docelowo dodać `SET NAMES utf8mb4;` na początku pliku |

### 16.2. Drobne usterki

- `GET /api/content/documents/{id}/download` sprawdza rolę admina przez
  `AuthenticatedUser`. Trasa nie przechodzi jednak przez `RequireRole`, więc
  kontekst użytkownika jest zawsze pusty i administrator nie pobierze
  **nieopublikowanego** dokumentu. Publiczne pobieranie działa poprawnie.
- Pliki w `frontend/public/dokumenty/*.html` nie są używane przez kod. Dokumenty
  są serwowane z bazy.
- Strona `/ogloszenia` przekierowuje do panelu administratora
  `/admin/ogloszenia`, także gościa.

### 16.3. Rozbieżności względem wzoru dokumentacji (`dok_wzor.pdf`)

Wzór opisuje szerszą wersję portalu. Poniższe elementy wzoru **nie istnieją**
w opisywanym kodzie i nie zostały opisane jako działające:

| Wzór | Opisywany kod |
| --- | --- |
| Hasła Argon2id z migracją z bcrypt | Tylko bcrypt |
| Stan konta `blocked`, zmiana roli, tworzenie kont w panelu | Tylko `pending` / `active` / `rejected` i decyzja o oczekującym koncie |
| Zmiana własnego hasła (`/mieszkaniec`, `/api/account/password`) | Brak |
| Nazwa wyświetlana i adres lokalu przy rejestracji | Tylko e-mail i hasło |
| Wspólna tabela `portal_content` (aktualności, oferty, inwestycje, terminy) i `/aktualnosci` | Osobne tabele `announcements` i `investments`. Brak modułu aktualności |
| Ręczne terminy kalendarza (`deadline`), kategorie sprawy pilne, wnioski, ankiety | Tylko imprezy i terminy przetargów |
| `portal_pages`, edycja strony Kontakt, `/admin/strony` | `cooperative_structure` i `cooperative_history`, edycja w `/admin/tresci`. Kontakt bez edycji |
| Dokumenty z widocznością `resident` (tylko dla mieszkańców) | Tylko flaga publikacji, wszystkie opublikowane są publiczne |
| Wnioski `/api/applications`: `draft`, `needs_info`, podpis SHA-256 treści, odpowiedź mieszkańca | `/api/resident/requests`: `submitted` → `in_progress` → `closed`/`rejected`. Podpis to znacznik czasu |
| Notatki administratora w skrzynce kontaktowej, statusy `new`/`read`/`closed`, limit 5 wiadomości / 10 min | Statusy `new`/`handled`, brak notatek i limitu |
| Limity logowania, rejestracji, zmiany hasła (`account_rate_windows`, `contact_limits`) | Brak. Jedyny limit dotyczy czatu |
| Usuwanie własnych wiadomości czatu, limit 2000 znaków | Tylko moderacyjne ukrywanie, limit 1000 znaków |
| Katalog `qa/`, Docker Compose, `docs/WYNIKI.md` z poprzednich wydań | Brak `qa/` i Compose. `docs/WYNIKI.md` utworzono dla tej wersji |

Decyzja, czy te funkcje mają zostać zaimplementowane, należy do zespołu
programistów i lidera projektu.
