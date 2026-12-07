#!/usr/bin/env bash
# Export the live Smith tables to timestamped files.
# Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
# Reads only: orders, order_items, reservations, menu_items, menu_settings, staff (no secrets).
set -euo pipefail
: "${SUPABASE_URL:?set SUPABASE_URL}"
: "${SUPABASE_SERVICE_ROLE_KEY:?set SUPABASE_SERVICE_ROLE_KEY}"
OUT=${1:-backups}
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$OUT"
export_all() {
  local table="$1"
  local order="${2:-id.asc}"
  local file="$OUT/${table}-$STAMP.json"
  local code
  code=$(curl -sS -o "$file" -w '%{http_code}' \
    "$SUPABASE_URL/rest/v1/$table?select=*&order=$order&limit=100000" \
    -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
  if [ "$code" != "200" ]; then echo "FAIL $table http $code" >&2; cat "$file" >&2; exit 1; fi
  printf '%-14s %6s rows  %s\n' "$table" "$(jq 'length' "$file")" "$(basename "$file")"
}
export_all orders
export_all order_items id.asc
export_all reservations
export_all menu_items id.asc
export_all menu_settings id.asc
export_all staff user_id.asc
echo "wrote $OUT/*-$STAMP.json"
