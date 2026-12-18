create function private.record_status() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history(order_id,status) values(new.id,new.status);
  end if;
  return new;
end $$;
create trigger track_status after insert or update of status on orders
for each row execute function private.record_status();

-- Service role only. Resolve identity from the verified session, never a submitted user ID.
create function place_order(p_user_id uuid, p_email text, p_address jsonb,
  p_shipping_method uuid, p_items jsonb, p_coupon text default null)
returns uuid language plpgsql set search_path=public,pg_temp as $$
declare
  shipping_row shipping_methods;
  promo coupons;
  item record;
  subtotal_value bigint := 0;
  discount_value integer := 0;
  new_order uuid;
  line_count integer := 0;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 100
     or not (p_address ?& array['recipient','line1','city','postal_code','country']) then
    raise exception 'Invalid checkout';
  end if;
  select * into strict shipping_row from shipping_methods where id=p_shipping_method and active for share;

  -- Reject unknown or duplicate lines. Lock in a stable order until snapshots are written.
  for item in
    select v.*,x.quantity from jsonb_to_recordset(p_items) x(variant_id uuid, quantity integer)
    join product_variants v on v.id=x.variant_id join products p on p.id=v.product_id
    where p.published order by v.id for share of v,p
  loop
    if item.quantity is null or item.quantity not between 1 and 99 or item.stock < item.quantity
       or item.currency <> shipping_row.currency then
      raise exception 'Unavailable variant';
    end if;
    line_count := line_count + 1;
    subtotal_value := subtotal_value + item.price::bigint * item.quantity;
  end loop;
  if line_count <> jsonb_array_length(p_items) then raise exception 'Unknown variant'; end if;

  if p_coupon is not null then
    select * into strict promo from coupons where code=upper(trim(p_coupon))
      and active and starts_at<=now() and (ends_at is null or ends_at>now())
      and currency=shipping_row.currency and minimum<=subtotal_value for share;
    discount_value := least(subtotal_value,coalesce(promo.amount_off,subtotal_value*promo.percent_off/100));
  end if;

  -- Demo prices include tax. No additional tax is applied.
  insert into orders(user_id,email,shipping_address,shipping_method_id,coupon_id,currency,
    subtotal,discount,shipping,tax)
  values(p_user_id,p_email,p_address,shipping_row.id,promo.id,shipping_row.currency,
    subtotal_value,discount_value,shipping_row.price,0) returning id into new_order;

  insert into order_items(order_id,variant_id,product_name,sku,size,color,price,quantity,currency)
    select new_order,v.id,p.name,v.sku,v.size,v.color,v.price,x.quantity,v.currency
    from jsonb_to_recordset(p_items) x(variant_id uuid,quantity integer)
    join product_variants v on v.id=x.variant_id join products p on p.id=v.product_id;
  return new_order;
end $$;

-- Call inside the verified webhook transaction after recording the new order status.
create function private.adjust_order(p_order uuid, restoring boolean)
returns boolean language plpgsql set search_path=public,pg_temp as $$
declare
  current_order orders;
  line record;
  change_by integer;
begin
  select * into strict current_order from orders where id=p_order for update;
  if restoring then
    if current_order.status not in ('cancelled','refunded') then raise exception 'Order is not reversible'; end if;
    if current_order.stock_state<>'debited' then return false; end if;
  else
    if current_order.stock_state<>'untouched' then return false; end if;
    if current_order.status<>'paid' then raise exception 'Order is not paid'; end if;
  end if;
  for line in select variant_id,quantity from order_items where order_id=p_order order by variant_id loop
    change_by := case when restoring then line.quantity else -line.quantity end;
    update product_variants set stock=stock+change_by where id=line.variant_id and stock+change_by>=0;
    if not found then raise exception 'Insufficient stock'; end if;
    insert into stock_movements(order_id,variant_id,delta,reason)
    values(p_order,line.variant_id,change_by,case when restoring then 'restore' else 'sale' end);
  end loop;
  if not found then raise exception 'Empty order'; end if;
  update orders set stock_state=case when restoring then 'restored' else 'debited' end where id=p_order;
  return true;
end $$;

grant usage on schema private to service_role;
revoke all on function private.adjust_order(uuid,boolean) from public,anon,authenticated;
grant execute on function private.adjust_order(uuid,boolean) to service_role;
create function decrement_stock(p_order uuid) returns boolean language sql set search_path='' as $$
  select private.adjust_order(p_order,false)
$$;
create function restore_stock(p_order uuid) returns boolean language sql set search_path='' as $$
  select private.adjust_order(p_order,true)
$$;
revoke all on function place_order(uuid,text,jsonb,uuid,jsonb,text),decrement_stock(uuid),restore_stock(uuid)
  from public,anon,authenticated;
grant execute on function place_order(uuid,text,jsonb,uuid,jsonb,text),decrement_stock(uuid),restore_stock(uuid)
  to service_role;

create function search_products(term text) returns setof products language sql stable
set search_path=public,extensions,pg_temp as $$
  select p.* from products p where published and length(trim(term)) between 2 and 100
  and (search_document @@ websearch_to_tsquery('english',term) or name % term)
  order by ts_rank(search_document,websearch_to_tsquery('english',term)) desc,
    similarity(name,term) desc,id limit 50
$$;
grant execute on function search_products(text) to anon,authenticated;
grant usage on schema extensions to anon,authenticated,service_role;
