-- Smith backend schema, generated from the live project (ehrbboimgerdtritguam).
-- Rebuild order: 0001 (this file), 0002 kitchen_orders, 0003 menu seed.
begin;

-- tables
create table if not exists public.heartbeat (
  created_at timestamp with time zone default now() not null
);

create table if not exists public.menu_items (
  id text not null,
  name_ar text not null,
  name_en text,
  price numeric(10,2) not null,
  cat text,
  active boolean default true not null,
  description text
);

create table if not exists public.menu_option_groups (
  id text not null,
  item_id text,
  name_ar text not null,
  name_en text,
  required boolean default false not null,
  min_select integer default 0 not null,
  max_select integer,
  sort integer default 0 not null
);

create table if not exists public.menu_options (
  id text not null,
  group_id text not null,
  name_ar text not null,
  name_en text,
  price_delta numeric(10,2) default 0 not null,
  active boolean default true not null,
  sort integer default 0 not null
);

create table if not exists public.menu_sections (
  id text not null,
  name_ar text not null,
  name_en text,
  sort integer default 0 not null
);

create table if not exists public.menu_settings (
  id integer default 1 not null,
  service_pct numeric(5,2) default 12 not null,
  tax_pct numeric(5,2) default 14 not null
);

create table if not exists public.orders (
  id uuid default gen_random_uuid() not null,
  created_at timestamp with time zone default now() not null,
  table_no text,
  status text default 'new'::text not null,
  subtotal numeric(10,2) default 0 not null,
  service numeric(10,2) default 0 not null,
  tax numeric(10,2) default 0 not null,
  total numeric(10,2) default 0 not null,
  note text,
  customer_name text
);

create table if not exists public.order_items (
  id uuid default gen_random_uuid() not null,
  order_id uuid not null,
  name text not null,
  qty integer not null,
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) not null
);

create table if not exists public.order_item_options (
  id uuid default gen_random_uuid() not null,
  order_item_id uuid not null,
  group_id text not null,
  group_name text not null,
  option_id text not null,
  option_name text not null,
  price_delta numeric(10,2) default 0 not null
);

create table if not exists public.rate_limit (
  bucket text not null,
  window_start timestamp with time zone not null,
  hits integer default 0 not null
);

create table if not exists public.reservations (
  id uuid default gen_random_uuid() not null,
  created_at timestamp with time zone default now(),
  name text not null,
  phone text not null,
  party_size integer not null,
  res_date date not null,
  res_time time without time zone not null,
  note text,
  status text default 'new'::text not null
);

create table if not exists public.staff (
  user_id uuid not null,
  role text not null,
  display_name text,
  created_at timestamp with time zone default now() not null,
  active boolean default true not null
);

