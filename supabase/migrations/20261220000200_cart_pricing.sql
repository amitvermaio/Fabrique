alter table public.coupons
 add column usage_limit integer check(usage_limit>0),
 add column per_customer_limit integer not null default 1 check(per_customer_limit>0),
 add column max_discount integer not null default 50000 check(max_discount>0),
 add constraint percent_ceiling check(percent_off<=70);
alter table public.shipping_methods add column free_from integer
 check(free_from is null or (code='standard' and free_from>=0));
alter table public.carts
 add column revision integer not null default 0,
 add column later jsonb not null default '{}' check(jsonb_typeof(later)='object'),
 add column coupon_code text,
 add column method text not null default 'standard' check(method in ('standard','express'));

create table public.cart_merges(
 token uuid primary key, cart_id uuid not null references public.carts on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.cart_merges enable row level security;
revoke all on public.cart_merges from public,anon,authenticated;
grant select,insert on public.cart_merges to service_role;
create index cart_merges_cart_idx on public.cart_merges(cart_id);
-- Only a verified server session may replace the synchronized snapshot.
revoke insert,update,delete on public.carts,public.cart_items,public.wishlists from authenticated;
create function public.read_shopping(owner_id uuid,merge_token uuid) returns jsonb
language sql stable set search_path=public,pg_temp as $$
 select jsonb_build_object(
 'revision',coalesce(c.revision,0),'later',coalesce(c.later,'{}'::jsonb),
 'code',c.coupon_code,'method',coalesce(c.method,'standard'),
 'merged',exists(select from cart_merges where token=merge_token),
 'quantities',coalesce((select jsonb_object_agg(variant_id,quantity) from cart_items where cart_id=c.id),'{}'::jsonb),
 'saved',coalesce((select jsonb_agg(product_id) from wishlists where user_id=owner_id),'[]'::jsonb))
 from (values(owner_id)) u(id) left join carts c on c.user_id=u.id
$$;

create function public.write_shopping(owner_id uuid,expected integer,merge_token uuid,snapshot jsonb)
returns boolean language plpgsql set search_path=public,pg_temp as $$
declare current_cart carts;
begin
 insert into carts(user_id) values(owner_id) on conflict(user_id) do nothing;
 select * into strict current_cart from carts where user_id=owner_id for update;
 if current_cart.revision<>expected then return false; end if;
 if merge_token is not null then
   insert into cart_merges(token,cart_id) values(merge_token,current_cart.id) on conflict do nothing;
   if not found then return false; end if;
 end if;
 update carts set revision=revision+1,later=snapshot->'later',coupon_code=snapshot->>'code',
   method=snapshot->>'method' where id=current_cart.id;
 delete from cart_items where cart_id=current_cart.id and not ((snapshot->'quantities') ? variant_id::text);
 insert into cart_items(cart_id,variant_id,quantity)
 select current_cart.id,key::uuid,value::integer from jsonb_each_text(snapshot->'quantities')
 on conflict(cart_id,variant_id) do update set quantity=excluded.quantity
 where cart_items.quantity<>excluded.quantity;
 delete from wishlists where user_id=owner_id and not ((snapshot->'saved') ? product_id::text);
 insert into wishlists(user_id,product_id)
 select owner_id,value::uuid from jsonb_array_elements_text(snapshot->'saved')
 on conflict(user_id,product_id) do nothing;
 return true;
end $$;
create function public.coupon_usage(promo_id uuid,buyer uuid,contact text)
returns table(total_count bigint,customer_count bigint)
language sql stable set search_path=public,pg_temp as $$
 select count(*),count(*) filter(where user_id=buyer or lower(trim(email))=lower(trim(contact)))
 from orders where coupon_id=promo_id and status not in ('cancelled','refunded')
$$;
revoke all on function public.coupon_usage(uuid,uuid,text),public.read_shopping(uuid,uuid),public.write_shopping(uuid,integer,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.coupon_usage(uuid,uuid,text),public.read_shopping(uuid,uuid),public.write_shopping(uuid,integer,uuid,jsonb) to service_role;

create or replace function place_order(p_user_id uuid, p_email text, p_address jsonb,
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
      and currency=shipping_row.currency and minimum<=subtotal_value for update;
    if exists(select from public.coupon_usage(promo.id,p_user_id,p_email) u
        where u.total_count>=promo.usage_limit or u.customer_count>=promo.per_customer_limit)
    then raise exception 'Coupon usage limit reached'; end if;
    discount_value := least(subtotal_value,coalesce(promo.amount_off,least(promo.max_discount,subtotal_value*promo.percent_off/100)));
  end if;

  -- Demo prices include tax. No additional tax is applied.
  insert into orders(user_id,email,shipping_address,shipping_method_id,coupon_id,currency,
    subtotal,discount,shipping,tax)
  values(p_user_id,p_email,p_address,shipping_row.id,promo.id,shipping_row.currency,
    subtotal_value,discount_value,case when shipping_row.code='standard'
    and subtotal_value-discount_value>=shipping_row.free_from then 0 else shipping_row.price end,0) returning id into new_order;

  insert into order_items(order_id,variant_id,product_name,sku,size,color,price,quantity,currency)
    select new_order,v.id,p.name,v.sku,v.size,v.color,v.price,x.quantity,v.currency
    from jsonb_to_recordset(p_items) x(variant_id uuid,quantity integer)
    join product_variants v on v.id=x.variant_id join products p on p.id=v.product_id;
  return new_order;
end $$;


-- Upgrade only the original INR demo rates and offer.
update public.shipping_methods set free_from=199900,price=9900 where code='standard' and currency='INR';
update public.shipping_methods set price=19900 where code='express' and currency='INR';
update public.coupons set minimum=99900,max_discount=30000 where code='WELCOME10' and currency='INR' and percent_off=10;
insert into public.coupons(code,percent_off,amount_off,currency,minimum,max_discount) values
 ('FABRIQUE20',20,null,'INR',249900,75000),('FLAT200',null,20000,'INR',149900,50000)
on conflict(code) do nothing;

create function private.log_pricing() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null then
   insert into public.audit_logs(actor_id,action,entity,entity_id,details)
   values(auth.uid(),tg_op,tg_table_name,new.id,jsonb_build_object('after',to_jsonb(new)));
 end if;
 return new;
end $$;
revoke all on function private.log_pricing() from public,anon,authenticated;
create trigger log_rates after update or insert on public.shipping_methods
 for each row execute function private.log_pricing();
create trigger log_offers after update or insert on public.coupons
 for each row execute function private.log_pricing();
