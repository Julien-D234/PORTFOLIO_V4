#!/bin/sh
# CI : démarre la vraie pile de production (Caddy en HTTPS local) et vérifie qu'elle fonctionne.
set -eu

base="https://localhost"
jar="$(mktemp)"
fail() { echo "ECHEC : $1" >&2; docker compose ps -a; docker compose logs --tail=80; exit 1; }
code() { curl -ksS -o /dev/null -w '%{http_code}' "$@"; }

sh scripts/init-env.sh localhost
docker compose up -d --build || fail "démarrage"

i=0
until [ "$(code "$base/api/health" 2>/dev/null)" = "200" ]; do
  i=$((i + 1))
  [ "$i" -lt 60 ] || fail "santé"
  sleep 2
done
echo "OK santé en HTTPS"

if docker compose ps --format '{{.Ports}}' app | grep -q -- '->3000'; then fail "port 3000 publié"; fi
echo "OK port 3000 non publié"

[ "$(code "$base/fr/admin")" = "307" ] || fail "/fr/admin anonyme"
echo "OK admin protégé"

ADMIN_PASSWORD="$(openssl rand -hex 16)"
export ADMIN_PASSWORD
docker compose run --rm -T -e ADMIN_PASSWORD migrate npm run create-admin -- --email ci@example.com --name CI || fail "create-admin"
login="$(code -c "$jar" -H "origin: $base" -H 'content-type: application/json' \
  -d "{\"email\":\"ci@example.com\",\"password\":\"$ADMIN_PASSWORD\"}" "$base/api/auth/sign-in/email")"
[ "$login" = "200" ] || fail "connexion ($login)"
[ "$(code -b "$jar" "$base/fr/admin")" = "200" ] || fail "/fr/admin en admin"
echo "OK connexion admin"

# Envoi d'une image : vérifie sharp et le volume des médias dans le conteneur.
image="$(mktemp)"
python3 - "$image" <<'PY'
import struct, sys, zlib
def chunk(t, d):
    return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
raw = (b"\0" + b"\x40\x80\xc0" * 200) * 200
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 200, 200, 8, 2, 0, 0, 0))
png += chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
open(sys.argv[1], "wb").write(png)
PY
upload="$(code -b "$jar" -H "origin: $base" -H 'content-type: image/png' --data-binary "@$image" "$base/api/admin/media")"
[ "$upload" = "201" ] || fail "envoi d'image ($upload)"
echo "OK envoi d'image"

docker compose stop db
[ "$(code "$base/api/health")" = "503" ] || fail "santé sans base"
docker compose start db
i=0
until [ "$(code "$base/api/health" 2>/dev/null)" = "200" ]; do
  i=$((i + 1))
  [ "$i" -lt 30 ] || fail "reprise après coupure de la base"
  sleep 2
done
echo "OK reprise après coupure de la base"
rm -f "$jar"
