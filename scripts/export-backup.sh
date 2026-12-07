#!/usr/bin/env bash
# Read-only dump of the Smith tables through the Supabase management API.
# One credential only: SUPABASE_PAT (the same personal access token the backend
# tests use). It is never printed, never written into a file that is uploaded,
# and the only statements this script sends are SELECTs.
set -euo pipefail
: "${SUPABASE_PAT:?set SUPABASE_PAT to a Supabase personal access token}"
PROJECT_REF=${PROJECT_REF:-ehrbboimgerdtritguam}
OUT=${1:-backups}
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$OUT"

dump() {
  local table="$1" order="$2"
  local file="$OUT/${table}-$STAMP.json"
  local query="select coalesce(jsonb_agg(t order by ${order}), '[]'::jsonb) as rows from public.${table} t"
  local payload code
  payload=$(jq -n --arg q "$query" '{query:$q}')
  code=$(printf '%s' "$payload" | curl -sS -o "$file.raw" -w '%{http_code}' \
    -X POST "https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query" \
    -H "Authorization: Bearer ${SUPABASE_PAT}" -H 'Content-Type: application/json' -d @-)
  if [ "$code" != "200" ] && [ "$code" != "201" ]; then
    echo "FAIL ${table} http ${code}" >&2
    head -c 400 "$file.raw" >&2
    exit 1
  fi
  if ! jq -e '.[0].rows' "$file.raw" >/dev/null 2>&1; then
    echo "FAIL ${table} response was not a row set" >&2
    head -c 400 "$file.raw" >&2
    exit 1
  fi
  jq '.[0].rows' "$file.raw" > "$file"
  rm -f "$file.raw"
  printf '%-20s %6s rows  %s\n' "$table" "$(jq 'length' "$file")" "$(basename "$file")"
}

dump menu_sections id
dump menu_items id
dump menu_option_groups id
dump menu_options id
dump menu_settings id
dump orders created_at
dump order_items id
dump order_item_options order_item_id
dump reservations created_at
dump staff user_id
echo "wrote $OUT/*-$STAMP.json"
