-- Smith backend: kitchen board feed. Staff-only RPC returning open and same-day orders
-- with each item's options, so the kitchen can see the tier and the sides the guest chose.
begin;

CREATE OR REPLACE FUNCTION public.kitchen_orders()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_out jsonb;
begin
  if not public.is_staff() then
    raise exception 'not allowed: staff only' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(o_obj order by created_at desc), '[]'::jsonb) into v_out
  from (
    select o.created_at,
      jsonb_build_object(
        'id', o.id, 'table_no', o.table_no, 'status', o.status, 'note', o.note,
        'customer_name', o.customer_name, 'total', o.total, 'created_at', o.created_at,
        'items', coalesce((
          select jsonb_agg(jsonb_build_object(
            'name', i.name, 'qty', i.qty, 'unit_price', i.unit_price,
            'options', coalesce((
              select jsonb_agg(jsonb_build_object(
                'group_name', x.group_name, 'option_name', x.option_name, 'price_delta', x.price_delta)
                order by x.group_name, x.option_name)
              from public.order_item_options x where x.order_item_id = i.id), '[]'::jsonb))
            order by i.name)
          from public.order_items i where i.order_id = o.id), '[]'::jsonb)
      ) as o_obj
    from public.orders o
    where (o.status in ('new', 'preparing', 'ready') or o.created_at >= current_date)
      and o.status <> 'cancelled'
    order by o.created_at desc
    limit 80
  ) s;
  return v_out;
end $function$;

revoke all on function kitchen_orders() from public, anon;
grant execute on function kitchen_orders() to authenticated;

commit;
