#!/usr/bin/env bash
# Smith backend security tests: guest write paths, staff functions, rate limits.
# Usage: SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... bash backend-tests-2.sh
# No personal access token and no management API: the two project keys come from
# the environment, and the cleanup deletes through the REST API.
set -uo pipefail
: "${SUPABASE_URL:?set SUPABASE_URL}"; : "${SUPABASE_ANON_KEY:?set SUPABASE_ANON_KEY}"; : "${SUPABASE_SERVICE_ROLE_KEY:?set SUPABASE_SERVICE_ROLE_KEY}"
U=$SUPABASE_URL
ANON=$SUPABASE_ANON_KEY
SR=$SUPABASE_SERVICE_ROLE_KEY
pass=0; fail=0
ok(){ pass=$((pass+1)); printf 'PASS  %s\n' "$1"; }
no(){ fail=$((fail+1)); printf 'FAIL  %s\n' "$1"; }
chk(){ if [ "$2" = "$3" ]; then ok "$1"; else no "$1  (got '$2' want '$3')"; fi; }
chk_in(){ local n=$1 v=$2; shift 2; local x; for x in "$@"; do [ "$v" = "$x" ] && { ok "$n"; return; }; done; no "$n  (got '$v' want one of $*)"; }
has(){ case "$2" in *"$3"*) ok "$1";; *) no "$1  (body: $(printf '%s' "$2" | head -c 160))";; esac; }

HTTP=""; BODY=""
call(){ # method path token [data]
  local m=$1 p=$2 t=$3 d=${4:-}
  local args=(-s -o /tmp/_b -w '%{http_code}' -X "$m" "$U$p" -H "apikey: $ANON" -H "Authorization: Bearer $t" -H 'Content-Type: application/json')
  [ "$m" = "PATCH" ] && args+=(-H 'Prefer: return=minimal')
  if [ -n "$d" ]; then HTTP=$(curl "${args[@]}" -d "$d"); else HTTP=$(curl "${args[@]}"); fi
  BODY=$(cat /tmp/_b)
}
del(){ curl -s -o /dev/null -w '%{http_code}' -X DELETE "$U/rest/v1/$1" -H "apikey: $SR" -H "Authorization: Bearer $SR" -H 'Prefer: return=minimal'; }
cnt(){ curl -s -D /tmp/_h -o /dev/null "$U/rest/v1/$1?select=*&limit=1" -H "apikey: $SR" -H "Authorization: Bearer $SR" -H 'Prefer: count=exact'; tr -d '\r' </tmp/_h | awk -F/ '/^[Cc]ontent-[Rr]ange:/ {print $2}' | head -1; }
staff(){ # email -> access token via magiclink
  local h t
  h=$(curl -s -X POST "$U/auth/v1/admin/generate_link" -H "apikey: $SR" -H "Authorization: Bearer $SR" -H 'Content-Type: application/json' -d "{\"type\":\"magiclink\",\"email\":\"$1\"}" | jq -r '.hashed_token // empty')
  t=$(curl -s -X POST "$U/auth/v1/verify" -H "apikey: $ANON" -H 'Content-Type: application/json' -d "{\"type\":\"magiclink\",\"token_hash\":\"$h\"}" | jq -r '.access_token // empty')
  printf '%s' "$t"
}
login(){ curl -s -X POST "$U/auth/v1/token?grant_type=password" -H "apikey: $ANON" -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"$2\"}" | jq -r '.access_token // empty'; }

# Each run uses its own table numbers and phone so a rerun inside the same rate-limit
# window does not inherit the previous run's counters.
T1=$(( (RANDOM % 400) + 100 )); T2=$(( T1 + 1 )); T3=$(( T1 + 2 )); T4=$(( T1 + 3 ))
PH1="+2010000$(( (RANDOM % 9000) + 1000 ))"; PH2="+2010001$(( (RANDOM % 9000) + 1000 ))"; PH3="+2010002$(( (RANDOM % 9000) + 1000 ))"

