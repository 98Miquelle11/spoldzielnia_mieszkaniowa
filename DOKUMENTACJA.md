# Spółdzielnia Mieszkaniowa „Mirmiłowo” — dokumentacja projektu

**Nazwa projektu:** Spółdzielnia Mieszkaniowa „Mirmiłowo”  

**Repozytorium:** `spoldzielnia_mieszkaniowa`  

**Rodzaj:** Aplikacja internetowa dla współdzielni mieszkaniowej 

**Środowisko docelowe:** lokalne środowisko deweloperskie — backend Go, frontend Next.js oraz MySQL/MariaDB 

**Technologie:** Go 1.26+, Next.js, React, TypeScript, Node.js 20.9+, MySQL 8 / MariaDB

**Zespół:** 12 osób  

**Stan projektu:** etapy 1, 2 i 4 wykonane; etapy 3, 9, 11 i 12 w dużej części wykonane; etapy 5–8 i 10 w trakcie lub planowane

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
| 5 | Ogłoszenia: Przetargi | Planowany |
| 6 | Ogłoszenia: Wynajem | Planowany |
| 7 | Kalendarz wydarzeń i terminów | Planowany |
| 8 | Inwestycje | Planowany |
| 9 | Strefa mieszkańca: Druki i wnioski, Statut i regulaminy | **wykonany** - 9 dokumentów demonstracyjnych do otwarcia i pobrania. |
| 10 | Czat mieszkańców | Planowany |
| 11 | E-mieszkaniec | Planowany |
| 12 | Kontakt, integracja oraz testy końcowe | **częściowo wykonany**: dodano formularz kontaktowy zapisujący wiadomości w bazie oraz testy Playwright. |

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
- testy przeglądarkowe Playwright w katalogu `frontend/tests/`.

**Ograniczenie zakresu:** pozostałe moduły opisane w dokumentacji nadal są planowane. Czat, wnioski, kalendarz i inne funkcjonalności wymagają dalszej implementacji.
**Aktualizacja:** wnioski są już zaimplementowane. Do wykonania pozostają czat, kalendarz, inwestycje (API i widoki) oraz listy przetargów i wynajmu.

## 3. Funkcjonalności aplikacji — obecnie i docelowo

Punkty 3.1–3.10 odpowiadają funkcjonalnościom F2–F11 z legendy wymagań. Konta i role (F1) opisuje rozdział 4. Uprawnienia do wszystkich operacji sprawdza backend Go (`RequireRole`), a nie tylko ukrywanie pozycji menu.

### 3.1. Strona główna i nawigacja (F2)

**Obecnie:**

- Strona `/` zawiera nagłówek powitalny z przyciskami „Imprezy kulturalne” i „Kontakt” oraz sześć kafelków: Ogłoszenia, Kalendarz, Inwestycje, Strefa mieszkańca, E-mieszkaniec i Kontakt. Kafelki prowadzą do odpowiednich sekcji.
- Menu główne zawiera grupy: Spółdzielnia (Struktura, Historia), Ogłoszenia (Imprezy kulturalne, Przetargi, Wynajem, Kalendarz), Inwestycje, Strefa mieszkańca (Druki i wnioski, Statut i regulaminy, Czat mieszkańców), E-mieszkaniec, Kontakt oraz Logowanie.
- Po zalogowaniu administratora w menu pojawiają się: Panel wydarzeń, Użytkownicy, Panel ogłoszeń, Panel treści oraz lista „Obsługa mieszkańców” (Wnioski, Wiadomości kontaktowe). Panele `/admin/inwestycje` i `/admin/czat` są dostępne pod swoim adresem, ale nie mają odnośnika w menu.
- Zalogowany użytkownik widzi przycisk wylogowania zamiast „Zaloguj”.
- Układ oparty na Bootstrap dopasowuje się do szerokości ekranu. Na małych ekranach menu jest zwijane.
- Adresy dawnej wersji PHP, np. `/index.php?page=...`, są przekierowywane do nowych stron. Nieistniejący adres wyświetla stronę 404.

**Docelowo:** strona główna ma pokazywać bieżące treści (najbliższe wydarzenia, ważne terminy, ostatnie ogłoszenia) zamiast wyłącznie statycznych kafelków.

