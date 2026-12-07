-- Smith live backend schema, generated from the live project (ehrbboimgerdtritguam).
-- Rebuild order: run this file on an empty Supabase project, then deploy the edge-free client.
begin;

create table if not exists public.heartbeat (
  created_at timestamptz default now() not null
);
alter table public.heartbeat enable row level security;
create policy "anon can ping heartbeat" on public.heartbeat for insert to anon with check (true);

create table if not exists public.menu_items (
  id text not null,
  name_ar text not null,
  name_en text,
  price numeric(10,2) not null,
  cat text,
  active boolean default true not null
);
alter table public.menu_items enable row level security;

create table if not exists public.menu_settings (
  id integer default 1 not null,
  service_pct numeric(5,2) default 12 not null,
  tax_pct numeric(5,2) default 14 not null
);
alter table public.menu_settings enable row level security;

create table if not exists public.order_items (
  id uuid default gen_random_uuid() not null,
  order_id uuid not null,
  name text not null,
  qty integer not null,
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) not null
);
alter table public.order_items enable row level security;
create policy "staff can read order items" on public.order_items for select to authenticated using (is_staff());

create table if not exists public.orders (
  id uuid default gen_random_uuid() not null,
  created_at timestamptz default now() not null,
  table_no text,
  status text default 'new'::text not null,
  subtotal numeric(10,2) default 0 not null,
  service numeric(10,2) default 0 not null,
  tax numeric(10,2) default 0 not null,
  total numeric(10,2) default 0 not null,
  note text,
  customer_name text
);
alter table public.orders enable row level security;
create policy "staff can read orders" on public.orders for select to authenticated using (is_staff());

create table if not exists public.rate_limit (
  bucket text not null,
  window_start timestamptz not null,
  hits integer default 0 not null
);
alter table public.rate_limit enable row level security;

create table if not exists public.reservations (
  id uuid default gen_random_uuid() not null,
  created_at timestamptz default now(),
  name text not null,
  phone text not null,
  party_size integer not null,
  res_date date not null,
  res_time time not null,
  note text,
  status text default 'new'::text not null
);
alter table public.reservations enable row level security;
create policy "staff can read reservations" on public.reservations for select to authenticated using (is_staff());

create table if not exists public.staff (
  user_id uuid not null,
  role text not null,
  display_name text,
  created_at timestamptz default now() not null,
  active boolean default true not null
);
alter table public.staff enable row level security;
create policy "staff_self_select" on public.staff for select to authenticated using ((user_id = auth.uid()));