-- constraints: primary and unique keys first, then checks, then foreign keys
alter table public.menu_items add constraint menu_items_pkey PRIMARY KEY (id);
alter table public.menu_option_groups add constraint menu_option_groups_pkey PRIMARY KEY (id);
alter table public.menu_options add constraint menu_options_pkey PRIMARY KEY (id);
alter table public.menu_sections add constraint menu_sections_pkey PRIMARY KEY (id);
alter table public.menu_settings add constraint menu_settings_pkey PRIMARY KEY (id);
alter table public.order_item_options add constraint order_item_options_pkey PRIMARY KEY (id);
alter table public.order_items add constraint order_items_pkey PRIMARY KEY (id);
alter table public.orders add constraint orders_pkey PRIMARY KEY (id);
alter table public.rate_limit add constraint rate_limit_pkey PRIMARY KEY (bucket, window_start);
alter table public.reservations add constraint reservations_pkey PRIMARY KEY (id);
alter table public.staff add constraint staff_pkey PRIMARY KEY (user_id);
alter table public.menu_items add constraint menu_items_price_check CHECK ((price >= (0)::numeric));
alter table public.menu_option_groups add constraint menu_option_groups_max_select_check CHECK (((max_select IS NULL) OR (max_select >= 1)));
alter table public.menu_option_groups add constraint menu_option_groups_min_select_check CHECK ((min_select >= 0));
alter table public.menu_options add constraint menu_options_price_delta_check CHECK ((price_delta >= (0)::numeric));
alter table public.menu_settings add constraint menu_settings_id_check CHECK ((id = 1));
alter table public.order_items add constraint order_items_qty_check CHECK ((qty > 0));
alter table public.orders add constraint orders_status_check CHECK ((status = ANY (ARRAY['new'::text, 'preparing'::text, 'ready'::text, 'served'::text, 'cancelled'::text])));
alter table public.reservations add constraint reservations_status_check CHECK ((status = ANY (ARRAY['new'::text, 'confirmed'::text, 'cancelled'::text])));
alter table public.staff add constraint staff_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'kitchen'::text])));
alter table public.menu_option_groups add constraint menu_option_groups_item_id_fkey FOREIGN KEY (item_id) REFERENCES menu_items(id) ON DELETE CASCADE;
alter table public.menu_options add constraint menu_options_group_id_fkey FOREIGN KEY (group_id) REFERENCES menu_option_groups(id) ON DELETE CASCADE;
alter table public.order_item_options add constraint order_item_options_order_item_id_fkey FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE;
alter table public.order_items add constraint order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public.staff add constraint staff_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- indexes
CREATE INDEX order_items_order_id_idx ON public.order_items USING btree (order_id);
CREATE INDEX orders_created_at_idx ON public.orders USING btree (created_at DESC);
CREATE INDEX orders_status_created_at_idx ON public.orders USING btree (status, created_at DESC);
CREATE INDEX reservations_created_at_idx ON public.reservations USING btree (created_at DESC);

-- row level security
alter table public.heartbeat enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_option_groups enable row level security;
alter table public.menu_options enable row level security;
alter table public.menu_sections enable row level security;
alter table public.menu_settings enable row level security;
alter table public.order_item_options enable row level security;
alter table public.order_items enable row level security;
alter table public.orders enable row level security;
alter table public.rate_limit enable row level security;
alter table public.reservations enable row level security;
alter table public.staff enable row level security;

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
  perform public._rate_hit('res:all', 3600, 200);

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