### 3.2. Struktura i Historia (F3)

**Obecnie:**

- `/struktura` wyświetla organy fikcyjnej spółdzielni: organ, stanowisko i zakres kompetencji (walne zgromadzenie, zarząd, rada nadzorcza, administracja).
- `/historia` wyświetla chronologię osiedla Mirmiłowo: rok, tytuł i opis wydarzenia.
- Treści są zapisane w bazie (tabele `cooperative_structure` i `cooperative_history`), a dane demonstracyjne dodaje import bazy.
- Administrator edytuje obie listy w `/admin/tresci`: dodaje, zmienia i usuwa wpisy oraz ustala ich kolejność. Zapis zastępuje całą listę.
- Treść jest wyświetlana jako zwykły tekst, bez wykonywania HTML.

**Docelowo:** zakres jest zrealizowany. Do uzupełnienia pozostaje ewentualne rozbudowanie treści demonstracyjnych.

### 3.3. Imprezy kulturalne (F4)

**Obecnie:**

- `/imprezy` pokazuje opublikowane wydarzenia z przełącznikiem „Nadchodzące” / „Archiwalne”, po 20 na stronę. Szczegóły wydarzenia są pod `/imprezy/{id}`.
- Wydarzenie ma tytuł, opis, miejsce, datę rozpoczęcia i zakończenia. Zakończenie nie może być wcześniejsze niż rozpoczęcie.
- Daty są zapisywane w UTC i wyświetlane w strefie czasowej `Europe/Warsaw`.
- Lista obsługuje stan ładowania, pustą listę i błąd pobierania danych.
- Administrator w `/admin/wydarzenia` widzi wszystkie wydarzenia, także nieopublikowane. Może je dodawać, edytować, publikować, ukrywać i usuwać (z potwierdzeniem).

**Docelowo:** zakres jest zrealizowany.

### 3.4. Przetargi i Wynajem (F5)

**Obecnie:**

- `/przetargi` i `/wynajem` pokazują listy opublikowanych ogłoszeń ze stronicowaniem i filtrami. Wybrane filtry są zapisywane w adresie strony, więc można przesłać link do przefiltrowanej listy.
- Szczegóły ogłoszenia są pod `/ogloszenia/{slug}` oraz `/ogloszenia/id/{id}`.
- **Przetarg** zawiera opis, termin składania ofert, status postępowania (ogłoszony, w toku, ocena ofert, zamknięty, unieważniony) oraz do 10 nazwanych dokumentów do pobrania. Filtry: status postępowania oraz termin aktywny lub miniony.
- **Wynajem** zawiera opis lokalu, dane kontaktowe, rodzaj (lokal, miejsce parkingowe, pomieszczenie), powierzchnię w m², cenę w zł miesięcznie i dostępność (dostępny, zarezerwowany, wynajęty). Filtry: rodzaj, zakres powierzchni, zakres ceny i dostępność.
- Administrator w `/admin/ogloszenia` tworzy ogłoszenie jako szkic, edytuje je, publikuje i ukrywa. Szkic i ogłoszenie ukryte nie są dostępne publicznie, także pod bezpośrednim adresem.
- Dokument przetargu można pobrać tylko wtedy, gdy przetarg jest opublikowany.

**Ograniczenia:** moduł publikuje informacje. Nie przyjmuje ofert przetargowych, nie prowadzi rezerwacji ani płatności za wynajem. Nie ma usuwania ogłoszeń z panelu.

**Docelowo:** zakres jest zrealizowany.

### 3.5. Kalendarz i terminy (F6)

**Obecnie:**

- `/kalendarz` wyświetla siatkę miesiąca z przełączaniem miesięcy („Poprzedni”, „Następny”), filtrem kategorii i kolorowymi oznaczeniami kategorii.
- Kalendarz łączy dwa źródła:
  - **Imprezy kulturalne** — opublikowane wydarzenia z modułu 3.3;
  - **Terminy przetargów** — terminy składania ofert z opublikowanych przetargów z modułu 3.4.
- Kliknięcie wpisu prowadzi do szczegółów wydarzenia albo przetargu.
- Terminy są wyświetlane w strefie `Europe/Warsaw`.