-- functions
CREATE OR REPLACE FUNCTION public._rate_hit(p_bucket text, p_window_seconds integer, p_limit integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_win timestamptz; v_cnt int;
begin
  v_win := to_timestamp(floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limit (bucket, window_start, hits) values (p_bucket, v_win, 1)
  on conflict (bucket, window_start) do update set hits = public.rate_limit.hits + 1
  returning hits into v_cnt;
  if v_cnt > p_limit then
    raise exception 'too many requests, please try again later' using errcode = 'P0001';
  end if;
  if random() < 0.02 then
    delete from public.rate_limit where window_start < now() - interval '1 day';
  end if;
end $function$;
CREATE OR REPLACE FUNCTION public.create_reservation(p_name text, p_phone text, p_party_size integer, p_res_date date, p_res_time time without time zone, p_note text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_id uuid := gen_random_uuid(); v_name text; v_phone text;
begin
  v_name := btrim(coalesce(p_name, ''));
  v_phone := btrim(coalesce(p_phone, ''));
  if v_name = '' then raise exception 'name is required'; end if;
  if v_phone = '' then raise exception 'phone is required'; end if;
  if p_party_size is null or p_party_size < 1 or p_party_size > 40 then raise exception 'invalid party size'; end if;
  if p_res_date is null or p_res_time is null then raise exception 'date and time are required'; end if;
  if p_res_date < current_date then raise exception 'date is in the past'; end if;

  perform public._rate_hit('res:phone:' || regexp_replace(v_phone, '[^0-9+]', '', 'g'), 3600, 3);
  perform public._rate_hit('res:all', 3600, 40);

  insert into public.reservations (id, name, phone, party_size, res_date, res_time, note, status)
  values (v_id, v_name, v_phone, p_party_size, p_res_date, p_res_time, nullif(btrim(coalesce(p_note, '')), ''), 'new');
  return v_id;
end $function$;
CREATE OR REPLACE FUNCTION public.is_owner()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active and s.role = 'owner') $function$;
CREATE OR REPLACE FUNCTION public.is_staff()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active) $function$;
CREATE OR REPLACE FUNCTION public.menu_item_save(p_id text DEFAULT NULL::text, p_name_ar text DEFAULT NULL::text, p_name_en text DEFAULT NULL::text, p_price numeric DEFAULT NULL::numeric, p_cat text DEFAULT NULL::text, p_active boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_role text; v_id text; v_row public.menu_items;
begin
  select s.role into v_role from public.staff s where s.user_id = auth.uid();
  if v_role is distinct from 'owner' then
    raise exception 'not allowed: owner only' using errcode = '42501';
  end if;

  if p_id is null or btrim(p_id) = '' then
    if p_name_ar is null or btrim(p_name_ar) = '' then raise exception 'name_ar is required'; end if;
    if p_price is null or p_price < 0 then raise exception 'price must be >= 0'; end if;
    v_id := 'm' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
    insert into public.menu_items (id, name_ar, name_en, price, cat, active)
    values (v_id, btrim(p_name_ar), nullif(btrim(coalesce(p_name_en, '')), ''), round(p_price, 2),
            nullif(btrim(coalesce(p_cat, '')), ''), coalesce(p_active, true))
    returning * into v_row;
  else
    v_id := btrim(p_id);
    update public.menu_items m set
      name_ar = coalesce(nullif(btrim(coalesce(p_name_ar, '')), ''), m.name_ar),
      name_en = coalesce(nullif(btrim(coalesce(p_name_en, '')), ''), m.name_en),
      price   = coalesce(round(p_price, 2), m.price),
      cat     = coalesce(nullif(btrim(coalesce(p_cat, '')), ''), m.cat),
      active  = coalesce(p_active, m.active)
    where m.id = v_id
    returning * into v_row;
    if v_row.id is null then raise exception 'unknown menu item: %', v_id; end if;
  end if;

  return jsonb_build_object('id', v_row.id, 'name_ar', v_row.name_ar, 'name_en', v_row.name_en,
                            'price', v_row.price, 'cat', v_row.cat, 'active', v_row.active);
end $function$;
CREATE OR REPLACE FUNCTION public.menu_item_set_active(p_id text, p_active boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_role text; v_row public.menu_items;
begin
  select s.role into v_role from public.staff s where s.user_id = auth.uid();
  if v_role is distinct from 'owner' then
    raise exception 'not allowed: owner only' using errcode = '42501';
  end if;
  update public.menu_items m set active = coalesce(p_active, false)
  where m.id = btrim(p_id) returning * into v_row;
  if v_row.id is null then raise exception 'unknown menu item: %', p_id; end if;
  return jsonb_build_object('id', v_row.id, 'name_ar', v_row.name_ar, 'name_en', v_row.name_en,
                            'price', v_row.price, 'cat', v_row.cat, 'active', v_row.active);
end $function$;
CREATE OR REPLACE FUNCTION public.menu_items_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_role text; v_out jsonb;
begin
  select s.role into v_role from public.staff s where s.user_id = auth.uid();
  if v_role is null then
    raise exception 'not allowed: staff only' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name_ar', m.name_ar, 'name_en', m.name_en,
         'price', m.price, 'cat', m.cat, 'active', m.active) order by m.cat nulls last, m.name_ar), '[]'::jsonb)
  into v_out from public.menu_items m;
  return v_out;
end $function$;
CREATE OR REPLACE FUNCTION public.menu_public_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_out jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', m.id, 'name_ar', m.name_ar, 'name_en', m.name_en,
           'price', m.price, 'cat', m.cat, 'active', m.active)
         order by m.cat nulls last, m.name_ar), '[]'::jsonb)
  into v_out
  from public.menu_items m
  where m.active;
  return v_out;
end $function$;
CREATE OR REPLACE FUNCTION public.my_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select s.role from public.staff s where s.user_id = auth.uid() and s.active limit 1 $function$;
CREATE OR REPLACE FUNCTION public.place_order(p_table_no text, p_note text, p_subtotal numeric, p_service numeric, p_tax numeric, p_total numeric, p_items jsonb, p_customer_name text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id uuid := gen_random_uuid();
  v_elem jsonb;
  v_mid text;
  v_name text;
  v_price numeric;
  v_qty int;
  v_subtotal numeric := 0;
  v_service numeric;
  v_tax numeric;
  v_total numeric;
  v_svc numeric;
  v_txp numeric;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'p_items must be a non-empty JSON array';
  end if;

  perform public._rate_hit('order:table:' || coalesce(nullif(btrim(p_table_no), ''), 'none'), 600, 5);
  perform public._rate_hit('order:all', 600, 120);

  select service_pct, tax_pct into v_svc, v_txp from public.menu_settings where id = 1;
  if v_svc is null or v_txp is null then
    raise exception 'menu settings are missing';
  end if;

  insert into public.orders (id, table_no, note, subtotal, service, tax, total, status, customer_name)
  values (v_id, p_table_no, p_note, 0, 0, 0, 0, 'new', nullif(btrim(p_customer_name), ''));

  for v_elem in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_elem->>'qty')::int, 0);
    if v_qty < 1 or v_qty > 99 then
      raise exception 'invalid qty for %', coalesce(v_elem->>'id', v_elem->>'name', '(none)');
    end if;
    v_mid := null; v_name := null; v_price := null;
    if (v_elem ? 'id') and nullif(btrim(v_elem->>'id'), '') is not null then
      select m.id, m.name_ar, m.price into v_mid, v_name, v_price
      from public.menu_items m where m.active and m.id = btrim(v_elem->>'id');
    else
      select m.id, m.name_ar, m.price into v_mid, v_name, v_price
      from public.menu_items m
      where m.active
        and (m.name_ar = btrim(v_elem->>'name') or lower(m.name_en) = lower(btrim(v_elem->>'name')))
      limit 1;
    end if;
    if v_mid is null then
      raise exception 'unknown menu item: %', coalesce(nullif(btrim(v_elem->>'id'), ''), btrim(v_elem->>'name'), '(none)');
    end if;
    insert into public.order_items (order_id, name, qty, unit_price, line_total)
    values (v_id, v_name, v_qty, v_price, v_price * v_qty);
    v_subtotal := v_subtotal + v_price * v_qty;
  end loop;

  v_service := round(v_subtotal * v_svc / 100);
  v_tax := round((v_subtotal + v_service) * v_txp / 100);
  v_total := v_subtotal + v_service + v_tax;

  update public.orders set subtotal = v_subtotal, service = v_service, tax = v_tax, total = v_total where id = v_id;
  return v_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id uuid, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_role text; v_cur text; v_new text; v_allowed text[];
