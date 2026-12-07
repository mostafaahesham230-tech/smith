-- A deactivated staff account must not read or write anything. Four functions
-- looked up the caller in public.staff by user_id alone, so a row with active=false
-- still passed the guard. Each one now requires the row to be active. is_staff()
-- and is_owner() already did, and every other function goes through them.
begin;
CREATE OR REPLACE FUNCTION public.menu_item_options_admin(p_item_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_role text; v_out jsonb;
begin
  select s.role into v_role from public.staff s where s.user_id = auth.uid() and s.active;
  if v_role is null then
    raise exception 'not allowed: staff only' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'group_id', g.id, 'name_ar', g.name_ar, 'name_en', g.name_en,
           'required', g.required, 'min', g.min_select, 'max', g.max_select,
           'options', coalesce((
              select jsonb_agg(jsonb_build_object(
                       'id', o.id, 'name_ar', o.name_ar, 'name_en', o.name_en,
                       'price_delta', o.price_delta, 'active', o.active)
                     order by o.active desc, o.sort, o.name_ar)
              from public.menu_options o
              where o.group_id = g.id), '[]'::jsonb))
         order by g.sort, g.name_ar), '[]'::jsonb)
  into v_out
  from public.menu_option_groups g
  where g.item_id = p_item_id;
  return v_out;
end $function$;

CREATE OR REPLACE FUNCTION public.menu_item_save(p_id text DEFAULT NULL::text, p_name_ar text DEFAULT NULL::text, p_name_en text DEFAULT NULL::text, p_price numeric DEFAULT NULL::numeric, p_cat text DEFAULT NULL::text, p_active boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_role text; v_id text; v_row public.menu_items;
begin
  select s.role into v_role from public.staff s where s.user_id = auth.uid() and s.active;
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
  select s.role into v_role from public.staff s where s.user_id = auth.uid() and s.active;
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
  select s.role into v_role from public.staff s where s.user_id = auth.uid() and s.active;
  if v_role is null then
    raise exception 'not allowed: staff only' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name_ar', m.name_ar, 'name_en', m.name_en,
         'price', m.price, 'cat', m.cat, 'active', m.active) order by m.cat nulls last, m.name_ar), '[]'::jsonb)
  into v_out from public.menu_items m;
  return v_out;
end $function$;
commit;