**Docelowo:**

- ręczne dodawanie przez administratora ważnych terminów, spraw pilnych oraz terminów wniosków i ankiet;
- osobne kategorie i kolory dla tych terminów oraz pełna legenda.

Tych funkcji nie ma w obecnym kodzie.

### 3.6. Inwestycje (F7)

**Obecnie:**

- `/inwestycje` pokazuje opublikowane inwestycje osiedla z postępem prac. Szczegóły są pod `/inwestycje/{id}`.
- Inwestycja zawiera tytuł, opis, budżet, daty rozpoczęcia i zakończenia, wykonawcę, galerię (do 20 adresów zdjęć), status oraz postęp w procentach.
- Statusy: planowana, w realizacji, zakończona, wstrzymana. Planowana inwestycja ma postęp 0%, a zakończona 100%.
- Lista publiczna pokazuje kolejno: w realizacji, planowane, wstrzymane, zakończone. Można filtrować po statusie.
- Administrator w `/admin/inwestycje` dodaje i edytuje inwestycje oraz aktualizuje postęp. Nowa inwestycja jest ukryta, dopóki administrator jej nie opublikuje.

**Ograniczenia:** postęp aktualizuje administrator ręcznie. Nie ma usuwania inwestycji z panelu.

**Docelowo:** zakres jest zrealizowany.

### 3.7. Druki i wnioski, statut i regulaminy (F8)

**Obecnie:**

- `/druki` udostępnia formularze i wzory wniosków, a `/regulaminy` statut i regulaminy.
- Każda pozycja pokazuje nazwę dokumentu, kategorię, przeznaczenie i format. Listę można filtrować po kategorii i wyszukiwać.
- Przycisk „Pobierz” pobiera plik. Dla plików PDF, HTML i TXT dostępny jest też przycisk „Otwórz”, który wyświetla dokument w przeglądarce.
- Dokumenty są przechowywane w bazie danych. Import bazy dodaje dokumenty demonstracyjne.
- Administrator w `/admin/tresci` dodaje dokumenty (PDF, HTML, DOC, DOCX, ODT, TXT, RTF, do 10 MiB), zmienia ich opis lub plik, publikuje, ukrywa i usuwa. Goście i mieszkańcy widzą tylko dokumenty opublikowane.

**Docelowo:** dokumenty widoczne wyłącznie dla zalogowanych mieszkańców (np. druki wewnętrzne). Obecnie każdy opublikowany dokument jest publiczny.

### 3.8. Czat mieszkańców i moderacja (F9)

**Obecnie:**

- `/czat` to jedna wspólna rozmowa zalogowanych, aktywnych mieszkańców i administratorów. Gość widzi zaproszenie do logowania.
- Wiadomości są zapisywane w bazie. Interfejs co 5 sekund pobiera nowe wiadomości, a starszą historię doczytuje na żądanie.
- Autor jest pokazywany jako „Mieszkaniec #numer” albo „Administrator”, bez adresu e-mail. Własne wiadomości są oznaczone dopiskiem „(Ty)”.
- Wiadomość ma od 1 do 1000 znaków. Jedno konto może wysłać najwyżej 10 wiadomości w ciągu 30 sekund. Po przekroczeniu limitu pojawia się komunikat o odczekaniu.
- Administrator w `/admin/czat` widzi wszystkie wiadomości wraz z e-mailem autora. Może wiadomość ukryć albo przywrócić. Ukryta wiadomość znika u mieszkańców przy kolejnym odświeżeniu, ale pozostaje w bazie z informacją, kto i kiedy ją ukrył.

**Ograniczenia:** czat działa przez cykliczne odpytywanie serwera. Nie ma rozmów prywatnych, pokoi ani załączników.

**Docelowo:** możliwość usuwania własnych wiadomości przez autora.

### 3.9. E-mieszkaniec (F10)

**Obecnie:**