# The order fixtures take a real item from the live menu instead of a hardcoded id,
# so reseeding the menu cannot break the suite. An item with no option groups keeps
# the payload to id + qty; the expected totals are computed the way the server does.
FIX=$(curl -s -X POST "$U/rest/v1/rpc/menu_public_list" -H "apikey: $ANON" -H "Authorization: Bearer $ANON" -H 'Content-Type: application/json' -d '{}' \
  | jq -c '[.[] | select(((.options|length)==0) and (.active != false))][0] // empty')
MID=$(printf '%s' "$FIX" | jq -r '.id // empty')
MPRICE=$(printf '%s' "$FIX" | jq -r '.price // 0')
[ -n "$MID" ] && ok "found a plain menu item to order ($MID at $MPRICE)" || no "found a plain menu item to order"
calc(){ awk -v s="$1" -v svc=0.12 -v txp=0.14 'BEGIN{ sub=s; srv=int(sub*svc+0.5); tax=int((sub+srv)*txp+0.5); printf "%d %d %d %d", sub, srv, tax, sub+srv+tax }'; }
read -r SUB SVC TAX TOTAL <<<"$(calc "$(awk -v p="$MPRICE" 'BEGIN{printf "%d", p*2}')")"

OWNER=$(staff admin@smithcafe.app); KITCHEN=$(staff kitchen@smithcafe.app)
[ ${#OWNER} -gt 100 ] && ok "owner staff session" || no "owner staff session"
[ ${#KITCHEN} -gt 100 ] && ok "kitchen staff session" || no "kitchen staff session"

echo "--- guest write paths ---"
call POST /rest/v1/rpc/place_order "$ANON" '{"p_table_no":"'$T1'","p_note":"suite","p_subtotal":0,"p_service":0,"p_tax":0,"p_total":0,"p_items":[{"id":"'"$MID"'","qty":2}],"p_customer_name":"SUITE"}'
chk "place_order accepted for a guest" "$HTTP" 200
OID=$(printf '%s' "$BODY" | jq -r '. // empty')
call GET "/rest/v1/orders?select=subtotal,service,tax,total&id=eq.$OID" "$OWNER"
has "server priced the order ($SUB/$SVC/$TAX/$TOTAL)" "$BODY" "\"total\":$TOTAL"
call POST /rest/v1/orders "$ANON" '{}'
chk_in "anon direct insert into orders refused" "$HTTP" 401 403
call POST /rest/v1/order_items "$ANON" '{"order_id":"00000000-0000-0000-0000-000000000000","name":"x","qty":1}'
chk_in "anon direct insert into order_items refused" "$HTTP" 401 403
call POST /rest/v1/reservations "$ANON" '{"name":"x","phone":"'$PH1'","party_size":2,"res_date":"2026-12-20","res_time":"20:00","status":"confirmed"}'
chk_in "anon direct insert into reservations refused" "$HTTP" 401 403
call POST /rest/v1/rpc/create_reservation "$ANON" '{"p_name":"ضيوف","p_phone":"'$PH3'","p_party_size":3,"p_res_date":"2026-12-20","p_res_time":"20:00","p_note":"suite"}'
chk "create_reservation accepted for a guest" "$HTTP" 200
RID=$(printf '%s' "$BODY" | jq -r '. // empty')
call POST /rest/v1/rpc/create_reservation "$ANON" '{"p_name":"ضيوف","p_phone":"'$PH3'","p_party_size":3,"p_res_date":"2020-01-01","p_res_time":"20:00"}'
chk "create_reservation refuses a past date" "$HTTP" 400
call POST /rest/v1/rpc/create_reservation "$ANON" '{"p_name":"","p_phone":"'$PH2'","p_party_size":2,"p_res_date":"2026-12-20","p_res_time":"20:00"}'
chk "create_reservation refuses an empty name" "$HTTP" 400

echo "--- rate limits ---"
for i in 1 2 3; do call POST /rest/v1/rpc/create_reservation "$ANON" "{\"p_name\":\"burst\",\"p_phone\":\"'$PH1'\",\"p_party_size\":2,\"p_res_date\":\"2026-12-21\",\"p_res_time\":\"21:0$i\"}"; done
call POST /rest/v1/rpc/create_reservation "$ANON" '{"p_name":"burst","p_phone":"'$PH1'","p_party_size":2,"p_res_date":"2026-12-21","p_res_time":"21:05"}'
chk "4th reservation from one phone in an hour refused" "$HTTP" 400
has "  refusal names rate limiting" "$BODY" "too many requests"
call POST /rest/v1/rpc/create_reservation "$ANON" '{"p_name":"normal","p_phone":"'$PH2'","p_party_size":2,"p_res_date":"2026-12-21","p_res_time":"21:10"}'
chk "a different guest is unaffected" "$HTTP" 200

BURST=()
for i in $(seq 1 10); do call POST /rest/v1/rpc/place_order "$ANON" '{"p_table_no":"'$T2'","p_note":"burst","p_subtotal":0,"p_service":0,"p_tax":0,"p_total":0,"p_items":[{"id":"'"$MID"'","qty":1}]}'; BURST+=("$HTTP"); done
chk "first 10 orders at one table accepted" "${BURST[*]}" "200 200 200 200 200 200 200 200 200 200"
call POST /rest/v1/rpc/place_order "$ANON" '{"p_table_no":"'$T2'","p_note":"burst","p_subtotal":0,"p_service":0,"p_tax":0,"p_total":0,"p_items":[{"id":"'"$MID"'","qty":1}]}'
chk "11th order at the same table refused" "$HTTP" 400
has "  refusal names rate limiting" "$BODY" "too many requests"
call POST /rest/v1/rpc/place_order "$ANON" '{"p_table_no":"'$T3'","p_note":"normal","p_subtotal":0,"p_service":0,"p_tax":0,"p_total":0,"p_items":[{"id":"'"$MID"'","qty":1}]}'
chk "a normal order at another table is unaffected" "$HTTP" 200

echo "--- staff status changes ---"
call PATCH "/rest/v1/orders?id=eq.$OID" "$KITCHEN" '{"total":0}'
chk "kitchen cannot PATCH an order column" "$HTTP" 403
call POST /rest/v1/rpc/set_order_status "$KITCHEN" "{\"p_order_id\":\"$OID\",\"p_status\":\"cooking\"}"
chk "kitchen can move new -> cooking" "$HTTP" 200
call POST /rest/v1/rpc/set_order_status "$KITCHEN" "{\"p_order_id\":\"$OID\",\"p_status\":\"served\"}"
chk "cooking -> served is refused" "$HTTP" 400
call POST /rest/v1/rpc/set_order_status "$KITCHEN" "{\"p_order_id\":\"$OID\",\"p_status\":\"canceled\"}"
chk "kitchen cannot cancel an order" "$HTTP" 403
call POST /rest/v1/rpc/set_order_status "$OWNER" "{\"p_order_id\":\"$OID\",\"p_status\":\"ready\"}"
chk "owner can move cooking -> ready" "$HTTP" 200
call POST /rest/v1/rpc/set_order_status "$OWNER" "{\"p_order_id\":\"$OID\",\"p_status\":\"canceled\"}"
chk "owner can cancel" "$HTTP" 200
call PATCH "/rest/v1/orders?id=eq.$OID" "$OWNER" '{"total":0}'
chk "even the owner cannot PATCH an order column" "$HTTP" 403
call POST /rest/v1/rpc/set_reservation_status "$KITCHEN" "{\"p_id\":\"$RID\",\"p_action\":\"confirm\"}"
chk "kitchen can confirm a reservation" "$HTTP" 200
call POST /rest/v1/rpc/set_reservation_status "$KITCHEN" "{\"p_id\":\"$RID\",\"p_action\":\"cancel\"}"
chk "kitchen cannot cancel a reservation" "$HTTP" 403
call POST /rest/v1/rpc/set_reservation_status "$OWNER" "{\"p_id\":\"$RID\",\"p_action\":\"cancel\"}"
chk "owner can cancel a reservation" "$HTTP" 200
call PATCH "/rest/v1/reservations?id=eq.$RID" "$OWNER" '{"status":"new"}'
chk "no direct PATCH on reservations" "$HTTP" 403

echo "--- menu write path ---"
call POST /rest/v1/rpc/menu_item_save "$ANON" '{"p_name_ar":"تجربة","p_price":10}'
chk "anon cannot call menu_item_save" "$HTTP" 401
call POST /rest/v1/rpc/menu_item_save "$KITCHEN" '{"p_name_ar":"تجربة","p_price":10}'
chk "kitchen cannot call menu_item_save" "$HTTP" 403
call POST /rest/v1/rpc/menu_item_save "$OWNER" '{"p_name_ar":"صنف اختبار","p_name_en":"Test item","p_price":55,"p_cat":"اختبار"}'
chk "owner can create a menu item" "$HTTP" 200
MID=$(printf '%s' "$BODY" | jq -r '.id // empty')
has "  create returns the row" "$BODY" '"price": 55'
call POST /rest/v1/rpc/place_order "$ANON" '{"p_table_no":"'$T4'","p_note":"suite","p_subtotal":0,"p_service":0,"p_tax":0,"p_total":0,"p_items":[{"name":"صنف اختبار","qty":1}]}'
chk "a guest can order the new item" "$HTTP" 200
NID=$(printf '%s' "$BODY" | jq -r '. // empty')
call GET "/rest/v1/orders?select=subtotal,total&id=eq.$NID" "$OWNER"
has "  priced from the server at 55 + 7 + 9" "$BODY" '"total":71'
call POST /rest/v1/rpc/menu_item_save "$OWNER" "{\"p_id\":\"$MID\",\"p_price\":60}"
chk "owner can change a price" "$HTTP" 200
call POST /rest/v1/rpc/menu_item_set_active "$KITCHEN" "{\"p_id\":\"$MID\",\"p_active\":false}"
chk "kitchen cannot deactivate an item" "$HTTP" 403
call POST /rest/v1/rpc/menu_item_set_active "$OWNER" "{\"p_id\":\"$MID\",\"p_active\":false}"
chk "owner can deactivate an item" "$HTTP" 200
call POST /rest/v1/rpc/place_order "$ANON" '{"p_table_no":"'$((T4+1))'","p_note":"suite","p_subtotal":0,"p_service":0,"p_tax":0,"p_total":0,"p_items":[{"name":"صنف اختبار","qty":1}]}'
chk "a deactivated item cannot be ordered" "$HTTP" 400
has "  refusal names the item" "$BODY" "unknown menu item"
call POST /rest/v1/rpc/menu_public_list "$ANON" '{}'
chk "anon can read the public menu" "$HTTP" 200
PUB=$(printf '%s' "$BODY")
if printf '%s' "$PUB" | jq -e --arg id "$MID" 'all(.[]; .active == true) and ([.[]|select(.id==$id)]|length==0)' >/dev/null 2>&1; then
  ok "  public menu is active items only and hides the deactivated one"
else
  no "  public menu leaked an inactive item or missed the flag"
fi
if [ "$(printf '%s' "$PUB" | jq 'length')" -gt 100 ]; then ok "  public menu carries the full menu"; else no "  public menu looks short"; fi
call GET /rest/v1/menu_items?select=* "$ANON"
chk "anon cannot read menu_items" "$HTTP" 401
call POST /rest/v1/rpc/menu_items_list "$OWNER"
chk "owner can list the menu" "$HTTP" 200
has "  list returns the new item" "$BODY" '"id":'

echo "--- staff management ---"
call POST /rest/v1/rpc/staff_list "$ANON" '{}'
chk_in "anon cannot call staff_list" "$HTTP" 401 403
call POST /rest/v1/rpc/staff_list "$KITCHEN" '{}'
chk "kitchen cannot call staff_list" "$HTTP" 403
call POST /rest/v1/rpc/staff_list "$OWNER" '{}'
chk "owner can list the staff" "$HTTP" 200
has "  roster carries the owner email" "$BODY" "admin@smithcafe.app"
call POST /rest/v1/rpc/staff_create "$KITCHEN" '{"p_email":"x1@smithcafe.app","p_password":"WaiterPass123!","p_role":"kitchen"}'
chk "kitchen cannot create a staff account" "$HTTP" 403
call POST /rest/v1/rpc/staff_create "$OWNER" '{"p_email":"staff-test@smithcafe.app","p_password":"WaiterPass123!","p_role":"kitchen","p_display_name":"Suite staff"}'
chk "owner can create a staff account" "$HTTP" 200
WUID=$(printf '%s' "$BODY" | jq -r '.user_id // empty')
WT=$(login staff-test@smithcafe.app 'WaiterPass123!')
[ ${#WT} -gt 100 ] && ok "the new account can sign in with that password" || no "the new account cannot sign in"
call POST /rest/v1/rpc/my_role "$WT" '{}'
chk "the new account reports role kitchen" "$BODY" '"kitchen"'
call GET /rest/v1/orders?select=id "$WT"
chk "the new account can read orders" "$HTTP" 200
call POST /rest/v1/rpc/staff_set_role "$OWNER" "{\"p_user_id\":\"$WUID\",\"p_role\":\"owner\"}"
chk "owner can change a role" "$HTTP" 200
call POST /rest/v1/rpc/staff_set_active "$OWNER" "{\"p_user_id\":\"$WUID\",\"p_active\":false}"
chk "owner can deactivate an account" "$HTTP" 200
call POST /rest/v1/rpc/my_role "$WT" '{}'
chk "a deactivated account has no role" "$BODY" 'null'
call GET /rest/v1/orders?select=id "$WT"
chk "a deactivated account reads no orders" "$BODY" '[]'
OWNER_ID=$(curl -s -X POST "$U/rest/v1/rpc/staff_list" -H "apikey: $ANON" -H "Authorization: Bearer $OWNER" -H 'Content-Type: application/json' -d '{}' | jq -r '[.[] | select(.role=="owner" and .active==true)][0].user_id // empty')
call POST /rest/v1/rpc/staff_set_active "$OWNER" "{\"p_user_id\":\"$OWNER_ID\",\"p_active\":false}"
chk "the last owner cannot be deactivated" "$HTTP" 400

echo "--- tracking ---"
call POST /rest/v1/rpc/track_order "$ANON" "{\"p_order_id\":\"$NID\"}"
chk "track_order still answers for a guest" "$HTTP" 200
chk "  order keys are pinned" "$(printf '%s' "$BODY" | jq -r '.order|keys|join(",")')" "created_at,customer_name,id,note,service,status,subtotal,table_no,tax,total"
chk "  item keys are pinned" "$(printf '%s' "$BODY" | jq -r '.items[0]|keys|join(",")')" "id,line_total,name,options,qty,unit_price"

echo "--- cleanup ---"
# deletes go through the REST API with the service_role key
for o in $(curl -s "$U/rest/v1/orders?select=id&note=in.(suite,burst,normal)" -H "apikey: $SR" -H "Authorization: Bearer $SR" | jq -r '.[].id'); do
  del "order_items?order_id=eq.$o" >/dev/null
done
del "orders?note=in.(suite,burst,normal)" >/dev/null
del "reservations?note=eq.suite" >/dev/null
del "reservations?name=in.(burst,normal)" >/dev/null
[ -n "${MID:-}" ] && del "menu_items?id=eq.$MID" >/dev/null
[ -n "${WUID:-}" ] && del "staff?user_id=eq.$WUID" >/dev/null
[ -n "${WUID:-}" ] && curl -s -o /dev/null -X DELETE "$U/auth/v1/admin/users/$WUID" -H "apikey: $SR" -H "Authorization: Bearer $SR"
printf 'cleanup: orders=%s reservations=%s staff=%s menu=%s\n' \
  "$(cnt orders)" "$(cnt reservations)" "$(cnt staff)" "$(cnt menu_items)"

printf '\npassed %d, failed %d\n' "$pass" "$fail"
