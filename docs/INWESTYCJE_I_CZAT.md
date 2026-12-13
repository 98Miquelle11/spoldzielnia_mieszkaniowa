# Inwestycje i czat: kontrakt API i decyzje

Dokument do wspólnego odbioru (backend, frontend, testy). Wszystkie odpowiedzi to JSON; zmiany wymagają
sesji, nagłówka `Origin` zgodnego z `APP_ORIGIN` i `Content-Type: application/json` (jak reszta API).
Listy stronicowane (`page` od 1, `limit` 1–50, domyślnie 20) zwracają `{ "items": [...], "pagination": { "page", "limit", "has_more" } }`.

## Inwestycje

Statusy: `PLANNING`, `IN_PROGRESS`, `COMPLETED`, `ON_HOLD`. Daty: `RRRR-MM-DD` na wejściu; na wyjściu północ UTC
(frontend obcina do dnia). Nowa inwestycja jest **ukryta** (`is_published = 0`) do czasu publikacji.

| Metoda i ścieżka | Dostęp | Opis |
|---|---|---|
| `GET /api/investments?status=&page=&limit=` | publiczny | tylko opublikowane; `status` opcjonalny, jedna wartość; kolejność: w realizacji, planowane, wstrzymane, zakończone, potem najnowsze |
| `GET /api/investments/{id}` | publiczny | szczegóły; ukryta lub nieistniejąca: `404` |
| `GET /api/admin/investments` | admin | wszystkie, z `is_published` |
| `GET /api/admin/investments/{id}` | admin | szczegóły z `is_published` |
| `POST /api/admin/investments` | admin | `201` + `Location` + `{ "id" }` |
| `PUT /api/admin/investments/{id}` | admin | `204`; pełna zamiana pól formularza |
| `PATCH /api/admin/investments/{id}/publication` | admin | `{ "published": bool }`, `204`, idempotentne |

Pola formularza (`POST`/`PUT`): `title` (1–200 znaków), `description` (1–10000), `status`, `progress` (0–100 całkowite),
`budget` (liczba ≥ 0 lub `null`), `start_date`, `end_date` (daty lub `null`, koniec nie wcześniej niż start),
`contractor` (do 255 znaków lub `null`), `gallery_urls` (do 20 adresów HTTP/HTTPS). Publikacja nie jest polem formularza.
Reguły spójności: `PLANNING` wymaga postępu 0, `COMPLETED` wymaga postępu 100.
Błędy walidacji: `400` z `{ "error", "fields": { "<pole>": "<komunikat>" } }`.

## Czat mieszkańców

Dostęp: zalogowany mieszkaniec lub administrator. Autor jest widoczny jako `author_label`
(`Mieszkaniec #<id>` albo `Administrator`), **adres e-mail nigdy nie trafia do innych mieszkańców**.
Moderacja polega na ukrywaniu (`hidden_at`, `hidden_by`), nie na usuwaniu: historia zostaje w bazie.

| Metoda i ścieżka | Dostęp | Opis |
|---|---|---|
| `GET /api/chat/messages` | mieszkaniec, admin | najnowsze wiadomości (rosnąco po `id`); `limit` 1–100 (domyślnie 50) |
| `GET /api/chat/messages?before_id=N` | j.w. | starsze niż `N` (historia); `has_more` = są jeszcze starsze |
| `GET /api/chat/messages?after_id=N&min_id=M` | j.w. | nowsze niż `N` (odświeżanie); `hidden_ids` = ukryte wiadomości o `id >= M`, które klient ma usunąć z widoku |
| `POST /api/chat/messages` | j.w. | `{ "body" }` (1–1000 znaków, bez znaków sterujących poza nową linią); `201` + `{ "item" }`; `429` (`chat_rate_limited`) po 10 wiadomościach w 30 s |
| `GET /api/admin/chat/messages` | admin | wszystkie, także ukryte, najnowsze pierwsze; z `author_email`, `hidden`, `hidden_by` |
| `PATCH /api/admin/chat/messages/{id}/visibility` | admin | `{ "hidden": bool }`, `204`, idempotentne |

Elementy `items` widoczne dla mieszkańca: `id`, `author_label`, `author_role`, `mine`, `body`, `created_at`.
Odświeżanie: klient pyta co 5 s (tylko gdy karta jest widoczna), bez WebSocketów (działa przez proxy Next.js).
Znana granica: wiadomość **przywrócona** przez moderatora pojawia się u innych dopiero po przeładowaniu czatu.

## Decyzje podjęte bez potwierdzenia (do akceptacji zespołu)

1. `is_published` dla inwestycji (migracja 013). Po jej wykonaniu istniejące rekordy (np. z `seed.sql`) są ukryte.
2. Numery migracji 013 i 014: w repo brakuje 008 i 009, więc numer może kolidować z inną gałęzią.
3. Czat jest jeden, wspólny (nie per inwestycja), autor jako `Mieszkaniec #id`; pełna nazwa wymagałaby zmiany rejestracji.
4. Brak kluczy obcych w `chat_messages` (nieznany dokładny typ `users.id`); wersja z FK jest w komentarzu migracji.
5. Spójność statusu i postępu (planowana = 0%, zakończona = 100%) jest w `Input.Normalize`, a nie w `Investment.Validate`, żeby nie zmieniać istniejącego modelu i jego testów.

## Do wklejenia w DOKUMENTACJA.md

Tabela etapów (wiersze 8 i 10):

    8   Inwestycje    Wykonany: publiczna lista i szczegóły (/inwestycje, /inwestycje/{id}), panel /admin/inwestycje (daty, status, postęp, publikacja)
    10  Czat mieszkańców    Wykonany: /czat (historia, autorzy, odświeżanie co 5 s), moderacja w /admin/czat (ukrywanie i przywracanie)

Punkt 3.4 (zastąpić skopiowany tekst o ogłoszeniach):

    **Inwestycje.** Publiczna lista /inwestycje z filtrem statusu i paskiem postępu oraz strona /inwestycje/{id} (opis, terminy,
    budżet, wykonawca, galeria). Administrator edytuje daty, status i postęp w /admin/inwestycje; nowa inwestycja jest ukryta,
    dopóki jej nie opublikuje. API: GET /api/investments, GET /api/investments/{id}, /api/admin/investments.

Punkt 3.5, czat: zastąpić zdanie „Czat nadal jest stroną zastępczą” opisem z sekcji „Czat mieszkańców” powyżej.