- `/e-mieszkaniec` prowadzi do „Złóż wniosek” (`/wnioski/nowy`) i „Moje wnioski” (`/wnioski`). Funkcje są dostępne dla zalogowanego, aktywnego mieszkańca.
- Mieszkaniec wybiera rodzaj sprawy (sprawa ogólna, awaria lub naprawa, remont lokalu, miejsce parkingowe), podaje temat (do 200 znaków) i opis (do 5000 znaków).
- Może dołączyć do 3 plików PDF, PNG lub JPEG, każdy do 5 MiB. Serwer sprawdza, czy zawartość pliku zgadza się z rozszerzeniem.
- Formularz ma jawnie oznaczone pole „Symulacja podpisu elektronicznego”. Zaznaczenie zapisuje czas symulacji. Nie jest to prawdziwy podpis Profilem Zaufanym i nie ma skutków prawnych.
- Wniosek, jego pliki i pierwszy wpis historii zapisują się razem. Błąd dowolnego elementu anuluje cały zapis.
- Mieszkaniec widzi tylko własne wnioski i ich załączniki. Wejście na adres cudzego wniosku kończy się komunikatem, że wniosku nie znaleziono.
- Administrator obsługuje wnioski w `/admin/wnioski` i `/admin/wnioski/{id}`. Statusy zmieniają się w kolejności: wysłany → w trakcie albo odrzucony, w trakcie → zakończony albo odrzucony. Każda zmiana trafia do historii wniosku, którą mieszkaniec widzi w `/wnioski/{id}`.

**Ograniczenia:** nie ma powiadomień e-mail, odpowiedzi mieszkańca w trakcie obsługi, edycji ani usuwania złożonego wniosku.

**Docelowo:** status „wymaga uzupełnienia” z możliwością odpowiedzi mieszkańca oraz zapisywanie wniosku jako szkicu przed złożeniem.

### 3.10. Kontakt (F11)

**Obecnie:**

- `/kontakt` pokazuje dane kontaktowe spółdzielni (telefon, adres e-mail) i godziny obsługi oraz formularz kontaktowy.
- Formularz zawiera: imię i nazwisko (do 120 znaków), e-mail, temat (do 200 znaków) i wiadomość (do 5000 znaków). Nie wymaga logowania.
- Wysłana wiadomość trafia do skrzynki w aplikacji. Administrator przegląda ją w `/admin/wiadomosci`, filtruje na nowe i obsłużone oraz oznacza jako obsłużone.

**Ograniczenia:** formularz nie wysyła e-maili. Dane kontaktowe są wpisane w kodzie strony i nie można ich edytować w panelu.

**Docelowo:** edycja danych kontaktowych przez administratora oraz notatki administratora do wiadomości.

## 4. Role i konta użytkowników

W bazie istnieją dwie role: `mieszkaniec` i `admin`. Gość nie ma konta ani sesji. Stan konta (`pending`, `active`, `rejected`) jest osobną cechą. Backend sprawdza go przy logowaniu i przy każdym żądaniu do chronionej funkcji.

### 4.1. Uprawnienia

| Funkcja | Gość | Aktywny mieszkaniec | Aktywny administrator |
| --- | --- | --- | --- |
| Publiczne strony, ogłoszenia, wydarzenia i kalendarz | Tak | Tak | Tak |
| Dokumenty publiczne i formularz kontaktowy | Tak | Tak | Tak |
| Dokumenty „Dla mieszkańców” | Nie | Docelowo (nie zaimplementowano) | Docelowo (nie zaimplementowano) |
| Czat | Nie | Odczyt i pisanie. Usuwanie własnych wiadomości: docelowo | Odczyt, pisanie, ukrywanie i przywracanie wszystkich wiadomości |
| Utworzenie, symulowany podpis i złożenie własnego wniosku | Nie | Tak | Nie |
| Cudzy wniosek i jego załączniki | Nie | Nie | Odczyt i obsługa |
| Zmiana statusu wniosku | Nie | Nie | Tak |
| Treści i dokumenty | Odczyt opublikowanych | Odczyt opublikowanych | Dodawanie, edycja, publikacja, ukrywanie, usuwanie dokumentów |
| Struktura i historia | Odczyt | Odczyt | Edycja |
| Dane kontaktowe | Odczyt | Odczyt | Odczyt. Edycja: docelowo |
| Akceptacja rejestracji | Nie | Nie | Tak |
| Zmiana roli i blokowanie kont | Nie | Nie | Docelowo (nie zaimplementowano) |
| Skrzynka kontaktowa | Nie | Nie | Tak |
| Zmiana własnego hasła | Nie | Docelowo (nie zaimplementowano) | Docelowo (nie zaimplementowano) |