begin
  select s.role into v_role from public.staff s where s.user_id = auth.uid() and s.active;
  if v_role is null then raise exception 'not allowed: staff only' using errcode = '42501'; end if;

  v_new := lower(btrim(coalesce(p_status, '')));
  if v_new = 'canceled' then v_new := 'cancelled'; end if;
  if v_new = 'cooking' then v_new := 'preparing'; end if;
  if v_new not in ('new', 'preparing', 'ready', 'served', 'cancelled') then
    raise exception 'invalid status: %', p_status;
  end if;

  select o.status into v_cur from public.orders o where o.id = p_order_id;
  if v_cur is null then raise exception 'unknown order: %', p_order_id; end if;
  if v_cur = v_new then return jsonb_build_object('id', p_order_id, 'status', v_new); end if;

  v_allowed := case v_cur
    when 'new' then array['preparing', 'cancelled']
    when 'preparing' then array['ready', 'cancelled']
    when 'ready' then array['served', 'cancelled']
    else array[]::text[] end;
  if not (v_new = any(v_allowed)) then
    raise exception 'cannot move an order from % to %', v_cur, v_new;
  end if;
  if v_new = 'cancelled' and v_role <> 'owner' then
    raise exception 'not allowed: only the owner can cancel an order' using errcode = '42501';
  end if;

  update public.orders set status = v_new where id = p_order_id;
  return jsonb_build_object('id', p_order_id, 'status', v_new, 'from', v_cur);
end $function$;
CREATE OR REPLACE FUNCTION public.set_reservation_status(p_id uuid, p_action text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_role text; v_cur text; v_new text;
begin
  select s.role into v_role from public.staff s where s.user_id = auth.uid() and s.active;
  if v_role is null then raise exception 'not allowed: staff only' using errcode = '42501'; end if;

  select r.status into v_cur from public.reservations r where r.id = p_id;
  if v_cur is null then raise exception 'unknown reservation: %', p_id; end if;

  case lower(btrim(coalesce(p_action, '')))
    when 'confirm' then v_new := 'confirmed';
    when 'cancel' then
      if v_role <> 'owner' then
        raise exception 'not allowed: only the owner can cancel a reservation' using errcode = '42501';
      end if;
      v_new := 'cancelled';
    else raise exception 'invalid action: % (use confirm or cancel)', p_action;
  end case;

  if v_cur = v_new then return jsonb_build_object('id', p_id, 'status', v_new); end if;
  if v_cur = 'cancelled' then raise exception 'a cancelled reservation cannot be changed'; end if;

  update public.reservations set status = v_new where id = p_id;
  return jsonb_build_object('id', p_id, 'status', v_new, 'from', v_cur);
end $function$;
CREATE OR REPLACE FUNCTION public.staff_create(p_email text, p_password text, p_role text, p_display_name text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_uid uuid := gen_random_uuid(); v_email text; v_role text; v_name text;
begin
  if not public.is_owner() then raise exception 'not allowed: owner only' using errcode = '42501'; end if;
  v_email := lower(btrim(coalesce(p_email, '')));
  if v_email = '' or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'invalid email'; end if;
  if p_password is null or length(p_password) < 8 then raise exception 'password must be at least 8 characters'; end if;
  v_role := lower(btrim(coalesce(p_role, '')));
  if v_role not in ('owner', 'kitchen') then raise exception 'invalid role: % (owner or kitchen)', p_role; end if;
  v_name := nullif(btrim(coalesce(p_display_name, '')), '');
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    raise exception 'a login with that email already exists';
  end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous,
                          confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email,
          extensions.crypt(p_password, extensions.gen_salt('bf')), now(), now(), now(),
          jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
          jsonb_build_object('email_verified', true, 'display_name', v_name), false, false,
          '', '', '', '');

  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_uid::text, v_uid, jsonb_build_object('sub', v_uid::text, 'email', v_email), 'email', now(), now(), now());

  insert into public.staff (user_id, role, display_name, active) values (v_uid, v_role, v_name, true);
  return jsonb_build_object('user_id', v_uid, 'email', v_email, 'role', v_role, 'display_name', v_name, 'active', true);
