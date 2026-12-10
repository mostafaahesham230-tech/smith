#!/usr/bin/env bash
# Read-only dump of the Smith tables through the project's own REST API.
# One credential: SUPABASE_SERVICE_ROLE_KEY, a project key that does not expire
# with a personal access token. Every request is a GET; nothing is written back.
# Each table is paged past the 1000-row response cap and checked against the
# server's own exact count, so a truncated dump fails instead of uploading.
set -euo pipefail
: "${SUPABASE_URL:?set SUPABASE_URL, e.g. https://<ref>.supabase.co}"
: "${SUPABASE_SERVICE_ROLE_KEY:?set SUPABASE_SERVICE_ROLE_KEY}"
OUT=${1:-backups}
PAGE=${PAGE:-1000}
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$OUT"
AUTH=(-H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}")
fail(){ echo "FAIL $*" >&2; exit 1; }

# table:order-column, the same set the previous dump wrote
TABLES="menu_sections:id menu_items:id menu_option_groups:id menu_options:id menu_settings:id orders:created_at order_items:id order_item_options:order_item_id reservations:created_at staff:user_id"

exact_count() { # table -> rows the server says it holds
  local table=$1 header
  header=$(curl -sS -D - -o /dev/null -X GET \
    "${AUTH[@]}" -H 'Prefer: count=exact' \
    "$SUPABASE_URL/rest/v1/${table}?select=*&limit=1" || true)
  printf '%s' "$header" | tr -d '\r' \
    | awk -F/ '/^[Cc]ontent-[Rr]ange:/ {print $2}' | head -1
}

for pair in $TABLES; do
  table=${pair%%:*}; order=${pair##*:}
  file="$OUT/${table}-$STAMP.json"
  total=$(exact_count "$table")
  case "$total" in ''|*[!0-9]*) fail "$table: the server did not report a row count, refusing to dump blind" ;; esac

  : > "$file.raw"
  offset=0
  while [ "$offset" -lt "$total" ]; do
    page=$(curl -sS -X GET "${AUTH[@]}" \
      "$SUPABASE_URL/rest/v1/${table}?select=*&order=${order}.asc&limit=${PAGE}&offset=${offset}")
    printf '%s' "$page" | jq -e 'type == "array"' >/dev/null \
      || fail "$table: page at offset $offset was not a JSON array: $(printf '%s' "$page" | head -c 200)"
    printf '%s\n' "$page" >> "$file.raw"
    got=$(printf '%s' "$page" | jq 'length')
    [ "$got" -gt 0 ] || fail "$table: paging stalled at offset $offset of $total"
    offset=$(( offset + got ))
  done
  if [ "$total" -eq 0 ]; then printf '[]' > "$file"; else jq -s 'add' "$file.raw" > "$file"; fi
  rm -f "$file.raw"

  written=$(jq 'length' "$file")
  if [ "$written" != "$total" ]; then
    fail "$table: wrote $written rows but the server holds $total"
  fi
  printf '%-20s %6s rows  %s\n' "$table" "$written" "$(basename "$file")"
done

echo "wrote $OUT/*-$STAMP.json"