CREATE OR REPLACE FUNCTION public.menu_group_delete(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_n int;
begin
  if not public.is_owner() then raise exception 'not allowed: owner only' using errcode = '42501'; end if;
  delete from public.menu_option_groups where id = btrim(p_id);
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'unknown option group: %', p_id; end if;
  return jsonb_build_object('group_id', btrim(p_id), 'deleted', true);
end $function$;

CREATE OR REPLACE FUNCTION public.menu_group_detach(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_row public.menu_option_groups;
begin
  if not public.is_owner() then raise exception 'not allowed: owner only' using errcode = '42501'; end if;
  update public.menu_option_groups g set item_id = null where g.id = btrim(p_id) returning * into v_row;
  if v_row.id is null then raise exception 'unknown option group: %', p_id; end if;
  return jsonb_build_object('group_id', v_row.id, 'item_id', v_row.item_id, 'name_ar', v_row.name_ar,
    'required', v_row.required, 'min', v_row.min_select, 'max', v_row.max_select, 'detached', true,
    'options_kept', (select count(*) from public.menu_options o where o.group_id = v_row.id));
end $function$;

CREATE OR REPLACE FUNCTION public.menu_group_save(p_id text DEFAULT NULL::text, p_item_id text DEFAULT NULL::text, p_name_ar text DEFAULT NULL::text, p_name_en text DEFAULT NULL::text, p_required boolean DEFAULT NULL::boolean, p_min integer DEFAULT NULL::integer, p_max integer DEFAULT NULL::integer, p_sort integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_row public.menu_option_groups; v_id text;
begin
  if not public.is_owner() then raise exception 'not allowed: owner only' using errcode = '42501'; end if;
  if p_item_id is not null and not exists (select 1 from public.menu_items m where m.id = p_item_id) then
    raise exception 'unknown menu item: %', p_item_id;
  end if;
  if p_id is null or btrim(p_id) = '' then
    if p_name_ar is null or btrim(p_name_ar) = '' then raise exception 'group name_ar is required'; end if;
    v_id := 'g' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
    insert into public.menu_option_groups (id, item_id, name_ar, name_en, required, min_select, max_select, sort)
    values (v_id, p_item_id, btrim(p_name_ar), nullif(btrim(coalesce(p_name_en, '')), ''),
            coalesce(p_required, false), coalesce(p_min, 0), p_max, coalesce(p_sort, 0))
    returning * into v_row;
  else
    update public.menu_option_groups g set
      item_id = case when p_item_id is null then g.item_id else p_item_id end,
      name_ar = coalesce(nullif(btrim(coalesce(p_name_ar, '')), ''), g.name_ar),
      name_en = coalesce(nullif(btrim(coalesce(p_name_en, '')), ''), g.name_en),
      required = coalesce(p_required, g.required),
      min_select = coalesce(p_min, g.min_select),
      max_select = case when p_max is null then g.max_select else p_max end,
      sort = coalesce(p_sort, g.sort)
    where g.id = btrim(p_id)
    returning * into v_row;
    if v_row.id is null then raise exception 'unknown option group: %', p_id; end if;
  end if;
  if v_row.max_select is not null and v_row.max_select < v_row.min_select then
    raise exception 'max cannot be less than min';
  end if;
  return jsonb_build_object('group_id', v_row.id, 'item_id', v_row.item_id, 'name_ar', v_row.name_ar,
    'name_en', v_row.name_en, 'required', v_row.required, 'min', v_row.min_select, 'max', v_row.max_select, 'sort', v_row.sort);
end $function$;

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

CREATE OR REPLACE FUNCTION public.menu_option_save(p_id text DEFAULT NULL::text, p_group_id text DEFAULT NULL::text, p_name_ar text DEFAULT NULL::text, p_name_en text DEFAULT NULL::text, p_price_delta numeric DEFAULT NULL::numeric, p_active boolean DEFAULT NULL::boolean, p_sort integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_row public.menu_options; v_id text;
begin
  if not public.is_owner() then raise exception 'not allowed: owner only' using errcode = '42501'; end if;
  if p_id is null or btrim(p_id) = '' then
    if p_group_id is null or not exists (select 1 from public.menu_option_groups g where g.id = p_group_id) then
      raise exception 'unknown option group: %', coalesce(p_group_id, '(none)');
    end if;
    if p_name_ar is null or btrim(p_name_ar) = '' then raise exception 'option name_ar is required'; end if;
    if p_price_delta is null or p_price_delta < 0 then raise exception 'price must be >= 0'; end if;
    v_id := 'o' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
    insert into public.menu_options (id, group_id, name_ar, name_en, price_delta, active, sort)
    values (v_id, p_group_id, btrim(p_name_ar), nullif(btrim(coalesce(p_name_en, '')), ''),
            round(p_price_delta, 2), coalesce(p_active, true), coalesce(p_sort, 0))
    returning * into v_row;
  else
    if p_group_id is not null and not exists (select 1 from public.menu_option_groups g where g.id = btrim(p_group_id)) then
      raise exception 'unknown option group: %', p_group_id;
    end if;
    update public.menu_options o set
      group_id = coalesce(nullif(btrim(coalesce(p_group_id, '')), ''), o.group_id),
      name_ar = coalesce(nullif(btrim(coalesce(p_name_ar, '')), ''), o.name_ar),
      name_en = coalesce(nullif(btrim(coalesce(p_name_en, '')), ''), o.name_en),
      price_delta = coalesce(round(p_price_delta, 2), o.price_delta),
      active = coalesce(p_active, o.active),
      sort = coalesce(p_sort, o.sort)
    where o.id = btrim(p_id)
    returning * into v_row;
    if v_row.id is null then raise exception 'unknown option: %', p_id; end if;
  end if;
  return jsonb_build_object('option_id', v_row.id, 'group_id', v_row.group_id, 'name_ar', v_row.name_ar,
    'name_en', v_row.name_en, 'price_delta', v_row.price_delta, 'active', v_row.active, 'sort', v_row.sort);
end $function$;

CREATE OR REPLACE FUNCTION public.menu_option_set_active(p_id text, p_active boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_row public.menu_options;
begin
  if not public.is_owner() then raise exception 'not allowed: owner only' using errcode = '42501'; end if;
  update public.menu_options o set active = coalesce(p_active, false)
  where o.id = btrim(p_id) returning * into v_row;
  if v_row.id is null then raise exception 'unknown option: %', p_id; end if;
  return jsonb_build_object('option_id', v_row.id, 'group_id', v_row.group_id, 'active', v_row.active);
end $function$;

CREATE OR REPLACE FUNCTION public.menu_public_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_out jsonb;
begin
  select coalesce(jsonb_agg(item order by cat nulls last, name_ar), '[]'::jsonb) into v_out
  from (
    select m.cat, m.name_ar,
      jsonb_build_object(
        'id', m.id, 'name_ar', m.name_ar, 'name_en', m.name_en,
        'price', m.price, 'cat', m.cat, 'active', m.active, 'description', m.description,
        'options', coalesce((
          select jsonb_agg(jsonb_build_object(
                   'group_id', g.id, 'name_ar', g.name_ar, 'name_en', g.name_en,
                   'required', g.required, 'min', g.min_select, 'max', g.max_select,
                   'options', coalesce((
                      select jsonb_agg(jsonb_build_object(
                               'id', o.id, 'name_ar', o.name_ar, 'name_en', o.name_en,
                               'price_delta', o.price_delta)
                             order by o.sort, o.name_ar)
                      from public.menu_options o
                      where o.group_id = g.id and o.active), '[]'::jsonb))
                 order by g.sort, g.name_ar)
          from public.menu_option_groups g
          where g.item_id = m.id), '[]'::jsonb)
      ) as item
    from public.menu_items m
    where m.active
  ) s;
  return v_out;
end $function$;

CREATE OR REPLACE FUNCTION public.menu_sections_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_out jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name_ar', s.name_ar, 'name_en', s.name_en, 'sort', s.sort) order by s.sort, s.name_ar), '[]'::jsonb)
  into v_out from public.menu_sections s;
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
  v_item_id uuid;
  v_opts jsonb;
  v_opt_ids text[];
  v_g record;
  v_picked int;
  v_need int;
  v_delta numeric;
  v_unit numeric;
  v_stray text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'p_items must be a non-empty JSON array';
  end if;

  perform public._rate_hit('order:table:' || coalesce(nullif(btrim(p_table_no), ''), 'none'), 600, 10);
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

    -- selections: ["opt-id", ...] or [{"id":"opt-id"}, ...]
    v_opt_ids := null;
    v_opts := coalesce(v_elem->'options', '[]'::jsonb);
    if jsonb_typeof(v_opts) = 'array' and jsonb_array_length(v_opts) > 0 then
      select array_agg(coalesce(x->>'id', x #>> '{}')) into v_opt_ids
      from jsonb_array_elements(v_opts) x
      where coalesce(x->>'id', x #>> '{}') is not null;
    end if;

    -- every requested option must belong to this item and be on the menu
    if v_opt_ids is not null then
      select string_agg(oid, ', ') into v_stray
      from unnest(v_opt_ids) oid
      where not exists (
        select 1 from public.menu_options o
        join public.menu_option_groups g on g.id = o.group_id
        where o.id = oid and o.active and g.item_id = v_mid);
      if v_stray is not null then
        raise exception 'unknown option for %: %', v_name, v_stray;
      end if;
    end if;

    -- required groups must be answered, caps must hold
    for v_g in select * from public.menu_option_groups g where g.item_id = v_mid loop
      select count(*) into v_picked
      from public.menu_options o
      where o.group_id = v_g.id and o.active and v_opt_ids is not null and o.id = any(v_opt_ids);
      v_need := coalesce(nullif(v_g.min_select, 0), case when v_g.required then 1 else 0 end);
      if v_picked < v_need then
        raise exception '%: choose % from %', v_name, v_need, v_g.name_ar;
      end if;
      if v_g.max_select is not null and v_picked > v_g.max_select then
        raise exception '%: at most % from %', v_name, v_g.max_select, v_g.name_ar;
      end if;
    end loop;

    v_delta := coalesce((
      select sum(o.price_delta) from public.menu_options o
      join public.menu_option_groups g on g.id = o.group_id
      where g.item_id = v_mid and v_opt_ids is not null and o.id = any(v_opt_ids)), 0);
    v_unit := v_price + v_delta;

    insert into public.order_items (order_id, name, qty, unit_price, line_total)
    values (v_id, v_name, v_qty, v_unit, v_unit * v_qty)
    returning id into v_item_id;

    if v_opt_ids is not null then
      insert into public.order_item_options (order_item_id, group_id, group_name, option_id, option_name, price_delta)
      select v_item_id, g.id, g.name_ar, o.id, o.name_ar, o.price_delta
      from public.menu_options o
      join public.menu_option_groups g on g.id = o.group_id
      where g.item_id = v_mid and o.id = any(v_opt_ids);
    end if;

    v_subtotal := v_subtotal + v_unit * v_qty;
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
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_out jsonb;
begin
  select jsonb_build_object(
    'order', jsonb_build_object(
      'id', o.id, 'table_no', o.table_no, 'status', o.status, 'note', o.note,
      'customer_name', o.customer_name, 'subtotal', o.subtotal, 'service', o.service,
      'tax', o.tax, 'total', o.total, 'created_at', o.created_at),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'name', i.name, 'qty', i.qty, 'unit_price', i.unit_price,
        'line_total', i.line_total,
        'options', coalesce((
          select jsonb_agg(jsonb_build_object(
            'group_id', x.group_id, 'group_name', x.group_name,
            'option_id', x.option_id, 'option_name', x.option_name,
            'price_delta', x.price_delta) order by x.group_name, x.option_name)
          from public.order_item_options x where x.order_item_id = i.id), '[]'::jsonb))
        order by i.name)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  into v_out
  from public.orders o where o.id = p_order_id;
  return v_out;
end $function$;


-- policies
create policy "anon can ping heartbeat" on public.heartbeat for insert to anon with check (true);
create policy "staff can read order items" on public.order_items for select to authenticated using (is_staff());
create policy "staff can read orders" on public.orders for select to authenticated using (is_staff());
create policy "staff can read reservations" on public.reservations for select to authenticated using (is_staff());
create policy "staff_self_select" on public.staff for select to authenticated using ((user_id = auth.uid()));
-- grants
revoke all on function _rate_hit(text,integer,integer) from public, anon, authenticated;
grant execute on function _rate_hit(text,integer,integer) to service_role;
revoke all on function create_reservation(text,text,integer,date,time without time zone,text) from public, anon, authenticated;
grant execute on function create_reservation(text,text,integer,date,time without time zone,text) to anon;
grant execute on function create_reservation(text,text,integer,date,time without time zone,text) to authenticated;
grant execute on function create_reservation(text,text,integer,date,time without time zone,text) to service_role;
revoke all on function is_owner() from public, anon, authenticated;
grant execute on function is_owner() to authenticated;
grant execute on function is_owner() to service_role;
revoke all on function is_staff() from public, anon, authenticated;
grant execute on function is_staff() to authenticated;
grant execute on function is_staff() to service_role;
revoke all on function menu_group_delete(text) from public, anon, authenticated;
grant execute on function menu_group_delete(text) to authenticated;
grant execute on function menu_group_delete(text) to service_role;
revoke all on function menu_group_detach(text) from public, anon, authenticated;
grant execute on function menu_group_detach(text) to authenticated;
grant execute on function menu_group_detach(text) to service_role;
revoke all on function menu_group_save(text,text,text,text,boolean,integer,integer,integer) from public, anon, authenticated;
grant execute on function menu_group_save(text,text,text,text,boolean,integer,integer,integer) to authenticated;
grant execute on function menu_group_save(text,text,text,text,boolean,integer,integer,integer) to service_role;
revoke all on function menu_item_save(text,text,text,numeric,text,boolean) from public, anon, authenticated;
grant execute on function menu_item_save(text,text,text,numeric,text,boolean) to authenticated;
grant execute on function menu_item_save(text,text,text,numeric,text,boolean) to service_role;
revoke all on function menu_item_set_active(text,boolean) from public, anon, authenticated;
grant execute on function menu_item_set_active(text,boolean) to authenticated;
grant execute on function menu_item_set_active(text,boolean) to service_role;
revoke all on function menu_items_list() from public, anon, authenticated;
grant execute on function menu_items_list() to authenticated;
grant execute on function menu_items_list() to service_role;
revoke all on function menu_option_save(text,text,text,text,numeric,boolean,integer) from public, anon, authenticated;
grant execute on function menu_option_save(text,text,text,text,numeric,boolean,integer) to authenticated;
grant execute on function menu_option_save(text,text,text,text,numeric,boolean,integer) to service_role;
revoke all on function menu_option_set_active(text,boolean) from public, anon, authenticated;
grant execute on function menu_option_set_active(text,boolean) to authenticated;
grant execute on function menu_option_set_active(text,boolean) to service_role;
revoke all on function menu_public_list() from public, anon, authenticated;
grant execute on function menu_public_list() to anon;
grant execute on function menu_public_list() to authenticated;
grant execute on function menu_public_list() to service_role;
revoke all on function menu_sections_list() from public, anon, authenticated;
grant execute on function menu_sections_list() to anon;
grant execute on function menu_sections_list() to authenticated;
grant execute on function menu_sections_list() to service_role;
revoke all on function my_role() from public, anon, authenticated;
grant execute on function my_role() to authenticated;
grant execute on function my_role() to service_role;
revoke all on function place_order(text,text,numeric,numeric,numeric,numeric,jsonb,text) from public, anon, authenticated;
grant execute on function place_order(text,text,numeric,numeric,numeric,numeric,jsonb,text) to anon;
grant execute on function place_order(text,text,numeric,numeric,numeric,numeric,jsonb,text) to authenticated;
grant execute on function place_order(text,text,numeric,numeric,numeric,numeric,jsonb,text) to service_role;
revoke all on function set_order_status(uuid,text) from public, anon, authenticated;
grant execute on function set_order_status(uuid,text) to authenticated;
grant execute on function set_order_status(uuid,text) to service_role;
revoke all on function set_reservation_status(uuid,text) from public, anon, authenticated;
grant execute on function set_reservation_status(uuid,text) to authenticated;
grant execute on function set_reservation_status(uuid,text) to service_role;
revoke all on function staff_create(text,text,text,text) from public, anon, authenticated;
grant execute on function staff_create(text,text,text,text) to authenticated;
grant execute on function staff_create(text,text,text,text) to service_role;
revoke all on function staff_list() from public, anon, authenticated;
grant execute on function staff_list() to authenticated;
grant execute on function staff_list() to service_role;
revoke all on function staff_set_active(uuid,boolean) from public, anon, authenticated;
grant execute on function staff_set_active(uuid,boolean) to authenticated;
grant execute on function staff_set_active(uuid,boolean) to service_role;
revoke all on function staff_set_role(uuid,text) from public, anon, authenticated;
grant execute on function staff_set_role(uuid,text) to authenticated;
grant execute on function staff_set_role(uuid,text) to service_role;
revoke all on function track_order(uuid) from public, anon, authenticated;
grant execute on function track_order(uuid) to anon;
grant execute on function track_order(uuid) to authenticated;
grant execute on function track_order(uuid) to service_role;

-- table privileges
grant INSERT on public.heartbeat to anon;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.heartbeat to service_role;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.menu_items to service_role;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.menu_option_groups to service_role;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.menu_options to service_role;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.menu_sections to service_role;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.menu_settings to service_role;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.order_item_options to service_role;
grant SELECT on public.order_items to authenticated;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.order_items to service_role;
grant SELECT on public.orders to authenticated;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.orders to service_role;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.rate_limit to service_role;
grant SELECT on public.reservations to authenticated;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.reservations to service_role;
grant SELECT on public.staff to authenticated;
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.staff to service_role;

commit;