end $function$;
CREATE OR REPLACE FUNCTION public.staff_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare v_out jsonb;
begin
  if not public.is_owner() then
    raise exception 'not allowed: owner only' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'user_id', s.user_id,
           'email', u.email,
           'display_name', s.display_name,
           'role', s.role,
           'active', s.active)
         order by s.active desc, s.role, u.email), '[]'::jsonb)
  into v_out
  from public.staff s
  join auth.users u on u.id = s.user_id;
  return v_out;
end $function$;
CREATE OR REPLACE FUNCTION public.staff_set_active(p_user_id uuid, p_active boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_cur boolean; v_role text; v_owners int;
begin
  if not public.is_owner() then raise exception 'not allowed: owner only' using errcode = '42501'; end if;
  select s.active, s.role into v_cur, v_role from public.staff s where s.user_id = p_user_id;
  if v_cur is null then raise exception 'unknown staff account'; end if;
  if coalesce(p_active, false) = false and v_role = 'owner' then
    select count(*) into v_owners from public.staff s where s.role = 'owner' and s.active;
    if v_owners <= 1 then raise exception 'cannot deactivate the last owner'; end if;
  end if;
  update public.staff set active = coalesce(p_active, false) where user_id = p_user_id;
  return jsonb_build_object('user_id', p_user_id, 'active', coalesce(p_active, false));
end $function$;
CREATE OR REPLACE FUNCTION public.staff_set_role(p_user_id uuid, p_role text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_role text; v_cur text; v_owners int;
begin
  if not public.is_owner() then raise exception 'not allowed: owner only' using errcode = '42501'; end if;
  v_role := lower(btrim(coalesce(p_role, '')));
  if v_role not in ('owner', 'kitchen') then raise exception 'invalid role: % (owner or kitchen)', p_role; end if;
  select s.role into v_cur from public.staff s where s.user_id = p_user_id;
  if v_cur is null then raise exception 'unknown staff account'; end if;
  if v_cur = v_role then return jsonb_build_object('user_id', p_user_id, 'role', v_role); end if;
  if v_cur = 'owner' then
    select count(*) into v_owners from public.staff s where s.role = 'owner' and s.active;
    if v_owners <= 1 then raise exception 'cannot demote the last owner'; end if;
  end if;
  update public.staff set role = v_role where user_id = p_user_id;
  return jsonb_build_object('user_id', p_user_id, 'role', v_role, 'from', v_cur);
end $function$;
CREATE OR REPLACE FUNCTION public.track_order(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'order', jsonb_build_object(
      'id', o.id,
      'table_no', o.table_no,
      'status', o.status,
      'note', o.note,
      'customer_name', o.customer_name,
      'subtotal', o.subtotal,
      'service', o.service,
      'tax', o.tax,
      'total', o.total,
      'created_at', o.created_at
    ),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id,
        'name', i.name,
        'qty', i.qty,
        'unit_price', i.unit_price,
        'line_total', i.line_total
      ) order by i.id)
      from public.order_items i
      where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.id = p_order_id
$function$;

-- grants
grant insert on public.heartbeat to anon;
grant select on public.order_items to authenticated;
grant select on public.orders to authenticated;
grant select on public.reservations to authenticated;
grant select on public.staff to authenticated;
grant execute on function public.create_reservation to anon;
grant execute on function public.create_reservation to authenticated;
grant execute on function public.is_owner to authenticated;
grant execute on function public.is_staff to authenticated;
grant execute on function public.menu_item_save to authenticated;
grant execute on function public.menu_item_set_active to authenticated;
grant execute on function public.menu_items_list to authenticated;
grant execute on function public.menu_public_list to anon;
grant execute on function public.menu_public_list to authenticated;
grant execute on function public.my_role to authenticated;
grant execute on function public.place_order to anon;
grant execute on function public.place_order to authenticated;
grant execute on function public.set_order_status to authenticated;
grant execute on function public.set_reservation_status to authenticated;
grant execute on function public.staff_create to authenticated;
grant execute on function public.staff_list to authenticated;
grant execute on function public.staff_set_active to authenticated;
grant execute on function public.staff_set_role to authenticated;
grant execute on function public.track_order to anon;
grant execute on function public.track_order to authenticated;


-- seed
insert into public.menu_settings (id, service_pct, tax_pct) values (1, 12.00, 14.00) on conflict (id) do nothing;
insert into public.menu_items (id, name_ar, name_en, price, cat, active) values
  ('m1', 'أومليت بالبيض و الجبنة', 'Mushroom With Cheese Omelette', 75.00, 'breakfast', true),
  ('m10', 'شوربة طماطم', 'Tomato Soup', 45.00, 'soups', true),
  ('m100', 'دريمى نايت', 'Dreamy Night', 35.00, 'hot', true),
  ('m101', 'فرابتشينو', 'Frappuccino', 50.00, 'frappe', true),
  ('m102', 'فرابيه سنيكرز', 'Snickers Frappe', 50.00, 'frappe', true),
  ('m103', 'فرابيه أوريو', 'Oreo Frappe', 50.00, 'frappe', true),
  ('m104', 'فرابيه موكا', 'Mocha Frappe', 50.00, 'frappe', true),
  ('m105', 'قهوة مثلجة', 'Iced Coffee', 45.00, 'iced', true),
  ('m106', 'لاتيه مثلج', 'Iced Latte', 45.00, 'iced', true),
  ('m107', 'موكا مثلجة', 'Iced Mocha', 45.00, 'iced', true),
  ('m108', 'شوكولاتة مثلجة', 'Iced Chocolate', 45.00, 'iced', true),
  ('m109', 'نسكافيه مثلج', 'Iced Nescafe', 45.00, 'iced', true),
  ('m11', 'شوربة جمبرى', 'Shrimp Soup', 65.00, 'soups', true),
  ('m110', 'ميلك شيك فانيليا', 'Vanilla Milkshake', 49.00, 'shakes', true),
  ('m111', 'ميلك شيك شوكولاتة', 'Chocolate Milkshake', 49.00, 'shakes', true),
  ('m112', 'ميلك شيك أوريو', 'Oreo Milkshake', 49.00, 'shakes', true),
  ('m113', 'ميلك شيك مانجو', 'Mango Milkshake', 49.00, 'shakes', true),
  ('m114', 'ميلك شيك فراولة', 'Strawberry Milkshake', 49.00, 'shakes', true),
  ('m115', 'ميلك شيك كيوي', 'Kiwi Milkshake', 49.00, 'shakes', true),
  ('m116', 'ميلك شيك شوكولاتة بالنعناع', 'Chocolate Mint Milkshake', 49.00, 'shakes', true),
  ('m117', 'ميلك شيك هوستيس', 'Hostess Milkshake', 55.00, 'shakes', true),
  ('m118', 'ميلك شيك توينكيز', 'Twinkies Milkshake', 55.00, 'shakes', true),
  ('m119', 'ميلك شيك موز', 'Banana Milkshake', 49.00, 'shakes', true),
  ('m12', 'شوربة بصل', 'Onion Soup', 45.00, 'soups', true),
  ('m120', 'ميلك شيك نوتيلا بالقهوة', 'Nutella Coffee Milkshake', 55.00, 'shakes', true),
  ('m121', 'يوجو مانجو', 'Mango Yogo', 45.00, 'yogo', true),
  ('m122', 'يوجو فراولة', 'Strawberry Yogo', 45.00, 'yogo', true),
  ('m123', 'يوجو فروتى', 'Fruity Yogo', 45.00, 'yogo', true),
  ('m124', 'يوجو موز', 'Banana Yogo', 45.00, 'yogo', true),
  ('m125', 'يوجو بلو بيرى', 'Blueberry Yogo', 45.00, 'yogo', true),
  ('m126', 'يوجو توت أحمر', 'Red Berry Yogo', 45.00, 'yogo', true),
  ('m127', 'يوجو خوخ', 'Peach Yogo', 45.00, 'yogo', true),
  ('m128', 'كوكتيل اليكتريك ليمون', 'Electric Lemon Cocktail', 50.00, 'cocktails', true),
  ('m129', 'كوكتيل فيرجين موهيتو', 'Virgin Mojito Cocktail', 50.00, 'cocktails', true),
  ('m13', 'سلطة سيزر', 'Caesar Salad', 70.00, 'salads', true),
  ('m130', 'كوكتيل بناكولادا', 'Pinacolada Cocktail', 50.00, 'cocktails', true),
  ('m131', 'كوكتيل كيوي و نعناع', 'Kiwi Mint Cocktail', 50.00, 'cocktails', true),
  ('m132', 'كوكتيل كريمى ليمون', 'Creamy Lemon Cocktail', 50.00, 'cocktails', true),
  ('m133', 'كوكتيل جوافة نعناع', 'Guava Mint Cocktail', 50.00, 'cocktails', true),
  ('m134', 'كوكتيل موز و عسل', 'Banana Honey Cocktail', 50.00, 'cocktails', true),
  ('m135', 'كوكتيل كلاسيك', 'Classic Cocktail', 50.00, 'cocktails', true),
  ('m136', 'كوكتيل ذا سميث', 'The Smith Cocktail', 50.00, 'cocktails', true),
  ('m137', 'سموثي ليمون', 'Lemon Smoothie', 45.00, 'smoothies', true),
  ('m138', 'سموذي ليمون بالنعناع', 'Lemon With Mint Smoothie', 45.00, 'smoothies', true),
  ('m139', 'سموثي مانجو', 'Mango Smoothie', 45.00, 'smoothies', true),
  ('m14', 'سلطة سيزر دجاج', 'Chicken Caesar Salad', 90.00, 'salads', true),
  ('m140', 'سموثي فراولة', 'Strawberry Smoothie', 45.00, 'smoothies', true),
  ('m141', 'سموثي كيوي', 'Kiwi Smoothie', 45.00, 'smoothies', true),
  ('m142', 'سموثي بطيخ', 'Watermelon Smoothie', 45.00, 'smoothies', true),
  ('m143', 'سموثي بلوبيرى', 'Blueberry Smoothie', 45.00, 'smoothies', true),
  ('m144', 'سموثي فواكه أستوائية', 'Passion Fruit Smoothie', 45.00, 'smoothies', true),
  ('m145', 'سموثي أناناس', 'Pineapple Smoothie', 45.00, 'smoothies', true),
  ('m146', 'سموثي خوخ', 'Peach Smoothie', 45.00, 'smoothies', true),
  ('m147', 'سموثي توت أحمر', 'Red Berries Smoothie', 45.00, 'smoothies', true),
  ('m148', 'سموثي برتقال', 'Orange Smoothie', 45.00, 'smoothies', true),
  ('m149', 'عصير ليمون', 'Lemon Juice', 45.00, 'juices', true),
  ('m15', 'سلطة سيزر جمبرى', 'Shrimp Caesar Salad', 99.00, 'salads', true),
  ('m150', 'عصير ليمون بالنعناع', 'Lemon With Mint Juice', 45.00, 'juices', true),
  ('m151', 'عصير فراولة', 'Strawberry Juice', 45.00, 'juices', true),
  ('m152', 'عصير كيوى', 'Kiwi Juice', 45.00, 'juices', true),
  ('m153', 'عصير بطيخ', 'Watermelon Juice', 45.00, 'juices', true),
  ('m154', 'عصير برتقال', 'Orange Juice', 45.00, 'juices', true),
  ('m155', 'عصير جوافة', 'Guava Juice', 45.00, 'juices', true),
  ('m156', 'كوكاكولا علب', 'Coca Cola Can', 29.00, 'soda', true),
  ('m157', 'سبرايت علب', 'Sprite Can', 29.00, 'soda', true),
  ('m158', 'فانتا برتقال علب', 'Fanta Orange Can', 31.00, 'soda', true),
  ('m159', 'بيريل', 'Birell', 30.00, 'soda', true),
  ('m16', 'سلطة يونانية', 'Greek Salad', 75.00, 'salads', true),
  ('m160', 'شويبس جولد أناناس علب', 'Pineapple Schweppes Gold Can', 30.00, 'soda', true),
  ('m161', 'ريد بول', 'Red Bull', 60.00, 'soda', true),
  ('m162', 'مياه معدنية', 'Mineral Water', 16.00, 'soda', true),
  ('m163', 'إضافة نكهة كراميل', 'Extra Caramel Flavor', 10.00, 'extras', true),
  ('m164', 'إضافة نكهة شوكولاتة', 'Extra Chocolate Flavor', 10.00, 'extras', true),
  ('m165', 'إضافة نكهة فانيليا', 'Extra Vanilla Flavor', 10.00, 'extras', true),
  ('m166', 'إضافة نكهة بندق', 'Extra Hazelnut Flavor', 10.00, 'extras', true),
  ('m17', 'سلطة خضروات مشكلة', 'Mix Vegetables Salad', 60.00, 'salads', true),
  ('m18', 'سلطة تونا', 'Tuna Salad', 90.00, 'salads', true),
  ('m19', 'سلطة سميث', 'Smith Salad', 85.00, 'salads', true),
  ('m2', 'أومليت مكسيكي', 'Mexican Omelette', 70.00, 'breakfast', true),
  ('m20', 'أجنحة دجاج', 'Chicken Wings', 75.00, 'starters', true),
  ('m21', 'كاساديا دجاج', 'Chicken Quesadilla', 75.00, 'starters', true),
  ('m22', 'ثري فور أول', 'Three For All', 85.00, 'starters', true),
  ('m23', 'جبنة موتزاريلا مقلية', 'Fried Mozzarella Cheese', 75.00, 'starters', true),
  ('m24', 'دجاج تندر', 'Chicken Tenders', 75.00, 'starters', true),
  ('m25', 'بطاطس حارة', 'Chili Fries', 70.00, 'starters', true),
  ('m26', 'اجنحة بافلو بدون عظم', 'Boneless Buffalo Wings', 75.00, 'starters', true),
  ('m27', 'سمك مع صوص كابوريا كريمي', 'Fish Creamy Crab Sauce', 200.00, 'special', true),
  ('m28', 'دجاج مع صوص مشكل جبن', 'Chicken Mix Cheese Sauce', 200.00, 'special', true),
  ('m29', 'دجاج مع صوص تيستي', 'Chicken Tasty Sauce', 200.00, 'special', true),
  ('m3', 'أومليت مع بطاطس و سجق', 'Sausage With Potatoes Omelette', 85.00, 'breakfast', true),
  ('m30', 'دجاج سويت تشيلي', 'Sweet Chili Chicken', 200.00, 'special', true),
  ('m31', 'دجاج هيكوري مدخن', 'Hickory Smoked Chicken', 200.00, 'special', true),
  ('m32', 'دجاج كريمي بالسبانخ', 'Creamy Spinach Chicken', 200.00, 'special', true),
  ('m33', 'نودلز صينية بالخضار', 'Veg Chinese Noodles', 110.00, 'special', true),
  ('m34', 'نودلز صينية بالدجاج', 'Chicken Chinese Noodles', 120.00, 'special', true),
  ('m35', 'دجاج بصوص السلمون', 'Chicken Salmon Sauce', 240.00, 'special', true),
  ('m36', 'فيليه بيكون', 'Bacon Fillet', 240.00, 'special', true),
  ('m37', 'بيف ستروجانوف', 'Beef Stroganoff', 220.00, 'special', true),
  ('m38', 'فيليه إسكالوب', 'Escalope Fillet', 220.00, 'special', true),
  ('m39', 'دجاج مشروم', 'Chicken Mushroom', 200.00, 'special', true),
  ('m4', 'أومليت مع سبانخ و بيكون لحم بقري', 'Spinach And Beef Bacon Omelette', 75.00, 'breakfast', true),
  ('m40', 'دجاج لندن', 'London Chicken', 200.00, 'special', true),
  ('m41', 'دجاج كارى', 'Chicken Curry', 200.00, 'special', true),
  ('m42', 'دجاج بارميزان', 'Chicken Parmesan', 200.00, 'special', true),
  ('m43', 'دجاج كوردون بلو', 'Cordon Bleu Chicken', 200.00, 'special', true),
  ('m44', 'طبق مأكولات بحرية', 'Seafood Platter', 220.00, 'special', true),
  ('m45', 'دجاج مشوي مع صوص مشكل جبن', 'Grilled Chicken With Mixed Cheese Sauce', 200.00, 'grilled', true),
  ('m46', 'مشكل مشويات', 'Mix Grill', 240.00, 'grilled', true),
  ('m47', 'صدور دجاج', 'Chicken Breast', 200.00, 'grilled', true),
  ('m48', 'فاهيتا دجاج', 'Chicken Fajita', 200.00, 'grilled', true),
  ('m49', 'فاهيتا لحم', 'Beef Fajita', 230.00, 'grilled', true),
  ('m5', 'بطاطس مع ثوم و صوص بيستو ريحان', 'Garlic With Basil Pesto Potatoes', 70.00, 'breakfast', true),
  ('m50', 'فاهيتا ميكس دجاج و لحم', 'Mix Beef And Chicken Fajita', 230.00, 'grilled', true),
  ('m51', 'كبدة دجاج بالصوص', 'Chicken Liver Sauce', 200.00, 'grilled', true),
  ('m52', 'ساندوتش جمبري مقلي', 'Fried Shrimp Sandwich', 120.00, 'sandwiches', true),
  ('m53', 'ساندوتش فاهيتا دجاج', 'Chicken Fajita Sandwich', 120.00, 'sandwiches', true),
  ('m54', 'ساندوتش برجر بيج تيستي', 'Big Tasty Burger Sandwich', 120.00, 'sandwiches', true),
  ('m55', 'ساندوتش دجاج مقلى مع لحم رومي', 'Fried Chicken With Turkey Sandwich', 120.00, 'sandwiches', true),
  ('m56', 'ساندوتش دجاج مشوى بالجبن', 'Cheesy Grilled Chicken Sandwich', 120.00, 'sandwiches', true),
  ('m57', 'ساندوتش دجاج مقلى بالجبن', 'Cheesy Fried Chicken Sandwich', 120.00, 'sandwiches', true),
  ('m58', 'ساندوتش ستيك بالجبن', 'Cheesy Steak Sandwich', 130.00, 'sandwiches', true),
  ('m59', 'ساندوتش كلوب', 'Club Sandwich', 110.00, 'sandwiches', true),
  ('m6', 'Smith Morning Plate', 'Smith Morning Plate', 120.00, 'breakfast', true),
  ('m60', 'برجر بالجبنة', 'Cheese Burger', 110.00, 'sandwiches', true),
  ('m61', 'برجر بالجبنة و المشروم', 'Mushroom Cheese Burger', 120.00, 'sandwiches', true),
  ('m62', 'برجر لحم بقري مقدد بالجبنة', 'Beef Bacon Cheese Burger', 120.00, 'sandwiches', true),
  ('m63', 'ساندوتش دجاج كوردون بلو', 'Cordon Bleu Chicken Sandwich', 120.00, 'sandwiches', true),
  ('m64', 'ساندوتش دجاج بارميزان', 'Chicken Parmesan Sandwich', 120.00, 'sandwiches', true),
  ('m65', 'مكرونة مع سلمون مدخن', 'Smoked Salmon Pasta', 140.00, 'pasta', true),
  ('m66', 'مكرونة بيني أرابياتا', 'Penne Arrabbiata Pasta', 85.00, 'pasta', true),
  ('m67', 'مكرونة إيطالي مع كرات لحم', 'Italian Meatballs Pasta', 130.00, 'pasta', true),
  ('m68', 'مكرونة فيوسيلي بالريحان', 'Fussily Pesto Pasta', 85.00, 'pasta', true),
  ('m69', 'نجرسكو', 'Negresco', 120.00, 'pasta', true),
  ('m7', 'شوربة دجاج بالخضروات', 'Chicken Vegetable Soup', 55.00, 'soups', true),
  ('m70', 'مكرونة بيني بالمشروم و الثوم', 'Penne Garlic Mushroom Pasta', 90.00, 'pasta', true),
  ('m71', 'إسباجيتى بولونيز', 'Spaghetti Bolognese', 90.00, 'pasta', true),
  ('m72', 'ريزوتو مأكولات بحرية', 'Seafood Risotto', 140.00, 'pasta', true),
  ('m73', 'ريزوتو دجاج و مشروم', 'Chicken Mushroom Risotto', 130.00, 'pasta', true),
  ('m74', 'توست فرنسي مع شوكولاتة نوتيلا', 'Nutella Chocolate French Toast', 70.00, 'desserts', true),
  ('m75', 'بروانيز', 'Brownies', 60.00, 'desserts', true),
  ('m76', 'بنانا سبليت', 'Banana Split', 70.00, 'desserts', true),
  ('m77', 'ذا سميث آيس كريم', 'The Smith Signature Ice Cream', 70.00, 'desserts', true),
  ('m78', 'كريب شوكولاتة نوتيلا و موز', 'Nutella Chocolate With Banana Crepe', 70.00, 'desserts', true),
  ('m79', 'سلطة فواكه', 'Fruit Salad', 70.00, 'desserts', true),
  ('m8', 'شوربة دجاج', 'Chicken Soup', 60.00, 'soups', true),
  ('m80', 'مادنس', 'Madness', 75.00, 'desserts', true),
  ('m81', 'شاى', 'Tea', 29.00, 'hot', true),
  ('m82', 'شاى أخضر', 'Green Tea', 35.00, 'hot', true),
  ('m83', 'شاى لاتيه', 'Tea Latte', 35.00, 'hot', true),
  ('m84', 'قهوة تركية', 'Turkish Coffee', 25.00, 'hot', true),
  ('m85', 'قهوة تركية دوبل', 'Double Turkish Coffee', 35.00, 'hot', true),
  ('m86', 'قهوة فرنسي', 'French Coffee', 35.00, 'hot', true),
  ('m87', 'إسبريسو سينجل', 'Single Espresso', 25.00, 'hot', true),
  ('m88', 'إسبريسو دوبل', 'Double Espresso', 35.00, 'hot', true),
  ('m89', 'إسبريسو ماكياتو دوبل', 'Double Espresso Macchiato', 40.00, 'hot', true),
  ('m9', 'شوربة مشروم', 'Mushroom Soup', 50.00, 'soups', true),
  ('m90', 'كابتشينو عادى', 'Cappuccino Regualar', 40.00, 'hot', true),
  ('m91', 'لاتيه', 'Latte', 40.00, 'hot', true),
  ('m92', 'موكا', 'Mocha', 45.00, 'hot', true),
  ('m93', 'قهوة سوداء أمريكية', 'Black American Coffee', 35.00, 'hot', true),
  ('m94', 'قهوة أمريكية باللبن', 'American Coffee with Milk', 40.00, 'hot', true),
  ('m95', 'ميكس أعشاب', 'Herbal Mix', 30.00, 'hot', true),
  ('m96', 'شوكولاتة ساخنة', 'Hot Chocolate', 35.00, 'hot', true),
  ('m97', 'شوكولاتة نوتيلا ساخنة', 'Hot Nutella Chocolate', 40.00, 'hot', true),
  ('m98', 'عصير تفاح ساخن', 'Apple Cider', 30.00, 'hot', true),
  ('m99', 'نعناع ساخن', 'Hot Mint', 25.00, 'hot', true) on conflict (id) do nothing;

commit;
