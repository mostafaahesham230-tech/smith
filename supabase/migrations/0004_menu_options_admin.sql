-- The owner's option editor has to see a hidden choice to be able to bring it
-- back. The guest feed (menu_public_list) only ever carries what a guest may
-- see, so a hidden choice vanishes from the screen that hid it, and the owner
-- is left with data they cannot reach. Staff get their own read: same shape as
-- the feed, every choice in it, with its active flag. Never anon.
create or replace function public.menu_item_options_admin(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare v_role text; v_out jsonb;
begin
  select s.role into v_role from public.staff s where s.user_id = auth.uid();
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

revoke all on function public.menu_item_options_admin(text) from public, anon, authenticated;
grant execute on function public.menu_item_options_admin(text) to authenticated;
grant execute on function public.menu_item_options_admin(text) to service_role;
