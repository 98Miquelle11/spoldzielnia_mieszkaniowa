# Spółdzielnia Mieszkaniowa „Mirmiłowo” — dokumentacja projektu

**Nazwa projektu:** Spółdzielnia Mieszkaniowa „Mirmiłowo”  

**Repozytorium:** `spoldzielnia_mieszkaniowa`  

**Rodzaj:** Aplikacja internetowa dla spółdzielni mieszkaniowej

**Środowisko docelowe:** lokalne środowisko deweloperskie — backend Go, frontend Next.js oraz MySQL/MariaDB 

**Technologie:** Go 1.26+, Next.js, React, TypeScript, Node.js 20.9+, MySQL 8 / MariaDB

**Zespół:** 12 osób  

**Stan realizacji** — zakończono etapy 1–6, 8, 10 i 11. Etap 9 zakończono z uwagami. Etapy 7 i 12 zrealizowano częściowo.

**Wersja projektu:** `f6cdeaf` — kod aplikacji identyczny z wersją `8bd4087` (porównanie zawartości obu archiwów, zob. [rozdział 7.1.1](#711-wersje-aplikacji-i-etapy-weryfikacji)).

**Weryfikacja:** ostatnia udokumentowana regresja i próba instalacji dotyczą wersji `8bd4087` z 15 grudnia 2026 r. Raporty sporządzono 16 grudnia 2026 r. Zbiorcza macierz obejmuje także wcześniejsze wersje.

[Uruchomienie](#6-instalacja-i-uruchamianie) • [Pokaz aplikacji](#681-demonstracja-aplikacji) • [Wyniki i ograniczenia](#78-podsumowanie-wyników-analizy-dynamicznej) • [Raporty QA](raporty-testow/) • [Macierz wymagań][matrix]

---

## Spis treści

- [1. Opis projektu](#1-opis-projektu)

- [2. Aktualny stan realizacji](#2-aktualny-stan-realizacji)
  - [2.1. Postęp według etapów](#21-postęp-według-etapów)
  - [2.2. Zaimplementowane funkcjonalności i rozwiązania techniczne](#22-zaimplementowane-funkcjonalności-i-rozwiązania-techniczne)
  - [2.3. Ograniczenia i stan końcowej weryfikacji](#23-ograniczenia-i-stan-końcowej-weryfikacji)

- [3. Funkcjonalności aplikacji](#3-funkcjonalności-aplikacji)
  - [3.1. Strona główna i nawigacja](#31-strona-główna-i-nawigacja)
  - [3.2. Struktura i historia](#32-struktura-i-historia)
  - [3.3. Imprezy kulturalne i zarządzanie wydarzeniami](#33-imprezy-kulturalne-i-zarządzanie-wydarzeniami)
  - [3.4. Przetargi i wynajem](#34-przetargi-i-wynajem)
  - [3.5. Kalendarz i terminy](#35-kalendarz-i-terminy)
  - [3.6. Inwestycje](#36-inwestycje)
  - [3.7. Druki i wnioski, statut i regulaminy](#37-druki-i-wnioski-statut-i-regulaminy)
  - [3.8. Czat mieszkańców i moderacja](#38-czat-mieszkańców-i-moderacja)
  - [3.9. E-mieszkaniec](#39-e-mieszkaniec)
  - [3.10. Kontakt](#310-kontakt)

- [4. Role i konta użytkowników](#4-role-i-konta-użytkowników)
  - [4.1. Uprawnienia użytkowników](#41-uprawnienia-użytkowników)
  - [4.2. Rejestracja wymagająca akceptacji administratora](#42-rejestracja-wymagająca-akceptacji-administratora)
  - [4.3. Logowanie, hasła i sesje](#43-logowanie-hasła-i-sesje)

- [5. Technologie i struktura projektu](#5-technologie-i-struktura-projektu)
  - [5.1. Technologie](#51-technologie)
  - [5.2. Aktualna struktura plików](#52-aktualna-struktura-plików)
  - [5.3. Najważniejsze pliki i sposób działania](#53-najważniejsze-pliki-i-sposób-działania)
  - [5.4. Architektura i komunikacja aplikacji](#54-architektura-i-komunikacja-aplikacji)
  - [5.5. Struktura bazy danych](#55-struktura-bazy-danych)
  - [5.6. Migracje bazy danych](#56-migracje-bazy-danych)
  - [5.7. Uwierzytelnianie, sesje i bezpieczeństwo](#57-uwierzytelnianie-sesje-i-bezpieczeństwo)

- [6. Instalacja i uruchamianie](#6-instalacja-i-uruchamianie)
  - [6.1. Wymagania systemowe i przygotowanie projektu](#61-wymagania-systemowe-i-przygotowanie-projektu)
  - [6.2. Przygotowanie bazy danych](#62-przygotowanie-bazy-danych)
    - [6.2.1. Limit rozmiaru przesyłanych plików](#621-limit-rozmiaru-przesyłanych-plików)
    - [6.2.2. Nowa baza, migracje i dane testowe](#622-nowa-baza-migracje-i-dane-testowe)
  - [6.3. Konfiguracja zmiennych i uruchomienie backendu](#63-konfiguracja-zmiennych-i-uruchomienie-backendu)
  - [6.4. Tworzenie kont użytkowników](#64-tworzenie-kont-użytkowników)
  - [6.5. Uruchomienie frontendu Next.js](#65-uruchomienie-frontendu-nextjs)
  - [6.6. Testowanie i uruchomienie wersji produkcyjnej](#66-testowanie-i-uruchomienie-wersji-produkcyjnej)
  - [6.7. Weryfikacja działania aplikacji](#67-weryfikacja-działania-aplikacji)
    - [6.7.1. Weryfikacja ręczna](#671-weryfikacja-ręczna)
    - [6.7.2. Automatyczne testy przeglądarkowe (Playwright)](#672-automatyczne-testy-przeglądarkowe-playwright)
    - [6.7.3. Najczęstsze problemy podczas uruchomienia](#673-najczęstsze-problemy-podczas-uruchomienia)
  - [6.8. Scenariusz demonstracji i potwierdzenie odtwarzalności instalacji](#68-scenariusz-demonstracji-i-potwierdzenie-odtwarzalności-instalacji)
    - [6.8.1. Demonstracja aplikacji](#681-demonstracja-aplikacji)
    - [6.8.2. Wynik niezależnej próby instalacji](#682-wynik-niezależnej-próby-instalacji)

- [7. Analiza dynamiczna aplikacji](#7-analiza-dynamiczna-aplikacji)
  - [7.1. Cel, zakres i środowisko testowe](#71-cel-zakres-i-środowisko-testowe)
    - [7.1.1. Wersje aplikacji i etapy weryfikacji](#711-wersje-aplikacji-i-etapy-weryfikacji)
    - [7.1.2. Środowisko, konfiguracja i dane](#712-środowisko-konfiguracja-i-dane)
    - [7.1.3. Zasady oceny](#713-zasady-oceny)
  - [7.2. Testy jednostkowe](#72-testy-jednostkowe)
    - [7.2.1. Metodyka i zakres](#721-metodyka-i-zakres)
    - [7.2.2. Wykonanie i wyniki](#722-wykonanie-i-wyniki)
    - [7.2.3. Pokrycie kodu i wnioski](#723-pokrycie-kodu-i-wnioski)
  - [7.3. Testy integracyjne](#73-testy-integracyjne)
    - [7.3.1. Strategia integracji](#731-strategia-integracji)
    - [7.3.2. Instalacja, migracje i transakcje](#732-instalacja-migracje-i-transakcje)
    - [7.3.3. Wyniki testów API i integracji](#733-wyniki-testów-api-i-integracji)
  - [7.4. Testy funkcjonalne](#74-testy-funkcjonalne)
    - [7.4.1. Metodyka, scenariusze i automatyzacja](#741-metodyka-scenariusze-i-automatyzacja)
    - [7.4.2. Zakres i wyniki scenariuszy](#742-zakres-i-wyniki-scenariuszy)
    - [7.4.3. Przykładowe przypadki wykonane w aplikacji](#743-przykładowe-przypadki-wykonane-w-aplikacji)
  - [7.5. Testy wydajnościowe i optymalizacja](#75-testy-wydajnościowe-i-optymalizacja)
    - [7.5.1. Metodyka i kryteria](#751-metodyka-i-kryteria)
    - [7.5.2. Efekt paginacji i skrócenia opisów](#752-efekt-paginacji-i-skrócenia-opisów)
    - [7.5.3. Efekt optymalizacji puli połączeń](#753-efekt-optymalizacji-puli-połączeń)
    - [7.5.4. Wyniki pozostałych pomiarów](#754-wyniki-pozostałych-pomiarów)
    - [7.5.5. Ograniczenia i wnioski](#755-ograniczenia-i-wnioski)
  - [7.6. Debugowanie aplikacji](#76-debugowanie-aplikacji)
    - [7.6.1. Metodyka](#761-metodyka)
    - [7.6.2. Przypadek B-58-1 – błędna odpowiedź 404 podczas zarządzania dokumentem](#762-przypadek-b-58-1--błędna-odpowiedź-404-podczas-zarządzania-dokumentem)
    - [7.6.3. Pozostałe istotne przypadki i stan po regresji](#763-pozostałe-istotne-przypadki-i-stan-po-regresji)
  - [7.7. Narzędzia wspierające analizę dynamiczną i zasady ich doboru](#77-narzędzia-wspierające-analizę-dynamiczną-i-zasady-ich-doboru)
    - [7.7.1. Narzędzia rzeczywiście wykorzystane](#771-narzędzia-rzeczywiście-wykorzystane)
    - [7.7.2. Narzędzia rozważane, niewykorzystane w opisanych badaniach](#772-narzędzia-rozważane-niewykorzystane-w-opisanych-badaniach)
  - [7.8. Podsumowanie wyników analizy dynamicznej](#78-podsumowanie-wyników-analizy-dynamicznej)

---

## 1. Opis projektu

Aplikacja internetowa Spółdzielni Mieszkaniowej „Mirmiłowo” obsługuje **jedno fikcyjne osiedle**. Spółdzielnia publikuje w niej informacje, ogłoszenia, dokumenty i terminy. Mieszkańcy mogą kontaktować się z administracją, składać wnioski i śledzić stan swoich spraw.

Aplikacja jest podzielona na dwa główne elementy: backend napisany w języku Go, który udostępnia API i obsługuje m.in. uwierzytelnianie oraz sesje, oraz frontend oparty na Next.js, React i TypeScript. Dane są przechowywane w bazie MySQL/MariaDB. Żądania przeglądarki do API są obsługiwane pod ścieżką `/api` przez Next.js, który przekazuje je do backendu Go.

Z portalu korzystają goście, zalogowani mieszkańcy i administratorzy. Zakres dostępnych funkcji zależy od roli użytkownika i stanu konta.

Projekt ma charakter dydaktyczny i służy do lokalnych demonstracji na fikcyjnych danych. Formularz wniosku umożliwia **symulację podpisu elektronicznego**. Aplikacja nie łączy się z usługą Profil Zaufany.

## 2. Aktualny stan realizacji

Wszystkie główne moduły portalu korzystają ze wspólnej bazy MySQL/MariaDB i komunikują się z backendem Go za pośrednictwem Next.js. Zakres poszczególnych etapów oraz pozostałe ograniczenia opisano poniżej.

Większość zaplanowanych funkcjonalności została wykonana i zweryfikowana w działającym środowisku. Nie wszystkie szczegółowe wymagania zostały jednak spełnione w pełnym zakresie, a końcowe testy wykazały pozostałe ograniczenia i usterki.

### 2.1. Postęp według etapów

| Etap | Zakres | Aktualny stan realizacji |
| --- | --- | --- |
| 1 | Repozytorium, struktura projektu, strona główna, nawigacja i dokumentacja | **Wykonany** – przygotowano strukturę aplikacji Go/Next.js, responsywną stronę główną, sześć kafelków, menu i instrukcję uruchomienia. |
| 2 | Baza danych, konta użytkowników, logowanie, wylogowanie, role i uprawnienia | **Wykonany** – dostępne są tworzenie kont, rejestracja mieszkańców z akceptacją administratora, statusy kont, trwałe sesje i kontrola dostępu po stronie backendu. |
| 3 | Spółdzielnia: Struktura i Historia | **Wykonany** – publiczne widoki prezentują dane z bazy; administrator może edytować strukturę i historię w panelu `/admin/tresci`. |
| 4 | Ogłoszenia: Imprezy kulturalne | **Wykonany** – dostępne są publiczna lista i szczegóły wydarzeń, filtry, stronicowanie oraz zarządzanie wydarzeniami w panelu `/admin/wydarzenia`. |
| 5 | Ogłoszenia: Przetargi | **Wykonany** – dostępne są listy i szczegóły przetargów, filtrowanie, terminy, dokumenty przetargowe oraz zarządzanie publikacją w panelu `/admin/ogloszenia`. |
| 6 | Ogłoszenia: Wynajem | **Wykonany** – dostępne są listy i szczegóły ofert wynajmu, filtry rodzaju, powierzchni, ceny i dostępności oraz zarządzanie ofertami przez administratora. |
| 7 | Kalendarz wydarzeń i terminów | **Częściowo wykonany** – kalendarz prezentuje wydarzenia kulturalne i terminy przetargów; nie obsługuje odrębnych wpisów administratora oraz dodatkowych kategorii terminów. |
| 8 | Inwestycje | **Wykonany** – dostępne są publiczna lista i szczegóły inwestycji, statusy, postęp realizacji i filtrowanie oraz panel `/admin/inwestycje`. |
| 9 | Strefa mieszkańca: Druki i wnioski, Statut i regulaminy | **Wykonany z uwagami** – katalogi dokumentów korzystają z bazy danych i umożliwiają filtrowanie, otwieranie lub pobieranie plików. Administrator zarządza dokumentami i ich publikacją; pozostają pojedyncze usterki obsługi plików i zapisu, a dane startowe zawierają jedynie nagłówki dokumentów. |
| 10 | Czat mieszkańców | **Wykonany** – aktywni mieszkańcy i administrator mogą korzystać ze wspólnego czatu z historią wiadomości i automatycznym odświeżaniem. Administrator może ukrywać i przywracać wiadomości. |
| 11 | E-mieszkaniec | **Wykonany** – mieszkaniec może składać wnioski z załącznikami, korzystać z symulacji podpisu i śledzić historię statusów. Administrator obsługuje sprawy w panelu `/admin/wnioski`. |
| 12 | Kontakt, integracja i testy końcowe | **Częściowo zakończony** – formularz kontaktowy i skrzynka administratora są zaimplementowane, wykonano testy integracyjne, funkcjonalne i wydajnościowe oraz niezależną próbę instalacji. Pozostają usterki i przypadki wymagające ponownej weryfikacji. |

Status „Wykonany” oznacza, że funkcjonalność danego etapu jest dostępna w aplikacji, a nie że moduł jest pozbawiony wszystkich usterek. Szczegółowy zakres funkcji i uprawnień przedstawiono w rozdziałach 3 i 4.

### 2.2. Zaimplementowane funkcjonalności i rozwiązania techniczne

W aktualnej wersji projektu dostępne są:

**Architektura aplikacji i baza danych:**

- frontend Next.js wykorzystujący React, TypeScript i Bootstrap oraz backend Go udostępniający API HTTP;
- komunikacja przeglądarki z backendem przez ścieżkę `/api` i mechanizm przekazywania żądań w Next.js;
- baza danych MySQL/MariaDB składająca się z 14 tabel, przechowująca konta, sesje, treści publiczne, ogłoszenia, inwestycje, wiadomości i wnioski wraz z ich załącznikami;
- skrypt inicjalizacji bazy, fikcyjne dane demonstracyjne i wersjonowane migracje SQL.

**Konta, sesje i uprawnienia:**

- trzy poziomy dostępu: gość, zalogowany mieszkaniec i administrator;
- tworzenie aktywnych kont mieszkańców i administratorów za pomocą narzędzia `create-user`, uruchamianego m.in. w PowerShell;
- obowiązek podania hasła o długości od 12 do 72 bajtów; hasło podczas tworzenia konta nie jest wyświetlane w terminalu, a w bazie przechowywany jest jego skrót bcrypt z kosztem 12;
- samodzielna rejestracja mieszkańców i akceptowanie lub odrzucanie kont przez administratora;
- weryfikacja adresu e-mail, hasła i statusu konta podczas logowania; w przypadku nieprawidłowego adresu e-mail lub hasła aplikacja wyświetla odpowiedni komunikat i nie tworzy sesji;
- trwałe sesje przechowywane w MySQL, zachowywane po restarcie backendu i wygasające po 8 godzinach;
- kontrola uprawnień do operacji administracyjnych i prywatnych zasobów po stronie backendu, w tym sprawdzanie właściciela wniosku i przynależności załączników.

**Funkcje informacyjne i publiczne:**

- responsywna strona główna, sześć kafelków oraz menu umożliwiające przechodzenie między modułami;
- prezentacja struktury i historii spółdzielni oraz kontaktowych i organizacyjnych informacji o osiedlu;
- przeglądanie wydarzeń kulturalnych, przetargów i ofert wynajmu, wraz ze szczegółami, filtrami i stronicowaniem;
- kalendarz prezentujący wydarzenia kulturalne i terminy przetargów w strefie `Europe/Warsaw`;
- przeglądanie opublikowanych inwestycji z informacją o statusie i postępie realizacji;
- katalogi druków i regulaminów z możliwością filtrowania, pobierania i – dla obsługiwanych formatów – otwierania dokumentów w przeglądarce. Dane demonstracyjne zawierają 5 dokumentów HTML z samym nagłówkiem w bazie; w projekcie znajduje się także 9 pełniejszych statycznych wzorów HTML;
- formularz kontaktowy zapisujący wiadomości w bazie i przekazujący je do skrzynki administratora.

**Funkcje mieszkańca i administratora:**

- wspólny czat dla aktywnych mieszkańców i administratora, z historią wiadomości, odświeżaniem co około 5 sekund i ograniczeniem częstotliwości wysyłania wiadomości;
- elektroniczne składanie wniosków z maksymalnie trzema załącznikami PDF, PNG lub JPEG o rozmiarze do 5 MiB każdy, kontrolą dostępu i walidacją plików;
- opcjonalna symulacja podpisu elektronicznego bez integracji z Profilem Zaufanym i bez skutków prawnych;
- śledzenie statusu własnych wniosków oraz historii jego zmian;
- zarządzanie kontami, wydarzeniami, przetargami, ofertami wynajmu, inwestycjami, strukturą, historią i katalogami dokumentów przez administratora;
- zarządzanie publikacją treści, moderacja czatu, obsługa wniosków oraz oznaczanie wiadomości kontaktowych jako obsłużonych.

**Instalacja i weryfikacja działania:**

- lokalne uruchamianie aplikacji w trybie deweloperskim i z produkcyjnego buildu Next.js;
- automatyczne testy backendu Go i testy przeglądarkowe Playwright;
- wykonane badania integracyjne, funkcjonalne, wydajnościowe oraz analiza i debugowanie wykrytych usterek.

### 2.3. Ograniczenia i stan końcowej weryfikacji

W aktualnym zakresie projektu pozostają następujące ograniczenia i obszary wymagające dalszych poprawek:

- **Kalendarz:** brak własnych wpisów administratora oraz odrębnych kategorii spraw pilnych, terminów składania wniosków i ankiet. Występują również problemy z oznaczeniami wpisów oraz wydajnością zmiany miesiąca i pobieraniem historii wydarzeń.
- **Katalogi dokumentów:** pozostają usterki dotyczące ponownego zapisu dokumentu bez zmian, ponownej publikacji oraz walidacji pustych plików i długości nazwy pliku.
- **Baza danych:** migracje 011 i 013 nie są idempotentne. Do poprawnej obsługi większych załączników wymagane jest odpowiednie ustawienie `max_allowed_packet` w MySQL/MariaDB (co najmniej 16 MiB).
- **Obsługa błędów:** dla wybranych nieistniejących adresów aplikacja wyświetla stronę błędu 404, ale zwraca kod HTTP 200.
- **Testy automatyczne:** pomimo pozytywnych wyników podstawowych zestawów testów część przypadków regresyjnych nadal nie przechodzi lub wymaga aktualizacji; pokrycie kodu testami wymaga rozszerzenia.

Weryfikacja wersji `8bd4087` przeprowadzona 16.12.2026 potwierdziła poprawną kompilację i uruchomienie aplikacji, współpracę jej komponentów oraz działanie większości scenariuszy użytkowników. Według [zbiorczej macierzy][matrix] 48 z 52 szczegółowych wymagań oznaczono jako zaimplementowane, 3 jako częściowo wykonane i 1 jako niezaimplementowane. Z 60 scenariuszy testowych 57 zakończono z wynikiem pozytywnym, 2 z wynikiem negatywnym, a 1 pozostaje zablokowany. Zestawienie obejmuje również wyniki zachowane z wcześniejszych wersji.

Główne moduły aplikacji są dostępne do lokalnego użytkowania i demonstracji. Pełne domknięcie zakresu funkcjonalnego oraz zapewnienie poprawności wszystkich przypadków wymaga usunięcia pozostałych usterek i ponownej weryfikacji. Szczegółowe wyniki, metodykę i wnioski przedstawiono w rozdziale 7.

## 3. Funkcjonalności aplikacji

Aplikacja Spółdzielni Mieszkaniowej „Mirmiłowo” łączy funkcje informacyjne, komunikacyjne i administracyjne, umożliwiając użytkownikom dostęp do aktualnych informacji o osiedlu, przeglądanie ogłoszeń, wydarzeń i inwestycji, pobieranie dokumentów oraz elektroniczne załatwianie spraw związanych ze spółdzielnią.

Zakres dostępnych funkcjonalności zależy od roli użytkownika. Goście mogą korzystać z publicznej części serwisu, mieszkańcy uzyskują po zalogowaniu dostęp do dodatkowych usług elektronicznych, natomiast administratorzy odpowiadają za zarządzanie treścią, kontami użytkowników i obsługę spraw mieszkańców.

W kolejnych podrozdziałach przedstawiono poszczególne moduły aplikacji, ich przeznaczenie, sposób działania, dostępne operacje oraz zakres uprawnień użytkowników.

### 3.1. Strona główna i nawigacja

Strona główna (`/`) stanowi punkt wejścia do portalu Spółdzielni Mieszkaniowej „Mirmiłowo”. Zawiera sekcję powitalną, odnośniki do imprez kulturalnych i kontaktu oraz sześć kafelków prowadzących do głównych obszarów aplikacji:

- Ogłoszenia;
- Kalendarz;
- Inwestycje;
- Strefa mieszkańca;
- E-mieszkaniec;
- Kontakt.

Menu nawigacyjne umożliwia przechodzenie między modułami. Podstrony związane ze spółdzielnią, ogłoszeniami i strefą mieszkańca są zgrupowane w rozwijanych sekcjach. Interfejs wykorzystuje responsywny układ Bootstrap; na mniejszych ekranach menu można rozwinąć za pomocą przycisku.

Strona główna i publiczne podstrony nie wymagają logowania. Po zalogowaniu interfejs uwzględnia stan sesji, a administrator otrzymuje dodatkowe odnośniki do paneli administracyjnych. Strona logowania prowadzi również do rejestracji. Dla nieznanych adresów wyświetlany jest widok 404. W KAN-62 odpowiedź HTTP miała jednak kod 200 (B-62-1). Zachowano przekierowania dawnych adresów serwisu PHP, realizowane przez Next.js.

**Zakres i ograniczenia:** kafelki są odnośnikami do modułów, a nie dynamicznym zestawieniem najnowszych rekordów z bazy. Nie wszystkie panele administratora mają osobny odnośnik w głównym menu — panele inwestycji i czatu są dostępne pod adresami podanymi w punktach 3.6 i 3.8.

### 3.2. Struktura i historia

Sekcja „Spółdzielnia” zawiera dwie publiczne podstrony:

- **Struktura (`/struktura`)** — przedstawia organy spółdzielni, stanowiska lub jednostki organizacyjne oraz ich kompetencje, m.in. walne zgromadzenie, zarząd, radę nadzorczą i administrację osiedla.
- **Historia (`/historia`)** — przedstawia chronologię rozwoju fikcyjnego osiedla, z rokiem lub okresem, tytułem wydarzenia i jego opisem.

Treści są pobierane z bazy danych, odpowiednio z tabel `cooperative_structure` i `cooperative_history`, przez publiczne API `/api/content/structure` oraz `/api/content/history`. Przykładowe informacje można wprowadzić przez import pliku `database/seed.sql`.

W panelu `/admin/tresci` administrator może dodawać, usuwać i edytować pozycje struktury oraz historii. Nowe pozycje trafiają na koniec listy. Zapis całej listy odbywa się w jednej transakcji. Zmiany widać na stronach publicznych po ponownym pobraniu danych.

Przedstawione informacje mają charakter demonstracyjny i nie opisują rzeczywistej spółdzielni.

### 3.3. Imprezy kulturalne i zarządzanie wydarzeniami

Podstrona `/imprezy` umożliwia wszystkim użytkownikom przeglądanie opublikowanych wydarzeń kulturalnych. Dostępne są dwa widoki:

- **Nadchodzące** — wydarzenia, które jeszcze się nie zakończyły;
- **Archiwalne** — wydarzenia, których termin już minął.

Lista zawiera tytuł, termin, miejsce i fragment opisu. Jest stronicowana po 20 wydarzeń. Wybranie przycisku „Szczegóły” otwiera stronę `/imprezy/{id}` z pełnym opisem. Godziny prezentowane są w strefie `Europe/Warsaw`, a dane w bazie przechowywane są w UTC. Interfejs obsługuje ładowanie danych, puste listy i błędy pobierania.

Administrator korzysta z panelu `/admin/wydarzenia`, w którym może:

- przeglądać wydarzenia niezależnie od statusu publikacji;
- dodawać i edytować wydarzenia, podając tytuł, opis, miejsce oraz datę rozpoczęcia i opcjonalnego zakończenia;
- publikować i ukrywać wydarzenia;
- usuwać wydarzenia po potwierdzeniu operacji.

Backend weryfikuje poprawność danych, w tym kolejność dat. Jeżeli nie wskazano zakończenia, przyjmuje ono termin rozpoczęcia. Publiczne API `/api/events` udostępnia wyłącznie rekordy opublikowane, zapisane w tabeli `cultural_events`. Ukryte i usunięte wydarzenia nie są dostępne na publicznej liście ani w szczegółach.

### 3.4. Przetargi i wynajem

Moduł ogłoszeń udostępnia dwie publiczne listy: `/przetargi` i `/wynajem`. Oba rodzaje ogłoszeń korzystają ze wspólnej tabeli `announcements`. Szczegóły można otworzyć pod adresem `/ogloszenia/{slug}` lub `/ogloszenia/id/{id}`.

| Rodzaj ogłoszenia | Informacje i możliwości |
| --- | --- |
| **Przetargi** (`TENDER`) | Tytuł, opis postępowania, termin składania ofert, status postępowania oraz dokumenty przetargowe. Filtrowanie według statusu i tego, czy termin jeszcze nie upłynął. |
| **Wynajem** (`RENTAL`) | Tytuł, opis lokalu lub miejsca, dane kontaktowe, rodzaj najmu, opcjonalna powierzchnia i cena miesięczna oraz dostępność. Filtrowanie według rodzaju, dostępności i zakresów powierzchni oraz ceny. |

W filtrze przetargów dostępne są statusy „Ogłoszony”, „W toku”, „Ocena ofert”, „Rozstrzygnięty” i „Unieważniony”. Oferta wynajmu może dotyczyć lokalu, miejsca parkingowego lub pomieszczenia. Dostępność oferty określają etykiety „Dostępne”, „Zarezerwowane” i „Wynajęte”. Status publikacji ustala się osobno.

Administrator zarządza ogłoszeniami w panelu `/admin/ogloszenia`. Może utworzyć ogłoszenie jako szkic (`DRAFT`), edytować jego treść, opublikować (`PUBLISHED`) lub wycofać opublikowany wpis do archiwum (`ARCHIVED`). Publiczne listy i szczegóły pokazują wyłącznie opublikowane ogłoszenia. Dokumenty przetargowe są przechowywane jako metadane i odnośniki w tabeli `announcement_documents`; endpoint pobierania sprawdza publikację i przynależność dokumentu do przetargu.

**Ograniczenia:** moduły służą publikowaniu informacji i danych kontaktowych, a nie elektronicznemu składaniu ofert, rezerwacji lokali lub płatnościom. API nie zawiera operacji trwałego usunięcia ogłoszenia; wycofanie realizuje się przez ukrycie.

### 3.5. Kalendarz i terminy

Publiczny kalendarz (`/kalendarz`) przedstawia miesięczny widok ważnych wydarzeń i terminów. Użytkownik może przejść do poprzedniego lub następnego miesiąca, wrócić do bieżącego miesiąca, odświeżyć dane i filtrować wpisy według kategorii.

Kalendarz łączy dane z dwóch źródeł:

| Kategoria | Kolor w legendzie | Źródło |
| --- | --- | --- |
| Imprezy kulturalne | Zielony | Opublikowane wydarzenia z `/api/events`, nadchodzące i archiwalne. |
| Terminy przetargów | Czerwony | Terminy opublikowanych przetargów z `/api/calendar/announcement-deadlines`. |

Legenda opisuje kategorie zarówno kolorem, jak i tekstem. Kliknięcie wpisu prowadzi do szczegółów wydarzenia lub przetargu. Wydarzenia wielodniowe są uwzględniane w poszczególnych dniach ich trwania. Frontend pobiera strony danych, usuwa powtórzone wydarzenia i uwzględnia strefę `Europe/Warsaw`. Zmiany publikacji lub terminów w odpowiednich panelach administracyjnych są uwzględniane po ponownym pobraniu kalendarza.

**Ograniczenia kalendarza (F6)**

Kalendarz obsługuje dwie z pięciu przewidzianych kategorii. Brakuje odrębnych wpisów dla spraw pilnych, terminów składania wniosków oraz ankiet. Administrator nie ma osobnego edytora terminów. Kafelek na stronie głównej wspomina o sprawach pilnych, choć ta kategoria pozostaje niedostępna. W teście TS-038 stwierdzono również różnicę między odcieniem czerwieni w legendzie i na wpisach przetargów.

### 3.6. Inwestycje

Publiczna lista `/inwestycje` przedstawia opublikowane przedsięwzięcia realizowane na terenie osiedla. Użytkownik może filtrować je według statusu oraz przeglądać kolejne strony. Każda pozycja zawiera tytuł, status, procentowy postęp oraz termin realizacji, jeśli został podany.

Strona szczegółów `/inwestycje/{id}` udostępnia pełny opis, informacje o terminach, opcjonalnym budżecie i wykonawcy oraz galerię zdjęć, jeśli została uzupełniona. Dane zapisane są w tabeli `investments`.

| Status | Znaczenie |
| --- | --- |
| `PLANNING` | Inwestycja na etapie planowania; postęp 0%. |
| `IN_PROGRESS` | Inwestycja w trakcie realizacji. |
| `COMPLETED` | Inwestycja zakończona; postęp 100%. |
| `ON_HOLD` | Inwestycja wstrzymana. |

Administrator może pod adresem `/admin/inwestycje` dodawać i edytować przedsięwzięcia, aktualizować ich status, postęp, daty i budżet oraz publikować lub ukrywać rekordy. Nowa inwestycja jest domyślnie ukryta. Backend sprawdza zgodność statusu z postępem, zakres 0–100%, nieujemny budżet i kolejność dat. Zmiana postępu jest wykonywana ręcznie — system nie mierzy wykonania prac automatycznie.

Moduł obsługuje publikację i ukrywanie, lecz nie trwałe usuwanie inwestycji przez API. Galeria przyjmuje adresy zdjęć HTTP/HTTPS, a nie przesyłane pliki. Aktualny `seed.sql` nie dodaje przykładowych inwestycji, więc na pustej bazie należy je utworzyć i opublikować w panelu administratora.

### 3.7. Druki i wnioski, statut i regulaminy

Sekcja „Strefa mieszkańca” zawiera dwa katalogi dokumentów:

- `/druki` — formularze i wzory wniosków, np. zgłoszenie awarii, wniosek o remont lokalu lub miejsce parkingowe;
- `/regulaminy` — statut i regulaminy organizacyjne spółdzielni.

Użytkownik może wyszukiwać dokumenty według nazwy, opisu lub kategorii oraz filtrować listę według kategorii. Każda pozycja prezentuje nazwę, kategorię, przeznaczenie i format pliku. Opublikowane dokumenty są dostępne publicznie, również dla niezalogowanych użytkowników. Przycisk „Pobierz” pobiera plik, a „Otwórz” umożliwia podgląd PDF, HTML lub TXT w przeglądarce.

Administrator zarządza katalogami w panelu `/admin/tresci`: dodaje pliki, edytuje metadane, opcjonalnie podmienia zawartość pliku, publikuje, ukrywa oraz usuwa dokumenty. Dane i zawartość plików są zapisywane w tabeli `content_documents`. Dozwolone formaty to PDF, HTML, DOC, DOCX, ODT, TXT i RTF, a maksymalny rozmiar pojedynczego pliku wynosi 10 MiB.

Po imporcie `database/seed.sql` w bazie znajduje się pięć opublikowanych plików HTML. Każdy zawiera tylko nagłówek z tytułem, co pozwala sprawdzić podgląd i pobieranie pliku. Dziewięć pełniejszych wzorów HTML znajduje się w katalogu [frontend/public/dokumenty](frontend/public/dokumenty/). Interfejs wyświetla zawartość bazy. Aby pokazać pełną treść wzoru, administrator może podmienić plik w panelu `/admin/tresci`.

**Ograniczenia:** nie ma odrębnej kategorii dostępności „tylko dla mieszkańców”. Dokumenty katalogowe są opublikowane albo ukryte. Prywatne załączniki wniosków stanowią inny zasób i podlegają kontroli właściciela, opisanej w punkcie 3.9.

### 3.8. Czat mieszkańców i moderacja

Podstrona `/czat` udostępnia wspólną rozmowę aktywnym mieszkańcom i administratorom. Po zalogowaniu użytkownik może odczytywać historię i wysyłać wiadomości. Gość nie ma dostępu do treści czatu.

Wiadomości zapisywane są w tabeli `chat_messages`. W widoku czatu wyświetlane są treść, czas i oznaczenie autora: „Mieszkaniec #id” lub „Administrator”, bez ujawniania jego adresu e-mail innym mieszkańcom. Wiadomość może zawierać od 1 do 1000 znaków. Backend ogranicza wysyłanie do 10 wiadomości na użytkownika w ciągu 30 sekund.

Interfejs pobiera starszą historię i odświeża nowe wiadomości co około 5 sekund, gdy karta przeglądarki jest widoczna. Komunikacja odbywa się przez HTTP, bez WebSocketów.

Administrator może w panelu `/admin/czat` przeglądać wszystkie wiadomości, w tym ukryte, oraz ukrywać lub przywracać wpisy. Moderacja zapisuje czas ukrycia i identyfikator moderatora — treść nie jest fizycznie usuwana z bazy. Panel administracyjny pozwala odczytać dane autora, niedostępne w zwykłym widoku czatu.

**Ograniczenia:** mieszkaniec nie może samodzielnie usuwać własnych wiadomości. Nie ma prywatnych rozmów, osobnych pokoi, załączników ani powiadomień push. Przywrócenie starszej wiadomości przez moderatora może wymagać ponownego załadowania widoku czatu.

### 3.9. E-mieszkaniec

E-mieszkaniec umożliwia elektroniczne składanie wniosków i śledzenie ich obsługi. Strona `/e-mieszkaniec` prowadzi do formularza `/wnioski/nowy` i listy `/wnioski`. Operacje na własnych wnioskach przeznaczone są dla aktywnych użytkowników z rolą `mieszkaniec`.

**Składanie wniosku**

1. Mieszkaniec loguje się na aktywne konto i wybiera „Złóż nowy wniosek”.
2. Wybiera rodzaj sprawy (sprawa ogólna, awaria lub naprawa, remont lokalu albo miejsce parkingowe), podaje temat i opis.
3. Opcjonalnie dołącza maksymalnie trzy pliki PDF, PNG lub JPEG, po 5 MiB każdy. Backend sprawdza nazwę, rozmiar i zgodność formatu z zawartością.
4. Może zaznaczyć symulację podpisania wniosku. Interfejs wyraźnie informuje, że nie jest to rzeczywisty podpis elektroniczny.
5. Wysyła wniosek. Po poprawnym zapisie otrzymuje numer sprawy, status „Wysłany” i odnośnik do szczegółów `/wnioski/{id}`.

Wniosek, początkowy wpis historii i załączniki są zapisywane w jednej transakcji, odpowiednio w tabelach `resident_requests`, `request_status_history` i `request_attachments`. Błąd zapisu powoduje wycofanie całej operacji.

**Obsługa wniosków przez administratora**

Administrator przegląda wszystkie wnioski w panelu `/admin/wnioski`, otwiera ich szczegóły, pobiera załączniki i zmienia status zgodnie z dozwolonym przebiegiem sprawy.

| Status | Znaczenie | Dozwolony kolejny status |
| --- | --- | --- |
| `submitted` | Wysłany | `in_progress` lub `rejected` |
| `in_progress` | W trakcie | `closed` lub `rejected` |
| `closed` | Zakończony | Brak — stan końcowy |
| `rejected` | Odrzucony | Brak — stan końcowy |

Zmiana statusu i zapis historii następują w jednej transakcji. Historia przechowuje status, czas oraz identyfikator użytkownika wykonującego operację. Mieszkaniec może sprawdzać aktualny status i historię własnych spraw.

**Ochrona danych i symulacja podpisu**

Wnioski i załączniki nie są publiczne. Backend przy każdym odczycie sprawdza właściciela wniosku lub rolę administratora oraz przynależność załącznika do danej sprawy. Próba pobrania cudzych zasobów przez mieszkańca nie daje dostępu. Symulacja podpisu zapisuje znacznik czasu w `signature_simulated_at`, jeśli użytkownik zaznaczył odpowiednią opcję.

Projekt nie łączy się z rzeczywistym Profilem Zaufanym. Symulacja nie tworzy podpisu kwalifikowanego ani skutków prawnych. W aktualnej wersji nie ma osobnego etapu zapisu szkicu, procedury podpisywania przed przekazaniem ani kryptograficznego podpisywania pliku. Wniosek można przesłać również bez zaznaczenia symulacji. Nie ma też osobnego statusu „Wymaga uzupełnienia” ani komunikacji e-mailowej w ramach sprawy.

### 3.10. Kontakt

Publiczna strona `/kontakt` zawiera demonstracyjne dane kontaktowe spółdzielni: adres, numer telefonu, adres e-mail, godziny pracy administracji oraz formularz wiadomości.

Formularz nie wymaga logowania. Użytkownik podaje imię i nazwisko, adres e-mail, temat i treść wiadomości (maksymalnie 5000 znaków). Po poprawnej walidacji dane trafiają przez `POST /api/contact` do tabeli `contact_messages`, a interfejs wyświetla potwierdzenie przekazania wiadomości administracji.

Administrator korzysta z panelu `/admin/wiadomosci`, w którym może przeglądać stronicowaną listę wiadomości, filtrować ją według statusu, odczytywać szczegóły i oznaczać wiadomości jako obsłużone. Wyróżniono dwa stany: `new` (nowa) i `handled` (obsłużona). Przy oznaczeniu zapisywany jest czas obsłużenia.

Formularz przekazuje wiadomość do trwałej skrzynki w aplikacji, nie wysyła poczty przez SMTP. Nie obsługuje odpowiedzi e-mail ani formalnych spraw ze statusem widocznym dla mieszkańca — do tego służy E-mieszkaniec. Dane kontaktowe prezentowane na stronie mają charakter demonstracyjny i są zapisane w komponencie frontendu, nie w edytowalnym panelu treści.

## 4. Role i konta użytkowników

System kont użytkowników umożliwia kontrolowanie dostępu do poszczególnych funkcjonalności aplikacji oraz rozdzielenie uprawnień pomiędzy gości, mieszkańców i administratorów. Zakres dostępnych operacji zależy od roli użytkownika, statusu jego konta oraz ważności sesji.

W rozdziale przedstawiono uprawnienia poszczególnych grup użytkowników, proces rejestracji i zatwierdzania kont, zasady logowania i wylogowania oraz mechanizmy przechowywania haseł, obsługi sesji i kontroli dostępu do chronionych zasobów aplikacji.

### 4.1. Uprawnienia użytkowników

Aplikacja rozróżnia trzy grupy użytkowników: gości, aktywnych mieszkańców i aktywnych administratorów. W tabeli `users` istnieją dwie role: `mieszkaniec` i `admin`. Gość nie jest zapisaną rolą w bazie — korzysta z aplikacji bez aktywnej sesji.

Stan konta jest niezależny od roli. Dostęp do funkcji prywatnych wymaga ważnej sesji i statusu `active`.

| Funkcja | Gość | Aktywny mieszkaniec | Aktywny administrator |
| --- | --- | --- | --- |
| Strona główna, struktura i historia | Odczyt | Odczyt | Odczyt |
| Publiczne wydarzenia, ogłoszenia, kalendarz i inwestycje | Odczyt | Odczyt | Odczyt |
| Opublikowane druki, statut i regulaminy | Odczyt i pobieranie | Odczyt i pobieranie | Odczyt i pobieranie |
| Formularz kontaktowy | Wysyłanie | Wysyłanie | Wysyłanie |
| Czat mieszkańców | Brak | Odczyt i pisanie | Odczyt, pisanie i moderacja wszystkich wiadomości |
| Utworzenie, symulacja podpisu i złożenie własnego wniosku | Brak | Tak | Brak — tworzenie wniosków wymaga roli mieszkańca |
| Odczyt własnego wniosku, historii i załączników | Brak | Tak | Odczyt wszystkich spraw w panelu administratora |
| Odczyt cudzych wniosków i załączników | Brak | Brak | Tak |
| Zmiana statusu wniosku | Brak | Brak | Tak |
| Zarządzanie wydarzeniami | Brak | Brak | Dodawanie, edycja, publikacja, ukrywanie i usuwanie |
| Zarządzanie ogłoszeniami i inwestycjami | Brak | Brak | Dodawanie, edycja, publikacja i ukrywanie |
| Zarządzanie strukturą i historią | Brak | Brak | Dodawanie, edycja i usuwanie pozycji |
| Zarządzanie katalogiem dokumentów | Brak | Brak | Dodawanie, edycja, publikacja, ukrywanie, pobieranie i usuwanie |
| Akceptacja lub odrzucenie rejestracji | Brak | Brak | Tak, dla oczekującego konta mieszkańca |
| Odczyt skrzynki kontaktowej i oznaczanie wiadomości jako obsłużonych | Brak | Brak | Tak |
| Zmiana roli, blokowanie i odblokowanie kont przez panel | Brak | Brak | Niezrealizowane w aktualnej wersji |
| Samodzielna zmiana własnego hasła przez stronę | Brak | Niezrealizowana | Niezrealizowana |

Nie ma katalogu dokumentów z dostępnością ograniczoną wyłącznie do mieszkańców. Opublikowane dokumenty są publiczne, ukrytymi zarządza administrator, natomiast prywatne załączniki wniosków są chronione niezależnie.

Kontrola uprawnień jest realizowana po stronie API Go za pomocą `RequireRole`, a nie jedynie przez ukrywanie elementów interfejsu. Bezpośrednie wpisanie adresu panelu lub wykonanie żądania poza przeglądarką nie umożliwia wykonania operacji bez wymaganej sesji i roli.

- HTTP 401 — brak ważnej aktywnej sesji.
- HTTP 403 — użytkownik nie ma wymaganej roli lub żądanie nie spełnia kontroli źródła (Origin).
- HTTP 404 — m.in. niedostępny cudzy wniosek lub załącznik, którego mieszkaniec nie jest właścicielem.

### 4.2. Rejestracja wymagająca akceptacji administratora

Publiczna rejestracja jest dostępna pod adresem `/rejestracja`. Użytkownik podaje adres e-mail, hasło i powtórzenie hasła. Frontend sprawdza zgodność obu haseł, a backend weryfikuje poprawność adresu e-mail, unikalność konta oraz długość hasła.

Serwer sam przypisuje rolę `mieszkaniec` i status `pending`. Publiczny formularz nie umożliwia wyboru roli administratora ani nadania sobie aktywnego statusu. Po rejestracji użytkownik otrzymuje w interfejsie informację o konieczności oczekiwania na decyzję administratora; sesja nie jest tworzona.

Administrator otwiera `/admin/uzytkownicy`, przegląda konta mieszkańców, korzysta z filtra statusu i akceptuje lub odrzuca rejestrację. Tylko oczekujące konto może otrzymać nową decyzję. Backend używa warunkowej aktualizacji statusu, dzięki czemu równoległe sprzeczne decyzje nie nadpisują się.

| Stan konta | Znaczenie | Logowanie i funkcje prywatne |
| --- | --- | --- |
| `pending` | Oczekiwanie na decyzję administratora. | Niedostępne; po podaniu prawidłowych danych logowania użytkownik otrzymuje informację o oczekiwaniu. |
| `active` | Konto zatwierdzone lub utworzone jako aktywne przez narzędzie konsolowe. | Dostęp zgodnie z rolą po poprawnym zalogowaniu. |
| `rejected` | Rejestracja została odrzucona. | Niedostępne; po podaniu prawidłowych danych logowania użytkownik otrzymuje informację o odrzuceniu. |

Schemat kont nie przewiduje statusu `blocked`. Panel nie obsługuje zmiany przyznanej roli, ponownego aktywowania odrzuconych kont ani blokowania kont. Rejestracja nie zbiera nazwy wyświetlanej ani adresu lokalu, więc aplikacja nie prowadzi automatycznej weryfikacji prawa do zamieszkania na osiedlu.

**Tworzenie kont przez narzędzie konsolowe**

Konto administratora oraz aktywne konto mieszkańca można utworzyć również za pomocą narzędzia `backend/cmd/create-user`. W systemie Windows, zgodnie z README, po ustawieniu zmiennych połączenia z bazą w katalogu `backend`, należy zbudować program i uruchomić go z odpowiednimi argumentami:

```powershell
go build -o .\create-user.exe ./cmd/create-user
if ($LASTEXITCODE -eq 0) {
    .\create-user.exe -email admin@example.test -role admin
    .\create-user.exe -email mieszkaniec@example.test -role mieszkaniec
}
```

Program poprosi o hasło, którego znaki nie są wyświetlane w terminalu. Utworzone konto otrzymuje wskazaną rolę i status `active`, bez oczekiwania na akceptację. Ponowne użycie istniejącego adresu e-mail powoduje błąd, nie nadpisuje konta. Nie istnieje publiczna rejestracja administratora ani formularz tworzenia innych kont przez panel administratora.

### 4.3. Logowanie, hasła i sesje

Logowanie odbywa się na stronie `/login` za pomocą adresu e-mail i hasła. Hasło przy tworzeniu konta musi mieć od 12 do 72 bajtów UTF-8. Polskie znaki mogą zajmować więcej niż jeden bajt. W bazie przechowywany jest skrót hasła wygenerowany algorytmem bcrypt z kosztem 12, a nie jego jawna postać.

Backend wyszukuje konto według adresu e-mail i porównuje hasło z zapisanym skrótem. Jeżeli dane są niepoprawne, zwraca komunikat „Nieprawidłowy e-mail lub hasło”. Po poprawnej weryfikacji hasła sprawdzany jest status konta. Sesję może uzyskać wyłącznie użytkownik ze statusem `active`.

W przypadku pomyślnego logowania backend generuje losowy token sesji, który przeglądarka otrzymuje w ciasteczku `mirmilowo_session`. W tabeli `sessions` zapisany jest skrót SHA-256 tokena, identyfikator użytkownika oraz termin wygaśnięcia.

Sesja:

- obowiązuje przez 8 godzin od zalogowania;
- pozostaje aktywna po restarcie backendu, o ile nie wygasła lub nie została usunięta;
- jest sprawdzana przy każdym żądaniu do chronionego API razem z aktualnym statusem i rolą konta;
- korzysta z ciasteczka `HttpOnly` i `SameSite=Lax`, z flagą `Secure` przy odpowiedniej konfiguracji HTTPS;
- jest usuwana po wylogowaniu, które unieważnia bieżący token i wygasza ciasteczko.

W przypadku wygaśnięcia sesji użytkownik musi zalogować się ponownie. Interfejs uzyskuje aktualny stan użytkownika przez `GET /api/auth/me`, a logowanie i wylogowanie realizują odpowiednio `POST /api/auth/login` i `POST /api/auth/logout`.

Aplikacja używa funkcji bcrypt i nie udostępnia samodzielnej zmiany hasła. Szczegóły techniczne opisano w [rozdziale 5.7](#57-uwierzytelnianie-sesje-i-bezpieczeństwo).

## 5. Technologie i struktura projektu

Rozdział przedstawia architekturę, zależności, strukturę danych i operacje API na podstawie kodu źródłowego oraz plików konfiguracyjnych. Wersje użyte w poszczególnych badaniach podano osobno w [rozdziale 7.1](#71-cel-zakres-i-środowisko-testowe).

### 5.1. Technologie

| Technologia | Zastosowanie |
| --- | --- |
| Go `1.26.0` | Backend, serwer API, walidacja, logika biznesowa, sesje, uprawnienia, narzędzia konsolowe i testy. Wersja zadeklarowana w `backend/go.mod`. |
| `net/http`, `encoding/json`, `database/sql` | Biblioteka standardowa Go: routing według metody i ścieżki, obsługa HTTP/JSON, zapytania SQL i transakcje. |
| Next.js `16.4.6` | Framework frontendowy z App Router: trasy, layout, renderowanie stron oraz przekazywanie `/api/*` do Go przez rewrites. |
| React / React DOM `19.3.1` | Komponenty interfejsu, formularze, stan sesji i reaktywne aktualizacje widoków. |
| TypeScript `5.9.3` | Typowanie komponentów, danych API, parametrów i formularzy; kontrola typów w procesie budowania oraz za pomocą `npm run typecheck`. |
| Bootstrap `5.3.8` | Siatka responsywna, nawigacja, przyciski, tabele, formularze i karty. |
| CSS | Własne style w `frontend/app/globals.css`, uzupełniające Bootstrap. Nie jest to osobny numerowany pakiet projektu. |
| Node.js / npm | Środowisko i menedżer pakietów frontendu; `engines.node` wskazuje minimum `20.9.0`. Dokładne wersje zainstalowanych Node.js i npm nie są zadeklarowane. |
| MySQL 8 / MariaDB | Relacyjny silnik bazy danych. Schemat SQL wykorzystuje InnoDB, `utf8mb4`, klucze, indeksy i ograniczenia integralności. README wskazuje MySQL 8 lub MariaDB, bez określenia konkretnej wersji instalacji. Wersje użyte w testach podano w rozdziale 7.1.2. |
| `github.com/go-sql-driver/mysql` `v1.10.1` | Sterownik umożliwiający Go komunikację z MySQL/MariaDB przez `database/sql`. |
| `golang.org/x/crypto` `v0.58.0` | Wykorzystywana biblioteka bcrypt do haszowania i porównywania haseł. |
| `golang.org/x/term` `v0.47.0` | Ukryte wprowadzanie hasła w narzędziu konsolowym `create-user`. |
| `github.com/DATA-DOG/go-sqlmock` `v1.5.2` | Atrapa bazy SQL w testach zachowania zapytań, transakcji i obsługi błędów. |
| `filippo.io/edwards25519` `v1.2.0`, `golang.org/x/sys` `v0.49.0` | Zależności pośrednie Go zapisane w `go.mod`, nie odrębne moduły funkcjonalne aplikacji. |
| `@playwright/test` `1.64.1` | Testy HTTP i przeglądarkowe, m.in. tras, wydarzeń, kont, ogłoszeń, kontaktu, wniosków, inwestycji, czatu i zarządzania treścią. |
| `@types/node` `26.6.5`, `@types/react` i `@types/react-dom` `19.3.0` | Deklaracje typów Node.js, React i React DOM używane przy sprawdzaniu TypeScript. |
| XAMPP (opcjonalnie) | Może dostarczyć lokalny serwer MySQL/MariaDB i Apache dla phpMyAdmin. Nie uruchamia aplikacji Go ani Next.js. |
| phpMyAdmin (opcjonalnie) | Import schematu i migracji oraz lokalna administracja bazą; w projekcie nie ustalono wersji narzędzia. |

Wersje zależności ustalono na podstawie plików `backend/go.mod`, `backend/go.sum`, `frontend/package.json` i `frontend/package-lock.json` (`lockfileVersion: 3`). Wersje wymienionych bezpośrednich zależności frontendu są takie same w manifeście i pliku blokady. `go.sum` przechowuje sumy kontrolne modułów. Są to wersje zadeklarowane w projekcie, nie odczyt z faktycznie uruchomionego środowiska.

Projekt nie wymaga PHP, Apache, Composer ani Docker Compose. Kalendarz i czat korzystają z komponentów React oraz zwykłych żądań HTTP — bez osobnej biblioteki kalendarza i bez WebSocketów. Ścieżki kompatybilności `/index.php` i `/src/logout.php` obsługują pliki TSX w Next.js, nie kod PHP.

### 5.2. Aktualna struktura plików

Drzewo obejmuje wszystkie 184 pliki znajdujące się w repozytorium w wersji `f6cdeaf`: kod aplikacji, konfigurację, testy, pliki SQL, dokumentację i materiały zespołu QA. Nie uwzględnia lokalnie generowanych katalogów ani plików poza repozytorium.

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
├── frontend/
│   ├── .env.example
│   ├── next-env.d.ts
│   ├── next.config.ts
│   ├── package-lock.json
│   ├── package.json
│   ├── playwright.config.ts
│   ├── tsconfig.json
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── loading.tsx
│   │   ├── not-found.tsx
│   │   ├── page.tsx
│   │   ├── [slug]/
│   │   │   └── page.tsx
│   │   ├── admin/
│   │   │   ├── czat/
│   │   │   │   └── page.tsx
│   │   │   ├── inwestycje/
│   │   │   │   └── page.tsx
│   │   │   ├── ogloszenia/
│   │   │   │   └── page.tsx
│   │   │   ├── tresci/
│   │   │   │   └── page.tsx
│   │   │   ├── uzytkownicy/
│   │   │   │   └── page.tsx
│   │   │   ├── wiadomosci/
│   │   │   │   └── page.tsx
│   │   │   ├── wnioski/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   └── wydarzenia/
│   │   │       └── page.tsx
│   │   ├── czat/
│   │   │   └── page.tsx
│   │   ├── e-mieszkaniec/
│   │   │   └── page.tsx
│   │   ├── imprezy/
│   │   │   ├── loading.tsx
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── index.php/
│   │   │   └── page.tsx
│   │   ├── inwestycje/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── kalendarz/
│   │   │   └── page.tsx
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── ogloszenia/
│   │   │   ├── page.tsx
│   │   │   ├── [slug]/
│   │   │   │   └── page.tsx
│   │   │   └── id/
│   │   │       └── [id]/
│   │   │           └── page.tsx
│   │   ├── rejestracja/
│   │   │   └── page.tsx
│   │   ├── src/
│   │   │   └── logout.php/
│   │   │       └── page.tsx
│   │   ├── wnioski/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   └── nowy/
│   │   │       └── page.tsx
│   │   └── wyloguj/
│   │       └── page.tsx
│   ├── components/
│   │   ├── admin-announcements.tsx
│   │   ├── admin-chat.tsx
│   │   ├── admin-content.tsx
│   │   ├── admin-events.tsx
│   │   ├── admin-investments.tsx
│   │   ├── admin-messages.tsx
│   │   ├── admin-users.tsx
│   │   ├── announcement-pagination.tsx
│   │   ├── auth.tsx
│   │   ├── contact-form.tsx
│   │   ├── content-pages.tsx
│   │   ├── header.tsx
│   │   ├── login-form.tsx
│   │   ├── logout-button.tsx
│   │   ├── public-announcement-detail.tsx
│   │   ├── public-announcements.tsx
│   │   ├── public-calendar.tsx
│   │   ├── public-events.tsx
│   │   ├── public-investments.tsx
│   │   ├── register-form.tsx
│   │   ├── request-form.tsx
│   │   ├── resident-chat.tsx
│   │   └── resident-requests.tsx
│   ├── lib/
│   │   ├── announcements.ts
│   │   ├── api.ts
│   │   ├── calendar.ts
│   │   ├── chat.ts
│   │   ├── content.ts
│   │   ├── events.ts
│   │   ├── investments.ts
│   │   ├── requests.ts
│   │   └── routes.ts
│   ├── public/
│   │   └── dokumenty/
│   │       ├── druk-zgloszenie-awarii.html
│   │       ├── regulamin-lokali.html
│   │       ├── regulamin-ogrodow.html
│   │       ├── regulamin-porzadku-domowego.html
│   │       ├── statut.html
│   │       ├── wniosek-parking.html
│   │       ├── wniosek-remont.html
│   │       ├── wzor-wniosek-stolarka.html
│   │       └── zmiana-danych.html
│   └── tests/
│       ├── announcements.spec.ts
│       ├── api.spec.ts
│       ├── chat.spec.ts
│       ├── contact.spec.ts
│       ├── content.spec.ts
│       ├── events.spec.ts
│       ├── investments.spec.ts
│       ├── requests.spec.ts
│       └── routes.spec.ts
└── raporty-testow/
    ├── KAN-51_Raport_wersja_bazowa.docx
    ├── KAN-52_Raport_regresja_BUG-08-13.docx
    ├── KAN-53_Macierz_wymagan.xlsx
    ├── KAN-53_Raport_macierz_wymagan.docx
    ├── KAN-54_Raport_konta_i_role.docx
    ├── KAN-55_Raport_moduly_publiczne.docx
    ├── KAN-56_Raport_e-mieszkaniec.docx
    ├── KAN-57_Raport_czat_i_kalendarz.docx
    ├── KAN-58_Raport_testy_i_integracja.docx
    ├── KAN-59_Raport_wydajnosc.docx
    ├── KAN-60_Raport_debugowanie.docx
    ├── KAN-61_Raport_regresja_8bd4087.docx
    ├── KAN-62_Raport_czyste_stanowisko.docx
    ├── Raport_Przeglad_Funkcji_Mirmilowo.docx
    └── README.md
```

Katalogi `node_modules` i `.next` powstają lokalnie po zainstalowaniu zależności i uruchomieniu lub zbudowaniu frontendu.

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
| [Dokumentacja projektu](#spis-treści) | Funkcje, role, technologie, instalacja oraz wyniki analizy dynamicznej. |
| [raporty-testow/](raporty-testow/) | Raporty KAN-51–KAN-62, [macierz wymagań][matrix] i [przegląd funkcji][screens]. |
| [docs/API.md](docs/API.md) | Opis interfejsu HTTP; przy ocenie dostępności operacji rozstrzygający jest router w `app.go`. |
| [docs/MIGRACJA.md](docs/MIGRACJA.md) | Informacje dotyczące migracji wcześniejszej aplikacji. |
| [docs/PLAN_PRAC.md](docs/PLAN_PRAC.md) | Historyczny plan po migracji. Aktualny stan poszczególnych etapów przedstawia [rozdział 2.1](#21-postęp-według-etapów). |
| [docs/WERYFIKACJA.md](docs/WERYFIKACJA.md) | Historyczne wyniki z 26 października 2026 r. Nowsze wyniki weryfikacji zawierają [KAN-61][qa61] i [KAN-62][qa62]. |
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

W bazie przechowywany jest wyłącznie skrót hasła.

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

Przekazanie `signature_simulated: true` zapisuje znacznik czasu symulacji, bez rzeczywistego podpisu ani połączenia z Profilem Zaufanym.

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

Instrukcja opisuje przygotowanie i uruchomienie lokalnego środowiska aplikacji Mirmiłowo w systemie Windows z wykorzystaniem PowerShell. Aplikacja składa się z bazy MySQL/MariaDB, backendu Go i frontendu Next.js. Podczas korzystania z portalu wszystkie trzy komponenty muszą pozostać uruchomione.

### 6.1. Wymagania systemowe i przygotowanie projektu

Przed rozpoczęciem instalacji należy przygotować:

- **Go 1.26.0 lub nowszy** – kompilacja i uruchomienie backendu ([instalator](https://go.dev/dl/));
- **Node.js 20.9.0 lub nowszy wraz z npm** – instalacja zależności i uruchomienie frontendu ([instalator](https://nodejs.org/)); zalecana wersja LTS;
- **MySQL 8 lub MariaDB** – baza danych, np. z pakietu XAMPP;
- **Windows PowerShell** i przeglądarkę internetową;
- dostęp do Internetu podczas pierwszego pobierania zależności;
- opcjonalnie Git, jeżeli projekt pobierany jest przez klonowanie repozytorium.

Projekt można pobrać z GitHuba jako archiwum ZIP (Code → Download ZIP) i rozpakować do wybranego folderu albo, po zainstalowaniu Git, sklonować repozytorium z adresu HTTPS dostępnego w jego zakładce Code:

```powershell
git clone (Read-Host 'Adres HTTPS repozytorium') spoldzielnia_mieszkaniowa
cd spoldzielnia_mieszkaniowa
```

W przypadku ZIP-a należy otworzyć rozpakowany katalog zawierający `backend`, `frontend`, `database` i `README.md`. Nie trzeba umieszczać projektu w `htdocs`. Apache, PHP i Composer nie obsługują aplikacji Go/Next.js; Apache może służyć wyłącznie do otwarcia phpMyAdmin.

Dostępność narzędzi sprawdza się w PowerShell:

```powershell
go version
node --version
npm.cmd --version
```

Jeżeli polecenia nie są rozpoznawane, należy sprawdzić instalację narzędzi i ustawienie `PATH`, następnie otworzyć nowe okno PowerShell.

Do instalacji należy przygotować trzy oddzielne okna lub karty PowerShell, początkowo otwarte w katalogu głównym projektu:

| Terminal | Katalog po przejściu | Przeznaczenie |
| --- | --- | --- |
| 1 | `backend` | Kompilacja i uruchomienie backendu. |
| 2 | `backend` | Utworzenie kont, kontrola API i testy Go. |
| 3 | `frontend` | Instalacja zależności i uruchomienie Next.js. |

### 6.2. Przygotowanie bazy danych

W przypadku XAMPP uruchomić usługę MySQL/MariaDB oraz Apache, jeżeli wykorzystywane jest phpMyAdmin.

1. Otworzyć `http://localhost/phpmyadmin`.
2. Utworzyć pustą bazę `mirmilowo` z porównywaniem `utf8mb4_unicode_ci`.
3. Wybrać tę bazę w lewym panelu i w zakładce **Import** zaimportować `database/schema.sql`.
4. Do demonstracji i pełnego zestawu testów Playwright zaimportować do tej samej bazy `database/seed.sql`. Wymagania dotyczące danych testowych wyjaśnia [rozdział 6.7.2](#672-automatyczne-testy-przeglądarkowe-playwright).

Alternatywnie można uruchomić klienta MySQL/MariaDB w PowerShell. Dla typowej instalacji XAMPP polecenie ma postać:

```powershell
& 'C:\xampp\mysql\bin\mysql.exe' --default-character-set=utf8mb4 -u root -p
```

W razie potrzeby należy dostosować ścieżkę i nazwę użytkownika, a na monit o hasło podać własne hasło bazy (w lokalnej instalacji bez hasła nacisnąć Enter). W konsoli SQL wykonać poniższe polecenia. Ścieżki należy zastąpić pełnymi, rzeczywistymi ścieżkami do plików w rozpakowanym projekcie:

```sql
CREATE DATABASE IF NOT EXISTS mirmilowo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mirmilowo;
SOURCE C:/sciezka/do/projektu/database/schema.sql;
SOURCE C:/sciezka/do/projektu/database/seed.sql;
```

Przy imporcie klientem konsolowym należy używać kodowania `--default-character-set=utf8mb4`. Plik `schema.sql` tworzy 14 tabel, a `seed.sql` dodaje fikcyjne dane, w tym 4 wydarzenia, 2 ogłoszenia, 5 dokumentów, strukturę i historię spółdzielni. Nie tworzy kont użytkowników i nie zawiera wspólnych haseł.

#### 6.2.1. Limit rozmiaru przesyłanych plików

W konfiguracji MySQL/MariaDB (w typowej instalacji XAMPP `C:\xampp\mysql\bin\my.ini`), w sekcji `[mysqld]`, należy ustawić wartość `max_allowed_packet=16M` lub pozostawić wyższą. Po zapisaniu konfiguracji zrestartować usługę MySQL/MariaDB. Z poziomu phpMyAdmin lub klienta SQL wykonać:

```sql
SHOW TABLES;
SHOW VARIABLES LIKE 'max_allowed_packet';
```

Oczekiwany rezultat: 14 tabel oraz `max_allowed_packet` co najmniej 16777216 bajtów (16 MiB). Ustawienie jest istotne dla dokumentów do 10 MiB i załączników wniosków do 5 MiB na plik. Testy na domyślnym XAMPP z limitem 1 MiB wykazały odrzucanie większych załączników; po ustawieniu 16 MiB cały zestaw 78 przypadków API wniosków został zaliczony.

#### 6.2.2. Nowa baza, migracje i dane testowe

Do uruchomienia pustej aplikacji wystarcza `schema.sql`. Do pokazu oraz pełnego zestawu testów przeglądarkowych należy przygotować także dane demonstracyjne. Nie należy ponownie uruchamiać wszystkich migracji na bazie utworzonej z aktualnego schematu. Przy aktualizacji istniejącej bazy wykonać kopię zapasową, a następnie zastosować wyłącznie brakujące migracje z `database/migrations/` w kolejności numeracji. Migracje mają numery 001–007 i 010–014; w testach stwierdzono, że migracje 011 i 013 nie są idempotentne. Ponowny import `schema.sql` nie aktualizuje istniejących tabel.

Na potrzeby testów i demonstracji zaleca się utworzenie oddzielnej pustej bazy, np. `mirmilowo_demo` albo `mirmilowo_qa`. Należy wówczas wskazać tę samą nazwę w zmiennej `DB_NAME` we wszystkich terminalach używanych do obsługi backendu i kont. Nie należy przeprowadzać pokazów ani testów modyfikujących dane na rzeczywistej bazie użytkowników.

### 6.3. Konfiguracja zmiennych i uruchomienie backendu

Backend odczytuje zmienne środowiskowe procesu. Plik `backend/.env.example` pełni funkcję przykładu konfiguracji, a Go nie wczytuje automatycznie pliku `.env`.

| Zmienna | Domyślna wartość | Zastosowanie |
| --- | --- | --- |
| `DB_ADDR` | `127.0.0.1:3306` | Adres i port MySQL/MariaDB. |
| `DB_NAME` | `mirmilowo` | Nazwa bazy danych. |
| `DB_USER` | `root` | Użytkownik bazy danych. |
| `DB_PASSWORD` | Pusta wartość | Hasło użytkownika bazy danych. |
| `HTTP_ADDR` | `127.0.0.1:8080` | Adres nasłuchiwania backendu Go. |
| `APP_ORIGIN` | `http://localhost:3000` | Dozwolony origin frontendu, używany m.in. podczas kontroli żądań zmieniających dane. |
| `COOKIE_SECURE` | `false` dla lokalnego HTTP | Przy HTTPS atrybut Secure ciasteczka włącza się automatycznie; wartość `true` może go dodatkowo wymusić. |
| `API_INTERNAL_URL` | `http://127.0.0.1:8080` | Zmienna frontendu Next.js wskazująca adres backendu do przekazywania żądań `/api`. |

W terminalu 1, otwartym w głównym katalogu projektu, wykonać:

```powershell
cd backend
$env:DB_ADDR = "127.0.0.1:3306"
$env:DB_NAME = "mirmilowo"
$env:DB_USER = "root"
$env:DB_PASSWORD = ""
$env:HTTP_ADDR = "127.0.0.1:8080"
$env:APP_ORIGIN = "http://localhost:3000"
$env:COOKIE_SECURE = "false"
```

Konfiguracja odpowiada lokalnej instalacji XAMPP z kontem `root` bez hasła. Nie należy stosować takiej konfiguracji przy publicznym wdrożeniu. Jeżeli baza wymaga hasła, można podać je niewidocznie w PowerShell przed uruchomieniem programu:

```powershell
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Haslo bazy danych' -AsSecureString)).Password
```

Jeżeli baza działa pod innym adresem lub na innym koncie, należy odpowiednio zmienić zmienne `DB_*`. Zmienne ustawione przez `$env:` obowiązują w danym procesie PowerShell i uruchamianych przez niego procesach potomnych. Niezależnie otwarty terminal wymaga ich ponownego ustawienia. Hasła nie powinny być zapisywane w kodzie, repozytorium ani raportach.

Skompilować i uruchomić serwer:

```powershell
go build -o .\server.exe ./cmd/server
if ($LASTEXITCODE -eq 0) { .\server.exe }
```

Pierwsza kompilacja pobiera brakujące zależności Go zgodnie z konfiguracją modułu. Po poprawnym uruchomieniu pojawi się komunikat zawierający:

```text
Mirmiłowo API: 127.0.0.1:8080; frontend: http://localhost:3000
```

Terminal 1 musi pozostać otwarty. W terminalu 2 sprawdzić połączenie backendu z bazą:

```powershell
Invoke-RestMethod http://127.0.0.1:8080/api/health
```

Przy prawidłowym połączeniu pole `ok` ma wartość `True`. W przypadku zmiany kodu zatrzymać backend kombinacją `Ctrl+C`, ponownie wykonać kompilację i uruchomić serwer. Przy zmianie zmiennych środowiskowych należy ponownie uruchomić proces z nową konfiguracją.

### 6.4. Tworzenie kont użytkowników

W terminalu 2 przejść do katalogu `backend` i ponownie ustawić takie same zmienne połączenia z bazą jak w terminalu 1:

```powershell
cd backend
$env:DB_ADDR = "127.0.0.1:3306"
$env:DB_NAME = "mirmilowo"
$env:DB_USER = "root"
$env:DB_PASSWORD = ""
```

Jeżeli baza wymaga hasła, wprowadzić je tak jak w punkcie 6.3. W przypadku oddzielnej bazy demonstracyjnej użyć jej nazwy zamiast `mirmilowo`.

Skompilować narzędzie `create-user` i utworzyć konta potrzebne do demonstracji:

```powershell
go build -o .\create-user.exe ./cmd/create-user
if ($LASTEXITCODE -eq 0) {
    .\create-user.exe -email admin@example.test -role admin
    .\create-user.exe -email mieszkaniec@example.test -role mieszkaniec
}
```

Każde polecenie osobno poprosi o hasło, które należy wpisać w interaktywnym terminalu. Hasło nie jest widoczne podczas wpisywania i musi zawierać od 12 do 72 bajtów (znaki wielobajtowe mogą zajmować więcej niż jeden bajt). W bazie przechowywany jest hash bcrypt z kosztem 12, a nie hasło jawne.

Podane adresy e-mail są fikcyjne. Należy ustalić własne, różne hasła dla kont. Konta tworzone narzędziem `create-user` są od razu aktywne. Powtórzenie polecenia dla istniejącego adresu zwraca błąd zamiast nadpisania jego hasła lub roli.

Jeżeli planowane są pełne testy automatyczne, należy utworzyć także drugiego aktywnego mieszkańca, potrzebnego do sprawdzenia izolacji wniosków i załączników:

```powershell
.\create-user.exe -email drugi.mieszkaniec@example.test -role mieszkaniec
```

Mieszkaniec może również zarejestrować się samodzielnie przez `/rejestracja`. Tak utworzone konto pozostaje oczekujące do czasu akceptacji przez administratora w `/admin/uzytkownicy`.

### 6.5. Uruchomienie frontendu Next.js

W terminalu 3, otwartym w katalogu głównym projektu, wykonać:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

`npm ci` instaluje zależności zgodnie z `package-lock.json`. `npm run dev` uruchamia frontend w trybie deweloperskim. Na Windows można używać `npm` lub `npm.cmd`; druga forma pozwala uniknąć problemu z blokowaniem skryptu `npm.ps1` w PowerShell.

Po poprawnym uruchomieniu otworzyć `http://localhost:3000`. Formularz logowania znajduje się pod `http://localhost:3000/login`. Terminale 1 i 3 oraz baza danych muszą pozostać uruchomione. Terminal 2 można wykorzystać do diagnostyki.

| Komponent | Domyślny adres |
| --- | --- |
| Frontend Next.js | `http://localhost:3000` |
| Backend Go | `http://127.0.0.1:8080` |
| MySQL/MariaDB | `127.0.0.1:3306` |
| phpMyAdmin (opcjonalnie) | `http://localhost/phpmyadmin` |

Przeglądarka wysyła żądania do `/api` na adres frontendu, a Next.js przekazuje je do backendu Go, który komunikuje się z bazą danych. Nie należy otwierać aplikacji jako plików HTML ani przez adres katalogu Apache.

Origin obejmuje protokół, host i port. `localhost` oraz `127.0.0.1` są różnymi originami, dlatego `APP_ORIGIN` musi dokładnie odpowiadać adresowi używanemu w przeglądarce (bez końcowego ukośnika). Jeśli port 3000 jest zajęty, należy go zwolnić albo wybrać inny port frontendu (np. `npm.cmd run dev -- --port 3001`, a w trybie produkcyjnym `npm.cmd start -- --port 3001`) i odpowiednio zmienić `APP_ORIGIN` na `http://localhost:3001`, po czym ponownie uruchomić backend. W przypadku testów zmienić również `E2E_BASE_URL`.

Przy ustawieniach domyślnych frontend nie wymaga pliku `.env.local`. Jeżeli zmieniono adres backendu, w katalogu `frontend` skopiować przykładową konfigurację (tylko jeśli plik `.env.local` jeszcze nie istnieje):

```powershell
Copy-Item .env.example .env.local
```

W `.env.local` ustawić `API_INTERNAL_URL` na rzeczywisty adres backendu, np. `http://127.0.0.1:8081` dla backendu nasłuchującego na porcie 8081. Zmiana adresu wymaga ponownego uruchomienia Next.js, a w trybie produkcyjnym także ponownego wykonania buildu.

### 6.6. Testowanie i uruchomienie wersji produkcyjnej

W katalogu `backend`, w osobnym terminalu, można uruchomić:

```powershell
go test ./...
go vet ./...
go build ./cmd/server ./cmd/create-user
```

Polecenia wykonują testy Go, analizę kodu i sprawdzenie kompilacji obu programów. Testy z atrapą SQL nie zastępują próby z działającą bazą.

Aby uruchomić lokalną wersję produkcyjną, zatrzymać tryb deweloperski w terminalu 3 (`Ctrl+C`). Przy zainstalowanych zależnościach (`npm.cmd ci`) w katalogu `frontend` wykonać kolejno:

```powershell
npm.cmd run build
if ($LASTEXITCODE -eq 0) {
    npm.cmd run typecheck
    if ($LASTEXITCODE -eq 0) { npm.cmd start }
}
```

`npm run build` przygotowuje zoptymalizowany build aplikacji w `.next`, a `npm start` uruchamia wcześniej skompilowaną wersję. Oddzielne sprawdzenie typów wykonywane jest po buildzie, który generuje również pliki typów Next.js. W przypadku błędu nie należy uruchamiać nieudanej kompilacji. Backend nadal działa z wcześniej skompilowanego pliku `server.exe`. Tryby `dev` i `start` nie powinny działać jednocześnie na tym samym porcie.

Po uruchomieniu sprawdzić oba adresy w osobnym terminalu:

```powershell
Invoke-RestMethod http://127.0.0.1:8080/api/health
Invoke-RestMethod http://localhost:3000/api/health
```

W obu przypadkach oczekiwany wynik to `ok = True`. Drugi adres potwierdza również działanie przekazywania żądań przez proxy Next.js.

Tryb produkcyjny opisany w instrukcji oznacza lokalne uruchomienie produkcyjnego buildu aplikacji, nie publiczne wdrożenie. Publiczne udostępnienie wymaga odrębnej konfiguracji HTTPS, infrastruktury i odpowiednio ograniczonego konta bazy danych.

### 6.7. Weryfikacja działania aplikacji

#### 6.7.1. Weryfikacja ręczna

Po uruchomieniu komponentów należy:

1. Otworzyć stronę główną i sprawdzić menu, przykładowe wydarzenia oraz dokumenty.
2. Zalogować się na konto administratora i mieszkańca, używając niezależnych sesji przeglądarki.
3. Sprawdzić komunikat po wpisaniu błędnego hasła oraz brak dostępu mieszkańca do panelu administratora.
4. Odświeżyć stronę i sprawdzić zachowanie ważnej sesji po restarcie backendu.
5. Wylogować użytkownika i otworzyć w tej samej sesji przeglądarki `http://localhost:3000/api/auth/me`; oczekiwana odpowiedź: `{"user":null}`.
6. Sprawdzić menu na urządzeniu mobilnym oraz widok dla nieistniejącego adresu.
7. Wykonać [scenariusz demonstracji z rozdziału 6.8.1](#681-demonstracja-aplikacji), obejmujący najważniejsze funkcje gościa, mieszkańca i administratora.

#### 6.7.2. Automatyczne testy przeglądarkowe (Playwright)

Testy modyfikują dane. Należy je uruchomić na oddzielnej bazie, przy działającym backendzie i produkcyjnym buildzie frontendu. Do pełnego przebiegu należy zaimportować `database/schema.sql` oraz `database/seed.sql` na pustej bazie i utworzyć konta opisane w rozdziale 6.4.

Sam schemat wystarcza do uruchomienia pustej aplikacji. Test pobierania dokumentów w [routes.spec.ts](frontend/tests/routes.spec.ts) korzysta jednak z rzeczywistych danych. W obu katalogach (`/druki` i `/regulaminy`) oczekuje opublikowanych plików HTML z nagłówkiem `<h1>`. Przy własnych danych testowych trzeba zapewnić równoważną zawartość.

Aby zainstalować Chromium, wykonać poniższe polecenie w nowym oknie PowerShell w katalogu `frontend`.

```powershell
npx.cmd playwright install chromium
```

Następnie ustawić dane wcześniej utworzonych kont i uruchomić testy. Hasła należy wpisać w pojawiających się monitach, nie w treści poleceń:

```powershell
$env:E2E_BASE_URL = "http://localhost:3000"
$env:E2E_ADMIN_EMAIL = "admin@example.test"
$env:E2E_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Haslo administratora' -AsSecureString)).Password
$env:E2E_RESIDENT_EMAIL = "mieszkaniec@example.test"
$env:E2E_RESIDENT_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Haslo mieszkanca' -AsSecureString)).Password
$env:E2E_OTHER_RESIDENT_EMAIL = "drugi.mieszkaniec@example.test"
$env:E2E_OTHER_RESIDENT_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Haslo drugiego mieszkanca' -AsSecureString)).Password
npm.cmd run test:e2e
```

Drugi mieszkaniec musi być odrębnym, aktywnym kontem. Bez `E2E_OTHER_RESIDENT_EMAIL` i `E2E_OTHER_RESIDENT_PASSWORD` test dostępu do cudzych wniosków z `frontend/tests/requests.spec.ts` zostanie pominięty. Opcjonalnie można wskazać własny plik wykonywalny Chromium/Chrome w zmiennej `E2E_CHROMIUM_PATH` zamiast pobierania Chromium. Po zakończeniu testów zamknąć okno PowerShell z danymi testowymi lub usunąć zmienne zawierające hasła. Nie zapisywać ich w plikach repozytorium.

Szczegółowe wyniki badań znajdują się w rozdziale 7.

#### 6.7.3. Najczęstsze problemy podczas uruchomienia

| Problem | Sposób postępowania |
| --- | --- |
| Brak połączenia backendu z bazą | Sprawdzić działanie MySQL/MariaDB, `DB_ADDR`, `DB_NAME`, dane konta i import schematu. |
| Błąd logowania lub odrzucenie żądania z powodu Origin | Sprawdzić rzeczywisty adres przeglądarki, port i `APP_ORIGIN`; sprawdzić status konta i użycie lokalnie `COOKIE_SECURE=false`. |
| Frontend nie może skontaktować się z API | Sprawdzić bezpośrednio `/api/health` backendu, a następnie `/api/health` przez Next.js; zweryfikować `API_INTERNAL_URL`. |
| Problem z większymi plikami | Sprawdzić `max_allowed_packet` w MySQL/MariaDB oraz limity aplikacji. |
| Zablokowany `npm.ps1` | Użyć odpowiednika `npm.cmd` lub `npx.cmd`. |
| Windows blokuje `asm.exe`, `server.exe` lub `create-user.exe` | Skorzystać z części diagnostycznej [README](README.md#windows-blokuje-asmexe); nie obchodzić zasad bezpieczeństwa komputera. |

### 6.8. Scenariusz demonstracji i potwierdzenie odtwarzalności instalacji

#### 6.8.1. Demonstracja aplikacji

Pokaz wykorzystuje fikcyjne dane z `database/seed.sql` oraz dane wprowadzone w trakcie demonstracji. Konta są tworzone lokalnie, z indywidualnie wybranymi hasłami. Demonstrację prowadzi się w trybie produkcyjnym z trzema niezależnymi sesjami przeglądarki.

| Rola | Zakres demonstracji |
| --- | --- |
| Gość | Strona główna, nawigacja, struktura i historia, wydarzenia, przetargi i wynajem, kalendarz, inwestycje, dokumenty, kontakt i rejestracja. |
| Mieszkaniec | Logowanie po akceptacji konta, czat, złożenie wniosku z fikcyjnym załącznikiem i symulacją podpisu, odczyt zmienionego statusu. |
| Administrator | Akceptacja konta, zarządzanie wydarzeniami, ogłoszeniami, treścią i inwestycjami, moderacja czatu, obsługa wniosków i wiadomości kontaktowych. |

**Przebieg pokazu na fikcyjnych danych**

Przed pokazem przygotować oddzielną bazę `mirmilowo_demo` (import schematu i danych demonstracyjnych), ustawić jej nazwę w `DB_NAME` oraz uruchomić produkcyjny frontend i backend zgodnie z punktami 6.2–6.6. Utworzyć aktywne konta `admin@example.test` i `mieszkaniec@example.test`, z różnymi hasłami wpisanymi w terminalu. Przygotować trzy oddzielne profile przeglądarki (gość, administrator, mieszkaniec). Nowe konto do rejestracji: `nowy.mieszkaniec@example.test`. Do wniosku przygotować własny obraz PNG, np. z napisem „DEMO – fikcyjna usterka oświetlenia”, o rozmiarze do 5 MiB. Nie są potrzebne dodatkowe pliki ani skrypty spoza repozytorium.

| Krok | Rola | Czynność i dane demonstracyjne | Oczekiwany rezultat |
| --- | --- | --- | --- |
| 1 | Gość | Otworzyć `/`, przejść przez menu i kafelki, sprawdzić widok mobilny. | Dostępna nawigacja do poszczególnych modułów. |
| 2 | Gość | Otworzyć `/struktura`, `/historia`, `/druki` i `/regulaminy`; pobrać i otworzyć demonstracyjny dokument HTML. | Widoczne informacje i katalogi; początkowe dokumenty z `seed.sql` zawierają nagłówki, nie pełne formularze. |
| 3 | Gość | Zarejestrować nowe konto z podanym fikcyjnym e-mailem i hasłem; spróbować się zalogować przed akceptacją. | Konto oczekuje na decyzję, logowanie nie tworzy sesji. |
| 4 | Administrator / mieszkaniec | Zalogować się przez `/login`, zatwierdzić nowe konto w `/admin/uzytkownicy`, następnie zalogować się jako zatwierdzony mieszkaniec. Spróbować otworzyć panel administratora jako mieszkaniec. | Aktywne konto uzyskuje dostęp do funkcji mieszkańca, ale nie do operacji administracyjnych. |
| 5 | Administrator / gość | W `/admin/tresci` dodać wpis historii „DEMO – Rozwój osiedla”, rok 2026, opis fikcyjny, zapisać. W katalogu „Druki” dodać dokument „DEMO – Wzór zgłoszenia awarii”, kategoria DEMO, przeznaczenie fikcyjne, wybierając istniejący plik `frontend/public/dokumenty/druk-zgloszenie-awarii.html`; opublikować. | Uzupełniony wpis historii i pełniejszy wzór dokumentu są dostępne w `/historia` oraz `/druki`. |
| 6 | Administrator / gość | W `/admin/wydarzenia` dodać i opublikować „DEMO – Warsztaty osiedlowe”, opis i fikcyjną lokalizację, datę w przyszłym miesiącu, godz. 17:00–19:00. Otworzyć `/imprezy` jako gość. | Wydarzenie widoczne na liście nadchodzących imprez i w szczegółach. |
| 7 | Administrator / gość | W `/admin/ogloszenia` utworzyć i opublikować przetarg „DEMO – Remont chodnika” z przyszłym terminem i statusem „Ogłoszony”, oraz ofertę „DEMO – Lokal”, 40 m², 1500 zł/mies., dostępna, fikcyjny kontakt `biuro@example.test`. Otworzyć `/przetargi` i `/wynajem`, użyć filtrów. | Obie oferty widoczne publicznie, filtry ograniczają wyniki. |
| 8 | Gość | Otworzyć `/kalendarz`, przejść do miesiąca z nowymi wpisami, wybrać filtry wydarzeń i terminów przetargów. | Widoczne opublikowane wydarzenie i termin przetargu; pozostałych kategorii kalendarz nie obsługuje. |
| 9 | Administrator / gość | W `/admin/inwestycje` utworzyć „DEMO – Modernizacja oświetlenia”, opis, status „W realizacji”, postęp 40%, opublikować i zmienić postęp na 75%. Otworzyć `/inwestycje` jako gość. | Widoczna opublikowana inwestycja z postępem 75%. Dane startowe nie zawierają inwestycji. |
| 10 | Mieszkaniec / administrator | W `/czat` wysłać „DEMO – Kiedy odbędą się warsztaty?”. W `/admin/czat` ukryć wiadomość, następnie ją przywrócić. W razie potrzeby ponownie otworzyć widok czatu. | Wiadomość trafia do historii; moderacja zmienia publiczną widoczność bez usuwania zapisu z bazy. |
| 11 | Mieszkaniec | W `/wnioski/nowy` wybrać „Awaria lub naprawa”, temat „DEMO – Oświetlenie klatki A”, opis fikcyjny, dodać własny PNG, zaznaczyć symulację podpisu i wysłać. | Wniosek otrzymuje numer i status „Wysłany”; w szczegółach widoczne są dane i załącznik. |
| 12 | Administrator / mieszkaniec | W `/admin/wnioski` otworzyć wniosek, pobrać załącznik, zmienić status na „W trakcie”, następnie „Zakończony”. Mieszkaniec odświeża `/wnioski` lub szczegóły swojej sprawy. W osobnej sesji wcześniej utworzonego mieszkańca spróbować otworzyć adres tego wniosku i jego załącznika. | Mieszkaniec widzi zmieniony status i historię; cudze wnioski i załączniki pozostają niedostępne. |
| 13 | Gość / administrator | W `/kontakt` wysłać wiadomość: Jan Testowy, `kontakt@example.test`, temat „DEMO – Pytanie o warsztaty”, treść fikcyjna. W `/admin/wiadomosci` oznaczyć wiadomość jako obsłużoną. | Wiadomość zostaje zapisana w skrzynce administratora i uzyskuje status „Obsłużona”; formularz nie wysyła e-maila. |
| 14 | Mieszkaniec | Odświeżyć stronę po restarcie backendu (w ramach ważności sesji), wylogować się i ponownie otworzyć chroniony widok. | Sesja pozostaje ważna po restarcie, a po wylogowaniu dostęp wymaga ponownego logowania. |

Przed powtórzeniem pokazu użyć świeżej bazy demonstracyjnej lub nowych, unikalnych adresów i tytułów. Powyższe kroki opisują oczekiwane rezultaty, nie są deklaracją ponownego wykonania scenariusza. Przegląd 33 ekranów wersji `8bd4087` dokumentuje [raport przeglądu funkcji][screens].

#### 6.8.2. Wynik niezależnej próby instalacji

16.12.2026 w ramach KAN-62 (QA-12) przeprowadzono instalację wersji `8bd4087` według README na świeżym klonie repozytorium i przy pustych pamięciach podręcznych Go oraz npm. Wykorzystano oddzielną bazę `mirmilowo_kan62_qa`, porty 8080 i 3000 oraz wcześniej zainstalowane Go, Node.js i XAMPP. Nie testowano instalacji samych narzędzi od podstaw. Limit pakietu bazy ustawiono tymczasowo na 16 MiB, a nie przez trwałą zmianę `my.ini`.

| Etap | Udokumentowany wynik |
| --- | --- |
| Pobranie projektu | Świeży klon; około 2 s. |
| Przygotowanie bazy | 14 tabel, 4 wydarzenia, 2 ogłoszenia, 5 dokumentów oraz struktura i historia. |
| Kompilacja i start backendu | Zaliczone; około 17 s, health zwraca `ok = True`. |
| Tworzenie kont | Aktywny administrator i mieszkaniec; ponowienie istniejącego e-maila nie nadpisuje konta. |
| Instalacja zależności frontendu | `npm ci`: 32 pakiety w około 22 s. |
| Uruchomienie frontendu | Tryb deweloperski i produkcyjny działają. |
| Testy i kompilacja | `go test`, `go vet`, build i typecheck bez błędów. |
| Test ręczny | Logowanie, role, trwałość sesji, wylogowanie i menu mobilne zaliczone. |
| Playwright | 46 zaliczonych, 1 pominięty z powodu braku danych drugiego mieszkańca. |
| Nieistniejąca strona | Wyświetla widok błędu 404, lecz zwraca HTTP 200 (B-62-1). |

W KAN-62 aplikację uruchomiono bez zmiany kodu. Oprócz osobnej bazy i tymczasowego ustawienia limitu pakietu użyto skryptu do wpisania hasła w konsoli oraz zainstalowanej przeglądarki wskazanej przez `E2E_CHROMIUM_PATH`. Raport dotyczy wcześniejszej wersji instrukcji w README. W aktualnej instrukcji uwzględniono sposób pobrania projektu oraz dane drugiego mieszkańca (rozdziały 6.1, 6.4 i 6.7.2). Zespół QA nie odnotował ponownego przebiegu według tej rozszerzonej instrukcji.

**Dowód:** [raport KAN-62 – instalacja na czystym stanowisku](raporty-testow/KAN-62_Raport_czyste_stanowisko.docx).

## 7. Analiza dynamiczna aplikacji

Analiza dynamiczna obejmuje weryfikację działania aplikacji podczas wykonywania kodu: od pojedynczych funkcji i operacji na danych, przez współpracę komponentów, aż po pełne scenariusze użytkowników oraz pomiary wydajności. Jej celem jest ustalenie zgodności zachowania systemu z założeniami, wykrycie usterek oraz ocena skuteczności wprowadzanych poprawek.

### 7.1. Cel, zakres i środowisko testowe

Badania objęły testy jednostkowe, integracyjne, funkcjonalne, wydajnościowe, debugowanie oraz ocenę narzędzi. Rozdziały 7.2–7.7 odpowiadają kolejno punktom 2–7 sekcji „Treści programowe” sylabusa. Wykorzystano testy autorów i dodatkowy pakiet QA. Sprawdzano zachowania poprawne, błędne dane, wartości graniczne, kontrolę dostępu, współbieżność, awarie oraz instalację od podstaw.

#### 7.1.1. Wersje aplikacji i etapy weryfikacji

| Wersja | Data badań / raportu | Zakres i uwagi |
| --- | --- | --- |
| v1 i v2 (wersja `2d2ddfd` dla v2) | Wcześniejsze rundy | Historyczne zestawy API obejmują odpowiednio 82 i 26 przypadków. Wyniki ich ponownego uruchomienia opisano w rozdziale 7.3.3. |
| `db39d55` | 1.12.2026 | Przebieg bazowy KAN-51; lokalna korekta dwóch błędnych ścieżek plików Go, bez zmian logiki. |
| `4cf1be6` | 14.12.2026 | Większość testów KAN-52–KAN-60; wersja wybrana ze względu na błąd kompilacji nowszego main. |
| `67b32e8` | 14.12.2026 | Kod z 13.12.2026; brak poprawnych handlerów HTTP czatu. W KAN-57 osobno testowano jego repozytorium danych; w raporcie `docs/WYNIKI.md` użyto kopii z pustymi handlerami. |
| `8bd4087` | 16.12.2026 | Końcowa regresja KAN-61, instalacja KAN-62 i przegląd 33 ekranów w produkcyjnym buildzie. Kod z 15.12.2026, kompilujący się bez korekt. |

Ostatnia udokumentowana regresja i próba instalacji dotyczą `8bd4087`. Porównano zawartość dwóch archiwów źródłowych oznaczonych w metadanych ZIP pełnymi identyfikatorami `8bd40877f79c4a87ccf19201043170d9aba4fefd` i `f6cdeaf7105fb49cf58f162461fea40b704b3b11`. Pierwsze zawiera 169 plików, drugie 184. Wszystkie 157 plików w `backend/`, `frontend/` i `database/` są identyczne bajtowo; spośród pozostałych plików zmieniono tylko `DOKUMENTACJA.md`, a w `raporty-testow/` dodano 15 plików. Nie usunięto żadnego pliku. Wyniki badań nadal odnoszą się do testowanego `8bd4087`. Porównanie archiwów potwierdza zgodność kodu, nie zastępuje nowej regresji ani sprawdzenia instalacji na `f6cdeaf`.

Historyczne podsumowanie v2 nie stanowi części aktualnej macierzy. Według uwagi do tabeli 7.3 raportu v2 rozkład wynosi 7 wymagań spełnionych, 1 niespełnione i 1 niezweryfikowane (7/9, nie 8/9). Oryginału tabeli nie ma w repozytorium, dlatego jest to wyjaśnienie rozbieżności, a nie niezależnie potwierdzony wynik.

Identyfikatory KAN odnoszą się do zadań w Jirze, TS do scenariuszy w [macierzy][matrix], a F1–F11 do grup funkcji portalu. W tabelach z wynikami rozróżniono wyniki poszczególnych przebiegów i zbiorczy stan macierzy.

#### 7.1.2. Środowisko, konfiguracja i dane

| Element | Stanowisko QA (KAN-51/52, KAN-59) | Dodatkowe stanowisko (`docs/WYNIKI.md`, 14.12.2026) |
| --- | --- | --- |
| System | Windows 10; przy pomiarach wydajności 12 wątków CPU, 32 GB RAM | Linux, kontener, 4 vCPU |
| Środowisko Go | 1.27.3 | 1.26.0 |
| Node.js | 26.13.0 | 22.23.5; npm 10.9.9 |
| Baza | XAMPP, MariaDB 10.4.32, osobna baza `mirmilowo_qa` | MariaDB 10.11.14, osobna baza `mirmilowo` |
| Frontend | Produkcyjny build Next.js; lokalny Chrome i Playwright 1.64.1 | Produkcyjny build Next.js; Chromium i Playwright 1.64.1 |
| Adresy | Backend `127.0.0.1:8081`, frontend `localhost:3001` | Backend `127.0.0.1:8080`, frontend `localhost:3000` (adresy użyte w przykładzie uruchomienia skryptu) |

W końcowej instalacji KAN-62 zastosowano świeży klon `8bd4087`, pustą pamięć podręczną Go i npm, osobną bazę `mirmilowo_kan62_qa` oraz domyślne porty 8080 i 3000. Go, Node.js i XAMPP były już zainstalowane; raport nie podaje ponownie ich dokładnych wersji. Test nie jest zatem próbą instalacji samych narzędzi na fabrycznie nowym komputerze.

Konfiguracja projektu deklaruje Go 1.26.0 w `backend/go.mod`, Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3 i Playwright 1.64.1 w `frontend/package.json`. Są to wersje zależności projektu, a nie automatycznie wersje wszystkich środowisk testowych.

Do badań użyto fikcyjnych danych. Sprawdzono dostęp gościa i administratora oraz zachowanie aplikacji dla co najmniej dwóch aktywnych mieszkańców i dla kont oczekujących lub odrzuconych. Oddzielne konta umożliwiały sprawdzanie izolacji danych. Bazy zasilano `schema.sql`, `seed.sql` i danymi przygotowanymi do konkretnych prób. Wydajność mierzono na rozszerzonym zbiorze opisanym w punkcie 7.5. Nie publikowano haseł ani tokenów sesji.

#### 7.1.3. Zasady oceny

- **Zaliczony** – wynik rzeczywisty odpowiada oczekiwanemu.
- **Niezaliczony** – stwierdzono niezgodność z wymaganiem.
- **Zablokowany** – wykonanie uniemożliwia brak funkcji lub inna przeszkoda.
- **Błąd testu** – niepowodzenie wynika z konstrukcji testu, a nie potwierdzonego defektu aplikacji.
- **Nie wykonano / pominięty** – nie uzyskano wyniku, np. z powodu braku danych lub konfiguracji.

Testy jednostkowe, integracyjne, przypadki API, przebiegi Playwright i scenariusze macierzy mogą sprawdzać to samo zachowanie na różnych poziomach lub w kolejnych wersjach. Z tego powodu wyniki podano oddzielnie. [Raporty QA](raporty-testow/) i [macierz wymagań][matrix] dokumentują przebieg badań.

### 7.2. Testy jednostkowe

#### 7.2.1. Metodyka i zakres

Testy jednostkowe sprawdzają wydzielone elementy kodu bez konieczności uruchamiania całej aplikacji. W backendzie wykorzystano `testing`, `go-sqlmock` do symulowania operacji bazy danych oraz `net/http/httptest` do wywoływania handlerów HTTP bez połączenia sieciowego. W pakiecie QA frontendu użyto `node:test`. Testy obejmują poprawne dane, wartości graniczne, błędy wejścia i symulowane awarie.

| Pakiet backendu | Przykładowy zakres testów |
| --- | --- |
| [`internal/app`](backend/internal/app/) | Uwierzytelnianie, sesje, rejestracja i decyzje o kontach, role, Origin/CSRF, walidacja JSON, błędy SQL, obsługa załączników i regresje. |
| [`internal/events`](backend/internal/events/) | Walidacja dat i pól wydarzeń, zapytania repozytorium oraz stronicowanie. |
| [`internal/announcements`](backend/internal/announcements/) | Walidacja danych przetargów i ofert wynajmu. |
| [`internal/investments`](backend/internal/investments/) | Status, postęp 0–100%, budżet i terminy inwestycji. |
| [`internal/requests`](backend/internal/requests/) | Dozwolone i niedozwolone przejścia statusów wniosku. |
| [`internal/chat`](backend/internal/chat/) | Normalizacja oraz walidacja treści wiadomości. |

W dostarczonym kodzie znajduje się 17 plików `_test.go`. Zewnętrzny pakiet QA zawiera dodatkowe przypadki jednostkowe, testy oznaczone tagami `qabugs` i `integration` oraz testy frontendu. Nie należy utożsamiać wszystkich wyników pakietu QA z wykonaniem wyłącznie plików obecnych w repozytorium.

Podstawowe polecenia w katalogu `backend` to `go test -count=1 ./...`, `go test -cover ./...`, `go vet ./...`. Pomiar pokrycia całej aplikacji może wykorzystywać `-coverpkg=./...`. Weryfikacja typów frontendu (`npm run typecheck`) oraz `go vet` stanowią analizę statyczną uzupełniającą testowanie, a nie testy dynamiczne.

#### 7.2.2. Wykonanie i wyniki

| Wersja / przebieg | Wynik | Interpretacja |
| --- | --- | --- |
| `db39d55` po korekcie ścieżek (KAN-51) | 125/125 Go (79 autorów, 46 QA); 5/5 frontend; 2/2 regresje `qabugs` | Wszystkie wymienione zestawy zaliczone; nie potwierdza kompilacji niezmienionego main. |
| `4cf1be6` (KAN-52) | 151/151 Go (105 autorów, 46 QA); 5/5 frontend | Rozszerzenie testów po dodaniu modułów. |
| `4cf1be6` (KAN-58) | Testy jednostkowe zaliczone; frontend 5/5 | Dodatkowe testy integracyjne i przypadki defektów opisano osobno w punkcie 7.3. |
| `67b32e8` z pustymi handlerami czatu, Linux | 131 zaliczonych testów i podtestów Go; `-race` bez zgłoszonych wyścigów | Wynik historyczny zmodyfikowanej kopii; nie potwierdza działania pełnego czatu. |
| `8bd4087` (KAN-61) | **178/178 testów jednostkowych Go**; `go vet`, kompilacja i typecheck bez błędów | Wynik końcowej regresji. Cztery niezależne testy defektów bazy nadal kończą się niepowodzeniem. |

Dodatkowo w przebiegu bazowym wykonano fuzzing trzech celów po 10 sekund (około 2,9 mln wykonań bez awarii). Liczba wywołań fuzzingu nie oznacza tylu niezależnych scenariuszy funkcjonalnych.

#### 7.2.3. Pokrycie kodu i wnioski

W KAN-58 dla `4cf1be6` zastosowano pomiar ze wspólnym zakresem `-coverpkg=./...`:

| Pakiet | Testy autorów | Testy z rozszerzonym pakietem QA |
| --- | ---: | ---: |
| `internal/app` | 41,1% | 73,9% |
| `internal/requests` | 13,6% | 84,7% |
| `internal/announcements` | 49,6% | 85,8% |
| `internal/events` | 78,0% | 80,5% |
| `internal/database` | 0% | 88,9% |
| `internal/investments` | 62,5% | 62,5% |
| **Razem** | **41,2%** | **73,2%** |

Wzrost o 32 punkty procentowe obejmuje rozszerzony pakiet QA, w tym testy integracyjne; nie jest to pokrycie wyłącznie testami jednostkowymi. KAN-61 wskazuje 37,2% pokrycia przez testy autorów w końcowej wersji, do której doszedł nowy kod czatu i inwestycji. Nie porównuje się bezpośrednio wartości uzyskanych różnymi metodami pomiaru (np. 38,9% w KAN-52 lub 37,7% w raporcie linuksowym). Pokrycie instrukcji nie jest równoznaczne z poprawnością wszystkich zachowań. Szczególnie istotne jest uzupełnienie testów modułów o niskim pokryciu i operacji wymagających rzeczywistej bazy.

**Dowody:** [KAN-51][qa51], [KAN-52][qa52], [KAN-58][qa58], [KAN-61][qa61], [historyczny raport analizy dynamicznej](docs/WYNIKI.md), pliki `_test.go` w `backend/internal/`.

### 7.3. Testy integracyjne

#### 7.3.1. Strategia integracji

Zastosowano strategię wstępującą (bottom-up): najpierw sprawdzono bazę i operacje repozytoriów, następnie API Go, a na końcu przepływ przez proxy Next.js i interfejs. Pozwala to odróżnić błąd SQL od nieprawidłowej odpowiedzi API lub błędu prezentacji danych.

| Poziom | Przedmiot weryfikacji |
| --- | --- |
| Baza danych | Połączenie, kodowanie UTF-8, UTC, ograniczenia tabel, klucze obce, migracje, transakcje. |
| Go + MariaDB | Handlery HTTP korzystające z produkcyjnego `database.Open`, zapis i odczyt danych, kontrola dostępu, współbieżność. |
| Next.js → Go | Przekazywanie żądań `/api`, kodów HTTP, nagłówka Origin i ciasteczka sesji. |
| Interfejs → API → baza | Pełne ścieżki użytkownika, trwałość danych po odświeżeniu i restarcie, sprawdzane m.in. przez Playwright. |

Używano osobnej bazy QA oraz skryptów Node.js wykonujących żądania HTTP. Testy integracyjne Go z tagiem `integration` sprawdzały rzeczywistą bazę; przypadki `QADBBug` służyły reprodukcji usterek. W KAN-58 użyto m.in. `go test -count=1 -p 1 -tags integration -coverpkg=./... ./...`; pełne powtórzenie prób wymaga zewnętrznych plików QA oraz konfiguracji testowej bazy. Testy czyszczą dane, dlatego nie wolno kierować ich na bazę rzeczywistych użytkowników. W KAN-58 zastosowano m.in. warunek nazwy bazy zakończonej `_qa`. Skrypt [`smoke-api.sh`](docs/wyniki/smoke-api.sh) z repozytorium dokumentuje dodatkowy przebieg historyczny.

#### 7.3.2. Instalacja, migracje i transakcje

| Sprawdzenie | Wynik |
| --- | --- |
| Instalacja z `schema.sql` i `seed.sql` na pustej bazie | 14 tabel i dane demonstracyjne na `8bd4087`; zaliczone w KAN-62. |
| Aktualizacja starej bazy do schematu `4cf1be6` | Migracje 001–012 (istniejące pliki) dały strukturę zgodną ze schematem: 170 elementów; stwierdzono błąd ponownego wykonania 011. |
| Aktualizacja do `8bd4087` | Struktura po migracjach 001–014 (12 plików) zgodna z `schema.sql`: 184 elementy. Migracje 011 i 013 nie są idempotentne. |
| Współbieżna rejestracja | 8 równoczesnych rejestracji tego samego adresu – jedno konto. |
| Decyzje o koncie lub wniosku | Przy sprzecznych równoczesnych decyzjach jedna operacja otrzymuje 200, druga 409. |
| Załączniki | Pliki zachowują zawartość bajt w bajt; błąd zapisu załącznika wycofuje zapis całego wniosku. |

Wyniki zgodności schematu nie oznaczają możliwości bezpiecznego wielokrotnego uruchamiania wszystkich migracji. Należy stosować wyłącznie migracje, których nie wykonano wcześniej. Brak plików 008 i 009 odnotowano jako lukę numeracji, a nie błąd pojedynczego importu.

#### 7.3.3. Wyniki testów API i integracji

| Zestaw | Wersja historyczna `4cf1be6` | Końcowa `8bd4087` |
| --- | ---: | ---: |
| API v1 (`api_test`) | 82/82 | 82/82 |
| API v2 (`api_v2`) | 26/26 | 26/26 |
| Konta i role (KAN-54) | 60/60 | 60/60 |
| Moduły publiczne (KAN-55) | 108/114 | 111/114 |
| E-mieszkaniec (KAN-56) | 76/78 przy 1 MiB; 78/78 przy 16 MiB | 76/78 przy 1 MiB; 78/78 przy 16 MiB |
| Kalendarz (KAN-57) | 19/19 | 19/19 |
| **Łącznie API w końcowym przebiegu przy 16 MiB** | — | **376/379** |
| Integracja Go z prawdziwą bazą (KAN-58) | 16/16 | 16/16 |
| Testy defektów dokumentów B-58-1…3 | 4 niezaliczone | 4 niezaliczone |
| Repozytorium czatu | 3/4 na kodzie `67b32e8` | 4/4 |

Trzy niezaliczone przypadki `kan55` (M12, M14, M15) opisywały zachowanie zastąpione poprawkami. Aktualna sekcja dokumentów przekazuje metadane bez pola `id`, z odpowiednią pisownią sekcji, a pobranie ukrytego dokumentu przez administratora ma osobną trasę. Poprawne działanie potwierdzono w przeglądarce i osobnymi żądaniami. Wyniku 376/379 nie należy jednak przepisywać na 379/379 bez aktualizacji testów i ponownego przebiegu.

Warunkiem poprawnej obsługi załączników do 5 MiB jest ustawienie `max_allowed_packet` co najmniej 16 MiB. Na domyślnym XAMPP (1 MiB) dwa przypadki pozostają niezaliczone; w końcowej wersji dodano czytelniejszy komunikat i instrukcję konfiguracji. Przebieg historyczny na Linux wykazał 24/24 poprawne odpowiedzi API poza czatem, którego integracja była zablokowana.

**Przykładowy przepływ integracyjny:** rejestracja (201, `pending`) → logowanie przed akceptacją (403) → decyzja administratora (200) → logowanie (200) → wysłanie wniosku z załącznikiem (201, `submitted`) → zmiana statusu na `in_progress` (200) → odczyt nowego statusu i historii (200). Inny mieszkaniec otrzymuje 404 dla cudzego wniosku. Sprawdzono również brak sesji po wylogowaniu oraz odmowę dostępu do panelu administratora (403 dla mieszkańca).

**Wnioski:** pełny przepływ Next.js–Go–MariaDB działa dla zweryfikowanych scenariuszy. Testy z prawdziwą bazą wykryły zachowania niewidoczne w atrapach SQL, w szczególności nieprawidłową interpretację `RowsAffected` oraz błędy walidacji dokumentów. Nadal wymagają one poprawy.

**Dowody:** [KAN-54][qa54], [KAN-55][qa55], [KAN-56][qa56], [KAN-57][qa57], [KAN-58][qa58], [KAN-61][qa61], [KAN-62][qa62], [raport linuksowy](docs/WYNIKI.md), [schemat](database/schema.sql) i [migracje](database/migrations/).

### 7.4. Testy funkcjonalne

#### 7.4.1. Metodyka, scenariusze i automatyzacja

Testy funkcjonalne sprawdzają zachowanie aplikacji z perspektywy użytkownika. Na podstawie specyfikacji przygotowano 52 szczegółowe wymagania w 13 modułach i 60 scenariuszy. Zastosowano przypadki użycia, klasy równoważności i wartości brzegowe. Przykładowe granice to długość hasła 11/12/72/73 bajty, rozmiar załącznika 5 MiB i 5 MiB + 1 bajt, liczba załączników 3/4, długość wiadomości czatu 1000/1001 znaków i postęp inwestycji 0/100/101%.

Scenariusze obejmują 25 przypadków pozytywnych, 17 negatywnych, 10 bezpieczeństwa, 4 UI, 2 instalacyjne, 1 wydajnościowy oraz 1 regresyjny. Każde z 52 wymagań posiada co najmniej jeden scenariusz, co oznacza 100% pokrycia zaplanowanymi scenariuszami, nie 100% zaliczenia ani pokrycia kodu.

W katalogu [frontend/tests/](frontend/tests/) znajduje się dziewięć plików `.spec.ts`. Część testów Playwright korzysta z rzeczywistego API. Inne izolują interfejs za pomocą przygotowanych odpowiedzi, np. w [testach czatu](frontend/tests/chat.spec.ts) i [testach inwestycji](frontend/tests/investments.spec.ts). Wynik zestawu obejmuje oba rodzaje prób.

Konfiguracja `playwright.config.ts` przewiduje jeden proces roboczy, limit 30 s i strefę `Europe/Warsaw`. [Instrukcja uruchomienia](#672-automatyczne-testy-przeglądarkowe-playwright) opisuje przygotowanie danych, kont administratora i dwóch mieszkańców oraz wymaganych zmiennych środowiskowych. Testy uruchamia się poleceniem `npm run test:e2e` w katalogu `frontend`.

#### 7.4.2. Zakres i wyniki scenariuszy

| Obszar | ID scenariuszy z macierzy – przykłady | Weryfikowany rezultat | Zaliczone / wszystkie |
| --- | --- | --- | ---: |
| F1. Konta, role i bezpieczeństwo | TS-010…015 | Rejestracja, akceptacja, granice hasła, sesje, uprawnienia. | 14/14 |
| F2. Nawigacja | TS-001, TS-002, TS-005 | Strona główna, kafelki, trasy i układ mobilny. | 5/5 |
| F3. Struktura i historia | TS-020, TS-021 | Dane demonstracyjne po instalacji i możliwość edycji. | 2/2 |
| F4. Wydarzenia | TS-022…028 | Listy, daty, publikacja, edycja i pozostałe operacje. | 7/7 |
| F5. Przetargi i wynajem | TS-029…033 | Filtry, szczegóły, dokumenty przetargowe, zarządzanie. | 5/5 |
| F6. Kalendarz | TS-037…039, TS-059 | Terminy, strefy czasowe, kategorie i dodatkowe wpisy. | 2/4 |
| F7. Inwestycje | TS-034…036 | Status, postęp, szczegóły i publikacja. | 3/3 |
| F8. Dokumenty | TS-040, TS-041 | Katalog, pobieranie, dodawanie i edycja. | 2/2 |
| F9. Czat | TS-042…045 | Dostęp, zapis, limit wiadomości, moderacja i prywatność. | 4/4 |
| F10. E-mieszkaniec | TS-046…049 | Wnioski, załączniki, symulacja podpisu, statusy i izolacja. | 4/4 |
| F11. Kontakt | TS-050…053 | Formularz, granice danych, skrzynka administratora. | 4/4 |
| Jakość i instalacja | TS-054…058, TS-060 | Obciążenie, awaria bazy, instalacja, migracje, regresja i fikcyjne dane. | 5/6 |
| **Razem** | **TS-001…060** | | **57/60 (95%)** |

**Jak czytać wynik 57/60**

Wartości w tabeli pochodzą z [macierzy wymagań][matrix]. Przed próbą instalacji [KAN-61][qa61] podawał 56/60 zaliczonych scenariuszy oraz 47/52 wdrożonych wymagań. Po zaliczeniu instalacji TS-056 w [KAN-62][qa62] liczba zaliczonych scenariuszy wzrosła do 57. W arkuszu „Macierz” 48 wymagań ma status „Zaimplementowane”, trzy są częściowe (CAL-02, NFR-04 i NFR-06), a jednego brakuje (CAL-03).

Kolumna „Wersja / uwagi” w arkuszu „Scenariusze” wskazuje `8bd4087` przy 15 pozycjach, `4cf1be6` przy 42, a `2d2ddfd` przy dwóch. Jedna pozycja jest zablokowana. Wynik zbiorczy obejmuje zatem kilka wersji. Zakres ponownie wykonanych testów opisuje osobno KAN-61.

- **TS-005 – obsługa nieznanych adresów.** W zestawieniu F2 uwzględniono zaliczenie z wersji `2d2ddfd`. W KAN-62 dla `8bd4087` odnotowano widok 404 z kodem HTTP 200 (B-62-1). Wynik 5/5 w wierszu F2 wymaga ponownego potwierdzenia na wersji przekazywanej do oceny.
- **TS-058 – zestaw automatyczny.** Macierz wskazuje zaliczenie podstawowych testów Go i Playwright. Cztery dodatkowe testy QA odtwarzające błędy B-58-1, B-58-2 i B-58-3 pozostały niezaliczone. Wyniki tych prób przedstawia [rozdział 7.3.3](#733-wyniki-testów-api-i-integracji).

**Scenariusze oznaczone w macierzy jako niezaliczone lub zablokowane**

| Scenariusz niezaliczony / zablokowany | Stan | Przyczyna |
| --- | --- | --- |
| TS-038 – kategorie i legenda kalendarza | Niezaliczony | 2 z 5 kategorii, rozbieżność kolorów legendy i wpisów. |
| TS-057 – aktualizacja bazy i ponowne migracje | Niezaliczony | Migracje 011 i 013 kończą się błędem przy ponownym wykonaniu. |
| TS-059 – dodatkowe wpisy kalendarza | Zablokowany | Brak funkcji zarządzania dodatkowymi wpisami przez administratora. |

#### 7.4.3. Przykładowe przypadki wykonane w aplikacji

| Scenariusz | Dane / czynność | Wynik rzeczywisty |
| --- | --- | --- |
| TS-011 | Hasło 6 × `ą` (12 B) albo 5 × `ą` + `a` (11 B), hasła 72 i 73 B | 12 i 72 B przyjęte, 11 i 73 B odrzucone. |
| TS-015 | Gość i mieszkaniec próbują uzyskać dostęp do 27 tras administracyjnych | Odpowiednio 401 i 403; brak dostępu do danych administracyjnych. |
| TS-030 | Zakres powierzchni równy 40 m², od > do | Dokładne dopasowanie wartości; sprzeczny zakres odrzucony. |
| TS-039 | Termin na przełomie dnia/miesiąca oraz podczas zmiany czasu | Prawidłowy dzień w strefie Europe/Warsaw. |
| TS-043 | 20 równoległych wiadomości jednego autora na `8bd4087` | 10 zapisanych, 10 odrzuconych przez limit. |
| TS-047/049 | Załączniki PDF/PNG/JPEG oraz próba dostępu do cudzego wniosku | Przy limicie bazy 16 MiB poprawny zapis załączników (cały zestaw API wniosków 78/78); cudzy zasób zwraca 404. |
| TS-051 | Formularz kontaktowy, 5000/5001 znaków Unicode | 5000 zapisanych, 5001 odrzuconych. |

W historycznym przebiegu KAN-52 Playwright zaliczył 36/38 testów (dwa błędy testów); inne stanowisko z `67b32e8` i pustymi handlerami uzyskało po uwzględnieniu osobnego testu drugiego mieszkańca 42/46. Końcowy KAN-61 odnotował **47/47 w każdym z dwóch przebiegów**. KAN-62 uzyskał 46 zaliczonych i 1 pominięty ze względu na brak zmiennych drugiego mieszkańca. Nie jest to dodatkowe 47 zaliczonych przypadków ani defekt aplikacji sam w sobie.

Raport pokazowy potwierdza **33/33 sprawdzone ekrany** w wersji `8bd4087`: 17 publicznych, 2 związane z kontami, 5 w strefie mieszkańca i 9 administracyjnych. Zrzuty wykonano w Chrome (1280 × 800 i widok telefonu 390 × 844). Przegląd ekranów nie zastępuje testów przypadków negatywnych. Przykładowo strona błędu wygląda prawidłowo, ale KAN-62 wykazał, że dla nieistniejących adresów HTTP zwracany jest błędnie kod 200 zamiast 404 (B-62-1).

**Wnioski:** najważniejsze ścieżki gościa, mieszkańca i administratora zostały zweryfikowane, ale nie wszystkie założenia są spełnione. Otwarty pozostaje zakres dodatkowych wpisów i kategorii kalendarza oraz powtarzalność migracji.

**Dowody:** [macierz wymagań XLSX][matrix], [KAN-53][qa53], [KAN-54][qa54], [KAN-55][qa55], [KAN-56][qa56], [KAN-57][qa57], [KAN-61][qa61], [KAN-62][qa62], [raport pokazowy z 33 zrzutami][screens], [testy Playwright](frontend/tests/).

### 7.5. Testy wydajnościowe i optymalizacja

#### 7.5.1. Metodyka i kryteria

Mierzono przepustowość (RPS – żądania na sekundę), czasy odpowiedzi p50 i p95 (mediana i 95. percentyl), liczbę błędów oraz liczbę połączeń w stanie TIME_WAIT. Kryterium w KAN-59 (TS-054) wynosiło p95 list nie większe niż 100 ms przy 50 równoległych klientach oraz brak błędów podczas poprawnego obciążenia. Raport linuksowy przyjmował osobne kryterium poniżej 100 ms przy 20 klientach.

Na stanowisku QA (12 wątków CPU, 32 GB RAM) generator Node.js, backend i baza pracowały lokalnie na jednym komputerze. Zbiór obejmował 504 wydarzenia, 1002 ogłoszenia, 2000 wniosków, 2000 wiadomości i 5 dokumentów. Porównywane konfiguracje uruchamiano naprzemiennie na tej samej bazie w celu ograniczenia wpływu rozgrzania i pamięci podręcznej. Wersja mierzona w KAN-59 to `4cf1be6`.

#### 7.5.2. Efekt paginacji i skrócenia opisów

Porównanie `67c6141` (przed zmianą) i `4cf1be6` (po zmianie), średnia z dwóch przebiegów:

| Endpoint | Klienci | RPS przed | RPS po | p95 przed [ms] | p95 po [ms] |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/api/events` | 1 | 198 | 1030 | 6,2 | 1,4 |
| `/api/events` | 10 | 557 | 3268 | 28,6 | 4,5 |
| `/api/events` | 50 | 660 | 3434 | 95,5 | 36,2 |
| `/api/admin/events` | 1 | 132 | 1112 | 9,3 | 1,2 |
| `/api/admin/events` | 10 | 362 | 4660 | 37,9 | 3,3 |
| `/api/admin/events` | 50 | 386 | 5725 | 165,9 | 15,4 |

Rozmiar odpowiedzi publicznej zmalał z 557 kB do 9,2 kB, a administracyjnej z 1111 kB do 9,3 kB. P95 listy administratora przy 50 klientach zmalało poniżej przyjętego progu. Porównanie obejmuje również inne zmiany między commitami, dlatego nie można przypisać całego zysku wyłącznie paginacji.

#### 7.5.3. Efekt optymalizacji puli połączeń

Najważniejszy eksperyment A/B porównywał dwie kompilacje tego samego kodu `4cf1be6`, różniące się wyłącznie ustawieniem `MaxIdleConns` (5 albo 10 przy `MaxOpenConns = 10`). Wykonano sześć scenariuszy po 20 s przy 50 i 100 klientach.

| Miara | Przed: MaxIdle = 5 | Po: MaxIdle = 10 |
| --- | ---: | ---: |
| Żądania w długim teście | 644 987 | 752 393 |
| Błędy | 70 415 (10,9%) | 0 |
| Maksymalna liczba gniazd TIME_WAIT do MySQL | 19 787 | 0 |
| RPS `/api/auth/me` przy 50 klientach | 6867 | 7999 |
| RPS `/api/events` przy 50 klientach | 3236 | 3445 |
| RPS `/api/admin/events` przy 50 klientach | 5267 | 5518 |

Zbyt mała liczba utrzymywanych bezczynnych połączeń prowadziła do ich częstego zamykania i otwierania, a w dłuższym teście do wyczerpania portów systemu Windows i odpowiedzi 503. Zrównanie limitów do 10 usunęło te błędy w badanym obciążeniu. Najistotniejszym efektem jest stabilność, a nie tylko wzrost RPS. Konfiguracja znajduje się w [`database.go`](backend/internal/database/database.go).

#### 7.5.4. Wyniki pozostałych pomiarów

Wybrane odczyty i zapisy na `4cf1be6`:

| Operacja | Klienci | RPS | p50 [ms] | p95 [ms] | Błędy |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lista ogłoszeń | 50 | 6135 | 6,8 | 18,6 | 0 |
| Ogłoszenia z filtrem ceny | 50 | 3877 | 10,0 | 32,3 | 0 |
| Terminy przetargów | 50 | 3824 | 10,1 | 32,5 | 0 |
| Dokumenty | 50 | 7333 | 6,4 | 10,4 | 0 |
| Lista wniosków mieszkańca | 50 | 4607 | 10,4 | 16,1 | 0 |
| Formularz kontaktowy | 50 | 2359 | 16,0 | 54,5 | 0 |
| Wniosek z załącznikiem 100 kB | 20 | 194 | 88,2 | 224,9 | 0 |
| Wniosek z załącznikiem 900 kB | 10 | 39 | 263,0 | 418,5 | 0 |
| Logowanie | 1 | 5 | 202,6 | 208,6 | 0 |
| Logowanie | 20 | 50 | 379,4 | 492,3 | 0 |

KAN-59 raportuje około 2,1 mln żądań do `4cf1be6` bez błędów i p95 list ≤ 39 ms przy 50 klientach (TS-054 zaliczony). Nie obejmuje to celowo pogorszonej konfiguracji puli z błędami. Dziewięć stron obsługiwanych przez Next.js przy 20 klientach miało p95 od 13 do 60 ms. Wyższy koszt logowania wynika m.in. z bcrypt (koszt 12); progu dla prostych odczytów nie stosuje się bez uzasadnienia do kosztownych zapisów i logowania.

W dodatkowym raporcie na Linux przy 20 klientach p95 wynosiło 2,02 ms dla health, 5,09 ms dla wydarzeń, 4,69 ms dla ogłoszeń i 8,26 ms dla dokumentów; 3000 żądań w każdym profilu bez błędów. Przy 100 klientach lista wydarzeń osiągnęła p95 52 ms. Wynik dotyczy zmodyfikowanej kopii `67b32e8`, innego sprzętu, konfiguracji i zbioru danych, dlatego nie porównuje się go bezpośrednio z pomiarami Windows.

#### 7.5.5. Ograniczenia i wnioski

Czas zmiany miesiąca w kalendarzu przy około 500 imprezach wynosił 627 ms (mediana). W kopii testowej po przeniesieniu konstrukcji `Intl.DateTimeFormat` poza wielokrotnie wywoływaną funkcję `warsawDate` zmalał do 63 ms; przy około 50 imprezach z 134 do 21 ms. Wyniki potwierdzają skuteczność proponowanej optymalizacji, ale KAN-61 nadal oznacza B-59-1 jako nieusunięty w repozytorium. Kalendarz pobiera też całą historię wydarzeń (13 żądań i ok. 237 kB przy badanym zbiorze).

Końcowy KAN-61 potwierdził przy 50 i 100 klientach brak błędów w teście puli i zero gniazd TIME_WAIT. Nie podano pełnego nowego zestawu p95/RPS dla wszystkich modułów `8bd4087`, więc szczegółowe pomiary pozostają wynikami historycznymi. Badania wykonano lokalnie; nie oceniano długotrwałej pracy produkcyjnej ani opóźnień rzeczywistej sieci. Dalsze działania: zastosować sprawdzoną poprawkę formatera, ograniczyć pobieranie kalendarza do wybranego miesiąca i powtórzyć pomiary na jednej wersji.

**Dowody:** [KAN-52][qa52], [KAN-59][qa59], [KAN-61][qa61], [raport linuksowy](docs/WYNIKI.md), [generator Go](docs/wyniki/loadgen/main.go).

### 7.6. Debugowanie aplikacji

#### 7.6.1. Metodyka

Debugowanie prowadzono na odtwarzalnych przypadkach: ustalano warunki wystąpienia błędu, porównywano wynik oczekiwany z rzeczywistym, analizowano odpowiedzi HTTP i logi, identyfikowano przyczynę w kodzie lub bazie, a następnie wykonywano test po zmianie. Rozróżniano poprawki wdrożone do repozytorium od poprawek sprawdzonych wyłącznie na lokalnych kopiach.

#### 7.6.2. Przypadek B-58-1 – błędna odpowiedź 404 podczas zarządzania dokumentem

**Odtworzenie:** administrator otwiera `/admin/tresci` w dwóch kartach. W pierwszej wycofuje dokument, w drugiej bez odświeżania ponawia wycofanie tego samego dokumentu. Oczekiwano powodzenia, ponieważ dokument już ma żądany stan. Otrzymano 204 w pierwszej karcie i 404 w drugiej oraz komunikat o braku dokumentu, mimo że istnieje. Analogiczny problem występuje przy zapisie niezmienionych danych dokumentu.

**Analiza przyczyny:** w KAN-60 kolejno sprawdzono identyfikator dokumentu, stan sesji, uprawnienia, zapytanie SQL i istnienie rekordu. Poniżej fragmenty odtworzonych w raporcie logów:

```text
PATCH /api/admin/content/documents/2/publication → 204
PATCH /api/admin/content/documents/2/publication → 404
Rows matched: 1  Changed: 0  RowsAffected=0
```

W obu wywołaniach zapytanie `UPDATE` było identyczne. Przy domyślnej konfiguracji sterownik MySQL zwraca liczbę zmienionych wierszy. Kod `content.go` błędnie interpretuje `RowsAffected = 0` jako brak dokumentu, choć może to oznaczać brak zmiany istniejącego rekordu. Atrapa SQL nie odwzorowała tego przypadku w testach jednostkowych.

**Proponowana i sprawdzona poprawka:** ustawienie w `database.Open` parametru `cfg.ClientFoundRows = true`, aby sterownik zwracał liczbę dopasowanych wierszy. Alternatywą jest sprawdzenie istnienia dokumentu osobnym zapytaniem przy zerowej wartości. Zespół QA przejrzał pozostałe użycia `RowsAffected` i wykonał testy regresji, ponieważ zmiana ustawienia wpływa na całą aplikację.

| Sprawdzenie | Przed | Po poprawce na kopii |
| --- | --- | --- |
| Ponowne wycofanie/publikacja | 404 | 204 |
| Zapis bez zmian | 404 | 204 |
| Dokument rzeczywiście nieistniejący | 404 | 404 |
| Testy Go z bazą i testami defektów | 167 zaliczonych, 4 niezaliczone | 169 zaliczonych, 2 niezaliczone |
| Dwie karty przeglądarki | Nieprawidłowy komunikat | Poprawny komunikat i odświeżona lista |

Poprawkę przetestowano na kopii `4cf1be6`; nie została wdrożona w `8bd4087` według KAN-61. Dwa pozostałe niezaliczone przypadki po eksperymentalnej poprawce dotyczą pustego pliku i nadmiernej długości nazwy dokumentu. Zrzuty przed i po zmianie znajdują się w [KAN-60][qa60].

#### 7.6.3. Pozostałe istotne przypadki i stan po regresji

| ID | Przyczyna / objaw | Poprawka lub rezultat końcowy |
| --- | --- | --- |
| BUG-08…13 | Historyczne problemy z walidacją Unicode, stroną główną, pulą połączeń, ładowaniem, logami i menu. | KAN-52 potwierdził naprawę wszystkich sześciu defektów; regresje `qabugs` zaliczone również w KAN-61. |
| N-1 | Brak handlerów czatu i niepoprawny pakiet Go uniemożliwiały kompilację `67b32e8`. | `8bd4087` kompiluje się, czat i inwestycje sprawdzono w całości. |
| N-2 | Brak danych startowych struktury, historii i dokumentów po czystej instalacji. | Dane dodano do `seed.sql`; instalacja końcowa zaliczona. |
| N-3, N-4 | Nieprecyzyjny lokator Playwright i brak oczekiwania na asynchroniczną listę. | Poprawiono testy; 47/47 w końcowej regresji. |
| B-55-1…4 | Błędy metadanych formularza dokumentu, pobierania ukrytych plików, kodowania nazwy i podglądu. | Naprawione; weryfikacja wykonana w przeglądarce i API. |
| B-55-5/6 | Tytuły kart i utrwalanie filtrów w adresie. | Poprawki obecne w kodzie, KAN-61 nie potwierdził obu w pełni w przeglądarce. |
| B-56-1, U-56-1 | Limit pakietu MySQL blokował załączniki powyżej ok. 1 MiB. | Problem złagodzono instrukcją 16 MiB i komunikatem; 78/78 przy prawidłowej konfiguracji. |
| B-57-1 | Współbieżne żądania omijały limit czatu. | Blokada wiersza autora w transakcji; 20 prób → 10 zapisanych i 10 odrzuconych. |
| B-57-2…4 | Kategorie i legenda kalendarza, nieprawidłowe prezentowanie unieważnionych przetargów i nadmiarowe pobieranie historii. | Otwarte. |
| B-58-2/3 | Pusty plik powoduje 503; nadmiernie długa nazwa pliku jest ucinana lub powoduje 503. | Otwarte; odtwarzane testami defektów. |
| B-58-4 | Nieidempotentne migracje SQL. | Otwarte dla 011 i 013. |
| B-59-1 | Wielokrotne tworzenie formatera dat obciąża przeglądarkę. | Poprawka sprawdzona na kopii (627 → 63 ms), nadal otwarta w `8bd4087`. |
| B-62-1 | Nieistniejąca strona wyświetla widok 404, zwracając HTTP 200. | Otwarty; prawdopodobny wpływ strumieniowania i `loading.tsx`, przyczyny nie potwierdzono eksperymentalnie. |

**Wnioski:** debugowanie z użyciem logów i testów integracyjnych pozwoliło wykazać konkretne przyczyny problemów oraz skuteczność poprawek. Szczególnej uwagi wymagają B-58-1 i B-59-1, dla których istnieją sprawdzone rozwiązania, ale nie ma potwierdzenia ich wdrożenia. Nie używano debugera krokowego Delve; w KAN-60 wykorzystano log backendu, `general_log` MariaDB oraz tymczasowy log diagnostyczny. Log zapytań włączono jedynie na czas badania.

**Dowody:** [KAN-52][qa52], [KAN-55][qa55], [KAN-56][qa56], [KAN-57][qa57], [KAN-58][qa58], [KAN-59][qa59], [KAN-60][qa60], [KAN-61][qa61], [KAN-62][qa62], [raport linuksowy](docs/WYNIKI.md).

### 7.7. Narzędzia wspierające analizę dynamiczną i zasady ich doboru

#### 7.7.1. Narzędzia rzeczywiście wykorzystane

| Narzędzie | Zastosowanie i uzasadnienie wyboru |
| --- | --- |
| `go test`, `testing`, `httptest` | Uruchamianie testów i podtestów, sprawdzanie handlerów; narzędzia wbudowane w Go, łatwe do powtarzania. |
| `go-sqlmock` 1.5.2 | Izolacja logiki od serwera SQL, kontrola zapytań i symulacja błędów; bez instalowania bazy dla jednostek. |
| `go test -race`, `-fuzz`, `-cover`, `go tool cover` | Wykrywanie wyścigów danych, nietypowych danych wejściowych i niepokrytego kodu; udokumentowane w przebiegach historycznych. |
| `go vet`, TypeScript (`tsc --noEmit`) | Uzupełniająca analiza statyczna kodu i typów; szybka kontrola przed uruchomieniem. |
| `node:test`, Node.js i skrypty `.mjs` | Dodatkowe testy frontendu, API i generowanie obciążenia; proste uruchomienie w środowisku już używanym przez Next.js. |
| MySQL/MariaDB i klient SQL | Rzeczywista weryfikacja ograniczeń, transakcji, blokad, migracji i zależności od konfiguracji XAMPP. |
| Playwright 1.64.1, Chrome/Chromium | Automatyzacja ścieżek użytkowników, niezależnych sesji, żądań HTTP i różnych rozmiarów ekranu; istniejąca konfiguracja projektu. |
| Bash, `curl`, `smoke-api.sh` | Czytelne próby API i weryfikacja kodów HTTP bez rozbudowanych zależności w dodatkowym stanowisku Linux. |
| Generator Node.js (QA) i Go (`loadgen`) | Lokalny pomiar RPS, percentyli i błędów; dostosowanie scenariuszy do konkretnego API i łatwe porównania A/B. |
| Logi Go, `X-Request-ID`, log zapytań MariaDB | Powiązanie żądania z błędem serwera i SQL oraz ustalenie przyczyny defektu bez rozbudowanego debugera. |
| Git, `diff` i `file` | Identyfikacja wersji, porównanie zmian, lokalizacja nieprawidłowych plików i diagnoza kodowania. |
| Excel – macierz wymagań | Powiązanie 52 wymagań z 60 scenariuszami, stanami, dowodami i zadaniami QA; formuły aktualizują podsumowanie. |

#### 7.7.2. Narzędzia rozważane, niewykorzystane w opisanych badaniach

| Narzędzie | Możliwe zastosowanie | Powód niewykorzystania |
| --- | --- | --- |
| k6, JMeter, hey | Zaawansowane profile obciążenia i raportowanie | Lokalne generatory Go i Node.js wystarczały do badania przyjętych scenariuszy; brak potwierdzonego użycia tych narzędzi. |
| Delve | Debugowanie krokowe Go, punkty przerwania i inspekcja zmiennych | Nie było zainstalowane na stanowisku KAN-60; wystarczyły logi i zapytania SQL. |
| pprof | Profilowanie CPU i pamięci | Przydatne do dalszej analizy obciążenia; nie udokumentowano wykonania profilu. |
| Testcontainers / Docker Compose | Powtarzalne środowisko z izolowaną bazą | Projekt nie zawiera konfiguracji kontenerów; użyto lokalnej MariaDB/XAMPP i osobnych baz. |
| OWASP ZAP | Rozszerzona automatyzacja badań bezpieczeństwa aplikacji webowej | Nie przeprowadzano audytu tym narzędziem; kontrolę dostępu i walidację sprawdzono testami API. |

Podstawowymi kryteriami doboru były zgodność z technologiami projektu, powtarzalność, możliwość automatyzacji i zdolność wykrywania błędów na właściwym poziomie. Atrapy SQL umożliwiają szybkie testy jednostkowe, ale nie zastępują MariaDB w badaniu transakcji. Playwright sprawdza cały przepływ i interfejs, lecz wymaga działających komponentów i odpowiednich kont. Proste generatory są wystarczające do lokalnej oceny optymalizacji, natomiast dodatkowe narzędzia mogą rozszerzyć przyszłe badania (np. o długotrwałe obciążenie i profilowanie).

**Dowody:** [KAN-51][qa51], [KAN-58][qa58], [KAN-59][qa59], [KAN-60][qa60], [konfiguracja Go](backend/go.mod), [konfiguracja frontendu](frontend/package.json), [konfiguracja Playwright](frontend/playwright.config.ts), [raport linuksowy – S7](docs/WYNIKI.md#s7-narzędzia-i-zasady-ich-doboru).

### 7.8. Podsumowanie wyników analizy dynamicznej

| Obszar | Stan końcowy / najnowszy udokumentowany wynik |
| --- | --- |
| Kompilacja i kontrola statyczna | `8bd4087`: Go build, go vet, typecheck oraz produkcyjny build bez błędów. |
| Testy jednostkowe Go | 178/178 w KAN-61; osobne testy defektów bazy niezaliczone. |
| Integracja API | 376/379 przy 16 MiB; 3 testy do aktualizacji. |
| Integracja z bazą | 16/16 głównych testów; 4 niezaliczone przypadki defektów. |
| Integracja czatu | 4/4 w KAN-61. |
| Playwright | 47/47 w dwóch przebiegach KAN-61; KAN-62: 46 zaliczonych, 1 pominięty. |
| Macierz wymagań | 48 z 52 wymagań wdrożono w całości, 3 częściowo, a 1 pozostaje niezrealizowane. |
| Macierz scenariuszy | 57/60 zaliczonych (95%), 2 niezaliczone i 1 zablokowany. Zestawienie obejmuje różne wersje. Zastrzeżenia do TS-005 i TS-058 podano w [rozdziale 7.4.2](#742-zakres-i-wyniki-scenariuszy). |
| Wydajność | Historycznie p95 list ≤ 39 ms przy 50 klientach; końcowa regresja puli 50/100 klientów bez błędów. |
| Instalacja | KAN-62: uruchomienie świeżego klonu według README przy już zainstalowanych Go, Node.js i XAMPP; zaliczone z uwagami. |
| Demonstracja | 33/33 ekranów zweryfikowanych na produkcyjnym buildzie `8bd4087`. |

Analiza potwierdza działanie głównych funkcji aplikacji i współpracę jej warstw. Końcowa regresja wykazała naprawę wcześniejszych problemów uniemożliwiających budowę backendu, obsługę dokumentów i pełne testowanie czatu. Mimo pozytywnego wyniku większości scenariuszy nie uzyskano pełnej zgodności wszystkich wymagań.

Najważniejsze dalsze działania:

1. Wdrożyć i ponownie zweryfikować poprawki B-58-1 i B-59-1 oraz uzupełnić walidację plików dokumentów.
2. Usunąć problemy z ponownym wykonywaniem migracji 011 i 013.
3. Uzupełnić brakujące kategorie i wpisy kalendarza oraz poprawić jego legendę i pobieranie danych.
4. Zaktualizować trzy przypadki API `kan55`, rozszerzyć pokrycie testami nowych modułów i ponownie sprawdzić TS-005, w tym rzeczywisty kod HTTP dla nieistniejącej strony.
5. Po zmianach przeprowadzić regresję na jednej, jednoznacznie oznaczonej wersji, z ustawionymi danymi wszystkich trzech kont testowych (rozdział 6.7.2), i zaktualizować macierz.

**Materiały do weryfikacji**

W [katalogu raportów](raporty-testow/) znajdują się raporty [KAN-51][qa51]–[KAN-62][qa62], [macierz wymagań][matrix] i [przegląd funkcji][screens]. Raporty zawierają zestawienia wyników, wybrane fragmenty logów oraz zrzuty ekranów. Zestaw nie obejmuje pełnego zewnętrznego pakietu `testy_qa/pakiet`, kompletu surowych logów `wyniki_KAN-*`, osobnych plików poprawek ani pierwotnych raportów v1 i v2. Odtworzenie wszystkich dodatkowych prób QA wymaga dostępu do odpowiednich skryptów i danych.

[qa51]: raporty-testow/KAN-51_Raport_wersja_bazowa.docx
[qa52]: raporty-testow/KAN-52_Raport_regresja_BUG-08-13.docx
[qa53]: raporty-testow/KAN-53_Raport_macierz_wymagan.docx
[qa54]: raporty-testow/KAN-54_Raport_konta_i_role.docx
[qa55]: raporty-testow/KAN-55_Raport_moduly_publiczne.docx
[qa56]: raporty-testow/KAN-56_Raport_e-mieszkaniec.docx
[qa57]: raporty-testow/KAN-57_Raport_czat_i_kalendarz.docx
[qa58]: raporty-testow/KAN-58_Raport_testy_i_integracja.docx
[qa59]: raporty-testow/KAN-59_Raport_wydajnosc.docx
[qa60]: raporty-testow/KAN-60_Raport_debugowanie.docx
[qa61]: raporty-testow/KAN-61_Raport_regresja_8bd4087.docx
[qa62]: raporty-testow/KAN-62_Raport_czyste_stanowisko.docx
[matrix]: raporty-testow/KAN-53_Macierz_wymagan.xlsx
[screens]: raporty-testow/Raport_Przeglad_Funkcji_Mirmilowo.docx