Ograniczenia egzekwuje API backendu Go, a nie tylko ukrywanie pozycji menu. Ręczne wpisanie adresu albo wysłanie żądania poza przeglądarką nie nadaje uprawnień:

- brak aktywnej sesji na prywatnym endpoincie → HTTP 401;
- niewłaściwa rola → HTTP 403;
- próba odczytu cudzego wniosku lub załącznika przez mieszkańca → HTTP 404.

### 4.2. Rejestracja wymagająca akceptacji

Użytkownik wypełnia formularz `/rejestracja`: adres e-mail, hasło i powtórzenie hasła. Hasło musi mieć 12–72 bajty (polskie znaki zajmują więcej niż jeden bajt). Serwer tworzy wyłącznie konto z rolą `mieszkaniec` w stanie `pending`, bez sesji. Próba dopisania roli lub stanu do danych rejestracji jest odrzucana. Zajęty adres e-mail daje komunikat, że konto już istnieje.

Administrator w `/admin/uzytkownicy` filtruje konta (oczekujące, aktywne, odrzucone, wszystkie) i zatwierdza albo odrzuca konto oczekujące. Weryfikacja, czy osoba mieszka na osiedlu, jest decyzją administratora. Aplikacja nie sprawdza tego w zewnętrznych rejestrach. Dopiero stan `active` umożliwia logowanie.

| Stan | Znaczenie | Logowanie i funkcje prywatne |
| --- | --- | --- |
| `pending` | Oczekiwanie na decyzję | Niedostępne. Po poprawnym haśle komunikat o oczekiwaniu na zatwierdzenie |
| `active` | Konto zatwierdzone | Dostęp zgodnie z rolą |
| `rejected` | Rejestracja odrzucona | Niedostępne. Komunikat o odrzuceniu rejestracji |
| `blocked` | Konto zablokowane | Docelowo (nie zaimplementowano) |

Decyzję można podjąć tylko dla konta oczekującego. Jeśli dwóch administratorów jednocześnie podejmie sprzeczne decyzje, obowiązuje pierwsza, a druga kończy się komunikatem o konflikcie.

Konto administratora tworzy się wyłącznie narzędziem konsolowym `backend/cmd/create-user`. Nie ma publicznej rejestracji administratora. Narzędzie nie nadpisuje istniejącego konta.

**Docelowo (wg wzoru dokumentacji):** podawanie nazwy wyświetlanej i adresu lokalu przy rejestracji, tworzenie aktywnych kont przez administratora w panelu, zmiana roli, blokowanie i odblokowywanie kont z ochroną ostatniego administratora.

### 4.3. Logowanie, hasła i sesje

- Logowanie znajduje się pod `/login`. Przy błędnym e-mailu lub haśle wyświetla się jeden wspólny komunikat „Nieprawidłowy e-mail lub hasło”, więc nie da się sprawdzić, czy konto istnieje.
- Hasła są zapisywane jako skrót bcrypt. Hasło nie jest przechowywane jawnym tekstem.
- Sesja trwa 8 godzin od zalogowania. Przeglądarka otrzymuje losowy token w ciasteczku `mirmilowo_session` z flagami `HttpOnly` i `SameSite=Lax`. Baza przechowuje tylko skrót SHA-256 tokenu, dlatego sesje działają także po restarcie backendu.
- Przy pracy przez HTTPS albo z ustawieniem `COOKIE_SECURE=true` ciasteczko ma dodatkowo flagę `Secure`.
- Po zalogowaniu użytkownik wraca na stronę, z której został odesłany do logowania (dotyczy wybranych paneli administratora i czatu). W pozostałych przypadkach trafia na stronę główną.
- Wylogowanie usuwa sesję z bazy i wygasza ciasteczko.

**Docelowo (wg wzoru dokumentacji):** zmiana własnego hasła po podaniu obecnego (z unieważnieniem wszystkich sesji), skróty haseł Argon2id oraz limit nieudanych prób logowania.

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
