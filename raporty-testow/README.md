# Spółdzielnia Mieszkaniowa „Mirmiłowo” – raporty z testów i analizy dynamicznej

[Macierz wymagań (KAN-53, XLSX)](./KAN-53_Macierz_wymagan.xlsx) obejmuje 52 wymagania. Arkusz „Scenariusze” zbiera wyniki z kilku wersji aplikacji. **Zaliczono 57 z 60 scenariuszy**. Dwa zakończyły się niepowodzeniem, a jeden pozostał zablokowany.

## Testy uzupełniające – 17 grudnia 2026 r.

[Raport z testów lokalnych (PDF)](./Raport-z-testów-Mirmiłowo.pdf) opisuje osobny zestaw testów na Windows 11. Autor nie podał identyfikatora testowanej wersji.

- **179/179 testów automatycznych** – 132 testy jednostkowe backendu w Go i 47 testów E2E w Playwright.
- **38/41 testów eksploracyjnych** – sprawdzono API, uprawnienia, zabezpieczenia i działanie pod obciążeniem.

Na stronie 2 opisano trzy problemy wykryte w testach eksploracyjnych i jedną podatność wykrytą przez `npm audit`.

## Weryfikacja wersji `8bd4087` – 16 grudnia 2026 r.

- [KAN-61 – testy regresji](./KAN-61_Raport_regresja_8bd4087.docx). Sekcja 2 przedstawia stan napraw zgłoszonych błędów. Na tym etapie zaliczono **56/60** scenariuszy z macierzy.
- [KAN-62 – instalacja na czystym stanowisku](./KAN-62_Raport_czyste_stanowisko.docx). Po sprawdzeniu instalacji z nowej kopii repozytorium liczba zaliczonych scenariuszy wzrosła do **57/60**.
- [Przegląd funkcji](./Raport_Przeglad_Funkcji_Mirmilowo.docx) przedstawia widoki gościa, mieszkańca i administratora na 33 zrzutach ekranu.

## Raporty szczegółowe – 1 i 14 grudnia 2026 r.

| Raport | Zakres |
| --- | --- |
| [KAN-51](./KAN-51_Raport_wersja_bazowa.docx) | Wersja bazowa i wyniki pierwszego przebiegu testów z 1 grudnia |
| [KAN-52](./KAN-52_Raport_regresja_BUG-08-13.docx) | Weryfikacja poprawek błędów od BUG-08 do BUG-13 |
| [KAN-53](./KAN-53_Raport_macierz_wymagan.docx) | Projektowanie scenariuszy i ich powiązanie z wymaganiami |
| [KAN-54](./KAN-54_Raport_konta_i_role.docx) | Rejestracja, zatwierdzanie kont przez administratora i uprawnienia użytkowników |
| [KAN-55](./KAN-55_Raport_moduly_publiczne.docx) | Moduły publiczne, ogłoszenia, dokumenty i formularz kontaktowy |
| [KAN-56](./KAN-56_Raport_e-mieszkaniec.docx) | E-mieszkaniec – wnioski, załączniki, statusy i symulacja podpisu |
| [KAN-57](./KAN-57_Raport_czat_i_kalendarz.docx) | Kalendarz i testy czatu na poziomie bazy danych |
| [KAN-58](./KAN-58_Raport_testy_i_integracja.docx) | Testy jednostkowe, pokrycie kodu i testy integracyjne z bazą MariaDB |
| [KAN-59](./KAN-59_Raport_wydajnosc.docx) | Testy obciążeniowe i porównanie wydajności przed optymalizacją i po niej |
| [KAN-60](./KAN-60_Raport_debugowanie.docx) | Debugowanie błędu B-58-1 i weryfikacja poprawki na kopii aplikacji |
