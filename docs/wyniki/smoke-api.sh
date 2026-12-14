#!/usr/bin/env bash
# Scenariusz integracyjny API (S3/S4): rejestracja -> akceptacja -> logowanie -> wniosek -> obsługa.
# Wymaga działającego backendu Go z bazą zawierającą konta demonstracyjne (backend/cmd, DEMO_PASSWORD).
# Użycie: API=http://127.0.0.1:8080 ORIGIN=http://localhost:3000 DEMO_PASSWORD='...' ./smoke-api.sh
# Używaj osobnej bazy testowej: skrypt tworzy konto, wniosek i wiadomość kontaktową.
set -u
API=${API:-http://127.0.0.1:8080}
ORIGIN=${ORIGIN:-http://localhost:3000}
PASS=${DEMO_PASSWORD:?Ustaw DEMO_PASSWORD}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
O="Origin: $ORIGIN"
J="Content-Type: application/json"
NEW="nowy.$(date +%s)@example.test"

c() {
  local name=$1 expected=$2; shift 2
  local code
  code=$(curl -s -o "$TMP/body" -w '%{http_code}' "$@")
  local mark=OK; [ "$code" = "$expected" ] || mark=BŁĄD
  printf '%-4s %-50s oczekiwano %s, otrzymano %s  %s\n' "$mark" "$name" "$expected" "$code" "$(head -c 110 "$TMP/body")"
}

c "health" 200 "$API/api/health"
c "rejestracja mieszkańca" 201 -X POST "$API/api/auth/register" -H "$O" -H "$J" -d "{\"email\":\"$NEW\",\"password\":\"BardzoDlugie123\"}"
c "rejestracja z dopisaną rolą" 400 -X POST "$API/api/auth/register" -H "$O" -H "$J" -d '{"email":"x@example.test","password":"BardzoDlugie123","role":"admin"}'
c "logowanie konta pending" 403 -X POST "$API/api/auth/login" -H "$O" -H "$J" -d "{\"email\":\"$NEW\",\"password\":\"BardzoDlugie123\"}"
c "logowanie złym hasłem" 401 -X POST "$API/api/auth/login" -H "$O" -H "$J" -d '{"email":"admin.demo@example.test","password":"zlehaslo12345"}'
c "logowanie bez nagłówka Origin" 403 -X POST "$API/api/auth/login" -H "$J" -d "{\"email\":\"admin.demo@example.test\",\"password\":\"$PASS\"}"
c "logowanie administratora" 200 -c "$TMP/adm" -X POST "$API/api/auth/login" -H "$O" -H "$J" -d "{\"email\":\"admin.demo@example.test\",\"password\":\"$PASS\"}"
ID=$(curl -s -b "$TMP/adm" "$API/api/admin/users?status=pending&limit=50" | grep -o "\"id\":[0-9]*,\"email\":\"$NEW" | grep -o '[0-9]*' | head -1)
c "administrator zatwierdza konto" 200 -b "$TMP/adm" -X PATCH "$API/api/admin/users/$ID/status" -H "$O" -H "$J" -d '{"status":"active"}'
c "logowanie zatwierdzonego mieszkańca" 200 -c "$TMP/res" -X POST "$API/api/auth/login" -H "$O" -H "$J" -d "{\"email\":\"$NEW\",\"password\":\"BardzoDlugie123\"}"
c "mieszkaniec -> API administratora" 403 -b "$TMP/res" "$API/api/admin/users"
c "gość -> lista wniosków" 401 "$API/api/resident/requests"
printf '%%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%%%EOF\n' > "$TMP/t.pdf"
c "mieszkaniec składa wniosek z PDF" 201 -b "$TMP/res" -X POST "$API/api/resident/requests" -H "$O" \
  -F 'request={"type":"general","subject":"Cieknący kran","description":"Kran w kuchni","signature_simulated":true};type=application/json' \
  -F "attachments=@$TMP/t.pdf;type=application/pdf"
RID=$(grep -o '"id":[0-9]*' "$TMP/body" | grep -o '[0-9]*')
printf 'to nie jest pdf' > "$TMP/fake.pdf"
c "wniosek z fałszywym PDF" 400 -b "$TMP/res" -X POST "$API/api/resident/requests" -H "$O" \
  -F 'request={"type":"general","subject":"x","description":"y"}' -F "attachments=@$TMP/fake.pdf"
c "status submitted -> closed (niedozwolony)" 409 -b "$TMP/adm" -X PATCH "$API/api/admin/requests/$RID/status" -H "$O" -H "$J" -d '{"status":"closed"}'
c "status submitted -> in_progress" 200 -b "$TMP/adm" -X PATCH "$API/api/admin/requests/$RID/status" -H "$O" -H "$J" -d '{"status":"in_progress"}'
c "mieszkaniec widzi nowy status i historię" 200 -b "$TMP/res" "$API/api/resident/requests/$RID"
curl -s -c "$TMP/r2" -o /dev/null -X POST "$API/api/auth/login" -H "$O" -H "$J" -d "{\"email\":\"mieszkaniec1.demo@example.test\",\"password\":\"$PASS\"}"
c "inny mieszkaniec -> cudzy wniosek" 404 -b "$TMP/r2" "$API/api/resident/requests/$RID"
c "formularz kontaktowy (gość)" 201 -X POST "$API/api/contact" -H "$O" -H "$J" -d '{"name":"Jan","email":"jan@example.test","subject":"Pytanie","message":"Treść"}'
c "publiczne wydarzenia" 200 "$API/api/events?period=upcoming"
c "publiczne przetargi" 200 "$API/api/announcements?type=TENDER"
c "publiczne inwestycje" 200 "$API/api/investments"
c "dokumenty: druki" 200 "$API/api/content/documents?section=druki"
c "wylogowanie" 200 -b "$TMP/res" -X POST "$API/api/auth/logout" -H "$O" -H "$J" -d '{}'
c "sesja po wylogowaniu" 200 -b "$TMP/res" "$API/api/auth/me"
