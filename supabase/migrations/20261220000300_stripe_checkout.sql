-- A pending attempt reserves its immutable order lines. No stock movement before payment.
create table public.checkout_attempts (
 order_id uuid primary key references public.orders,
 created_at timestamptz not null default now(),
 session_id text unique,
 expires_at timestamptz not null,
 access_token uuid not null default gen_random_uuid(),
 attempt_key uuid not null unique default gen_random_uuid(),
 from_cart boolean not null,
 guest_cart uuid,
 intent_id text unique,
 mail_queued_at timestamptz,
 mail_sent_at timestamptz,
 mail_lease_until timestamptz
);
alter table public.checkout_attempts enable row level security;
revoke all on public.checkout_attempts from public, anon, authenticated;
grant select,insert,update on public.checkout_attempts to service_role;
create index checkout_expiry on public.checkout_attempts(expires_at);
create index checkout_mail_pending on public.checkout_attempts(mail_queued_at)
 where mail_sent_at is null and mail_queued_at is not null;

create function public.reserve_checkout(payload jsonb) returns uuid
language plpgsql set search_path=public,pg_temp as $$
declare
 oid uuid;
 v product_variants;
 reserved bigint;
 shipping_id uuid;
begin
 -- Never redirect before attaching a session. Reap abandoned setup after a crash.
 update orders o set status='cancelled' from checkout_attempts a
 where o.id=a.order_id and o.status='pending' and a.session_id is null
 and a.created_at<now()-interval '5 minutes';
 select id into strict shipping_id from shipping_methods
 where code=payload->>'method' and code in ('standard','express') and active for share;
 for v in select pv.* from product_variants pv
 join jsonb_to_recordset(payload->'lines') x(variant_id uuid,quantity int) on x.variant_id=pv.id
 order by pv.id for update of pv loop
   select coalesce(sum(i.quantity),0) into reserved from order_items i
   join orders o on o.id=i.order_id join checkout_attempts a on a.order_id=o.id
   where i.variant_id=v.id and o.status='pending';
   if v.stock-reserved < (select quantity from jsonb_to_recordset(payload->'lines')
       x(variant_id uuid,quantity int) where x.variant_id=v.id)
   then raise exception 'Not enough unreserved stock'; end if;
 end loop;
 oid:=place_order((payload->>'owner')::uuid,payload->>'email',payload->'address',shipping_id,payload->'lines',payload->>'code');
 if not exists(select from orders where id=oid and total=(payload->>'expected')::integer
    and total between 1 and 99999999 and currency='INR') then raise exception 'Quote changed'; end if;
 insert into checkout_attempts(order_id,expires_at,from_cart,guest_cart)
 values(oid,now()+interval '32 minutes',(payload->>'from_cart')::boolean,(payload->>'guest_cart')::uuid);
 return oid;
end $$;

-- Only a checkout with no URL ever released to the customer can be aborted locally.
create function public.abort_checkout(oid uuid) returns void
language sql set search_path=public,pg_temp as $$
 update orders set status='cancelled' where id=oid and status='pending'
 and exists(select from checkout_attempts where order_id=oid and session_id is null)
$$;

create function public.process_stripe_event(payload jsonb) returns void
language plpgsql set search_path=public,pg_temp as $$
declare
 a checkout_attempts;
 o orders;
 p payments;
 kind text:=payload->>'kind';
 intent text:=payload->>'intent';
 cid uuid;
 refunded bigint;
begin
 insert into stripe_events(id,event_type) values(payload->>'event',payload->>'type')
 on conflict do nothing;
 if not found then return; end if;
 select * into strict a from checkout_attempts where order_id=(payload->>'order')::uuid
 and attempt_key=(payload->>'key')::uuid for update;
 select * into strict o from orders where id=a.order_id for update;
 if a.session_id is null or ((payload->>'session') is not null and a.session_id<>payload->>'session')
 then raise exception 'Session mismatch'; end if;
 if kind='expired' then
   if o.status='pending' then
     update orders set status='cancelled' where id=o.id;
     update payments set status='cancelled' where order_id=o.id and status='pending';
   end if;
   return;
 end if;
 if intent is null or (payload->>'amount')::integer is distinct from o.total
 or upper(payload->>'currency') is distinct from o.currency then raise exception 'Payment mismatch'; end if;
 if kind='failed' and o.status<>'pending' then return; end if;
 if a.intent_id is not null and a.intent_id<>intent then raise exception 'Intent mismatch'; end if;
 if kind='refund' then
   select * into strict p from payments where stripe_payment_intent=intent and order_id=o.id
     and status in ('succeeded','partially_refunded','refunded') for update;
   insert into refunds(payment_id,stripe_refund,amount,currency,status)
   select p.id,x.id,x.amount,o.currency,'succeeded' from jsonb_to_recordset(payload->'refunds') x(id text,amount integer)
   on conflict(stripe_refund) do update set status='succeeded'
    where refunds.payment_id=excluded.payment_id and refunds.amount=excluded.amount;
   select sum(amount) into refunded from refunds where payment_id=p.id and status='succeeded';
   if refunded is null or refunded>p.amount or refunded<(payload->>'refunded')::integer
    then raise exception 'Refund mismatch'; end if;
   update payments set status=case when refunded=p.amount then 'refunded' else 'partially_refunded' end where id=p.id;
   if refunded=p.amount and o.status<>'refunded' then
     update orders set status='refunded' where id=o.id;
     perform restore_stock(o.id);
   end if;
   return;
 end if;
 if kind not in ('paid','failed') then raise exception 'Invalid event'; end if;
 if o.status<>'pending' then
   if o.status='cancelled' then raise exception 'Late payment requires reconciliation'; end if;
   return;
 end if;
 update checkout_attempts set intent_id=intent where order_id=o.id;
 insert into payments(order_id,stripe_payment_intent,amount,currency,status)
 values(o.id,intent,o.total,o.currency,case when kind='paid' then 'succeeded' else 'failed' end)
 on conflict(stripe_payment_intent) do update set status=excluded.status
 where payments.order_id=o.id and payments.status in ('pending','failed');
 if not found then raise exception 'Conflicting payment'; end if;
 if kind='failed' then return; end if;
 update orders set status='paid' where id=o.id;
 perform decrement_stock(o.id);
 if a.from_cart and o.user_id is not null then
   select id into cid from carts where user_id=o.user_id for update;
   delete from cart_items c using order_items i where c.cart_id=cid and c.variant_id=i.variant_id
     and i.order_id=o.id and c.quantity<=i.quantity;
   update cart_items c set quantity=c.quantity-i.quantity from order_items i
     where c.cart_id=cid and c.variant_id=i.variant_id and i.order_id=o.id;
   update carts set revision=revision+1,coupon_code=null where id=cid;
 end if;
 update checkout_attempts set mail_queued_at=now() where order_id=o.id;
end $$;

create function public.claim_confirmation(oid uuid) returns boolean
language plpgsql set search_path=public,pg_temp as $$
begin
 update checkout_attempts set mail_lease_until=now()+interval '2 minutes'
 where order_id=oid and mail_queued_at is not null and mail_sent_at is null
 and (mail_lease_until is null or mail_lease_until<now());
 return found;
end $$;
revoke all on function public.reserve_checkout(jsonb),public.abort_checkout(uuid),
 public.process_stripe_event(jsonb),public.claim_confirmation(uuid) from public,anon,authenticated;
grant execute on function public.reserve_checkout(jsonb),public.abort_checkout(uuid),
 public.process_stripe_event(jsonb),public.claim_confirmation(uuid) to service_role;
