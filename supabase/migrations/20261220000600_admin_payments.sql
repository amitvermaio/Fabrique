-- Administrative refund data stays separate from the customer receipt.
create policy staff_only on public.refunds as restrictive for select to authenticated using ((select private.is_admin()));
create function public.receipt_refunded(oid uuid) returns bigint
language sql stable security definer set search_path=public,pg_temp as $$
 select coalesce(sum(r.amount),0) from orders o join payments p on p.order_id=o.id
 join refunds r on r.payment_id=p.id where o.id=oid and o.user_id=auth.uid() and r.status='succeeded'
$$;

create table public.refund_requests (
 id uuid primary key, payment_id uuid not null references public.payments, actor uuid not null references public.profiles,
 amount integer not null check(amount>0), reason text not null check(reason in ('duplicate','fraudulent','requested_by_customer')),
 restore boolean not null, stripe_id text unique,
 state text not null default 'reserved' check(state in ('reserved','submitted','succeeded','failed','cancelled')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index single_pending_refund on public.refund_requests(payment_id) where state in ('reserved','submitted');
create index requests_payment on public.refund_requests(payment_id);
create table public.payment_checks (
 payment_id uuid primary key references public.payments, stripe_status text not null,
 amount integer not null, currency text not null, refunded integer not null, method text,
 fee integer, fee_currency text, dispute text, checked_at timestamptz not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.refund_mail (
 refund_id uuid primary key references public.refunds, lease_until timestamptz, sent_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
do $$ declare t text;
begin
 foreach t in array array['refund_requests','payment_checks','refund_mail'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy staff on public.%I for select to authenticated using ((select private.is_admin()))',t);
 execute format('grant select,insert,update on public.%I to service_role',t);
 execute format('create trigger touch before update on public.%I for each row execute function private.touch_row()',t);
 end loop;
end $$;
create index payments_recent on public.payments(created_at desc,id);
create index refunds_recent on public.refunds(created_at desc) where status='succeeded';

create function public.payment_audit(activity text,pid uuid default null) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not private.is_admin() or activity not in ('payments.view','payments.export','payments.reconcile','payment.resync','refund.retry')
 then raise exception 'Forbidden' using errcode='42501'; end if;
 insert into audit_logs(actor_id,action,entity,entity_id) values(auth.uid(),activity,'payments',pid);
end $$;

create function public.reserve_refund(rid uuid,pid uuid,requested integer,expected integer,why text,restock boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare p payments; balance integer;
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 select * into strict p from payments where id=pid and status in ('succeeded','partially_refunded') for update;
 select p.amount-coalesce(sum(amount),0) into balance from refunds where payment_id=pid and status='succeeded';
 if expected is distinct from balance or requested not between 1 and balance or (restock and requested<>balance)
 or exists(select from refunds where payment_id=pid and status='pending')
 or exists(select from payment_checks where payment_id=pid and dispute not in ('won','warning_closed','prevented'))
 then raise exception 'Invalid refund'; end if;
 insert into refund_requests(id,payment_id,amount,reason,restore,actor) values(rid,pid,requested,why,restock,auth.uid());
 insert into audit_logs(actor_id,action,entity,entity_id,details) values(auth.uid(),'refund.request','payments',pid,
 jsonb_build_object('request',rid,'amount',requested,'reason',why,'restore',restock));
end $$;

-- A full charge refund defaults to restoring inventory for external Stripe refunds.
-- A matching staff request can explicitly opt out. Never infer returned items from a partial amount.
create function public.apply_refund_event(payload jsonb) returns void
language plpgsql set search_path=public,pg_temp as $$
declare
 o orders; p payments; item record; receipt refunds; req refund_requests; refunded bigint;
 restore boolean:=true; prior text;
begin
 insert into stripe_events(id,event_type) values(payload->>'event',payload->>'type') on conflict do nothing;
 if not found then return; end if;
 perform 1 from checkout_attempts where order_id=(payload->>'order')::uuid and attempt_key=(payload->>'key')::uuid
 and session_id is not null and intent_id=payload->>'intent' for update;
 if not found then raise exception 'Attempt mismatch'; end if;
 select * into strict o from orders where id=(payload->>'order')::uuid for update;
 select * into strict p from payments where stripe_payment_intent=payload->>'intent' and order_id=o.id
 and status in ('succeeded','partially_refunded','refunded') for update;
 if p.amount is distinct from (payload->>'amount')::integer or p.currency is distinct from upper(payload->>'currency')
 or p.amount<>o.total then raise exception 'Payment mismatch'; end if;
 for item in select * from jsonb_to_recordset(payload->'refunds') as x(id text,amount integer,status text,request_id uuid) loop
   select * into req from refund_requests where payment_id=p.id and (stripe_id=item.id or
    (id=item.request_id and stripe_id is null)) for update;
   if found then
     if req.amount<>item.amount then raise exception 'Request mismatch'; end if;
     update refund_requests set stripe_id=item.id,state=case when item.status='pending' then 'submitted' else item.status end
       where id=req.id and state in ('reserved','submitted');
   end if;
   select status into prior from refunds where stripe_refund=item.id;
   if prior in ('succeeded','failed','cancelled') then
     if not exists(select from refunds where stripe_refund=item.id and payment_id=p.id and amount=item.amount)
     then raise exception 'Conflicting refund'; end if;
     continue;
   end if;
   insert into refunds(payment_id,stripe_refund,amount,currency,status,reason)
   values(p.id,item.id,item.amount,p.currency,item.status,req.reason)
   on conflict(stripe_refund) do update set status=excluded.status
    where refunds.payment_id=excluded.payment_id and refunds.amount=excluded.amount returning * into receipt;
   if not found then raise exception 'Conflicting refund'; end if;
   if item.status='succeeded' then
     insert into refund_mail(refund_id) values(receipt.id) on conflict do nothing;
     if req.id is not null then restore:=req.restore; end if;
   end if;
 end loop;
 select coalesce(sum(amount),0) into refunded from refunds where payment_id=p.id and status='succeeded';
 if refunded>p.amount then raise exception 'Excess refund'; end if;
 if refunded>0 then
   update payments set status=case when refunded=p.amount then 'refunded' else 'partially_refunded' end where id=p.id;
   if refunded=p.amount and o.status<>'refunded' then
     update orders set status='refunded' where id=o.id;
     if restore then perform restore_stock(o.id); end if;
   end if;
 end if;
end $$;

create function public.claim_refund_mail(oid uuid default null)
returns table(rid uuid,recipient text,order_id uuid,amount integer,currency text)
language sql set search_path=public,pg_temp as $$
 with picked as (
 select m.refund_id,o.email,o.id,r.amount,r.currency from refund_mail m join refunds r on r.id=m.refund_id
 join payments p on p.id=r.payment_id join orders o on o.id=p.order_id
 where (oid is null or o.id=oid) and m.sent_at is null and (m.lease_until is null or m.lease_until<now())
 and m.created_at>now()-interval '24 hours' and r.status='succeeded'
 order by m.created_at limit 10 for update of m skip locked
 )
 update refund_mail m set lease_until=now()+interval '5 minutes' from picked
 where m.refund_id=picked.refund_id returning m.refund_id,picked.email,picked.id,picked.amount,picked.currency
$$;

create function public.record_payment_check(pid uuid,snapshot jsonb,event_id text default null,event_kind text default null)
returns void language plpgsql set search_path=public,pg_temp as $$
begin
 if event_id is not null then
   insert into stripe_events(id,event_type) values(event_id,event_kind) on conflict do nothing;
   if not found then return; end if;
 end if;
 insert into payment_checks(payment_id,stripe_status,amount,currency,refunded,method,fee,fee_currency,dispute,checked_at)
 values(pid,snapshot->>'status',(snapshot->>'amount')::integer,snapshot->>'currency',(snapshot->>'refunded')::integer,
 snapshot->>'method',(snapshot->>'fee')::integer,snapshot->>'fee_currency',snapshot->>'dispute',(snapshot->>'checked_at')::timestamptz)
 on conflict(payment_id) do update set stripe_status=excluded.stripe_status,amount=excluded.amount,currency=excluded.currency,
 refunded=excluded.refunded,method=excluded.method,fee=excluded.fee,fee_currency=excluded.fee_currency,
 dispute=excluded.dispute,checked_at=excluded.checked_at where payment_checks.checked_at<=excluded.checked_at;
end $$;
revoke all on function public.record_payment_check(uuid,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.record_payment_check(uuid,jsonb,text,text) to service_role;

create view public.admin_payments with (security_invoker=true) as
select p.id,p.created_at,p.order_id,p.stripe_payment_intent,p.amount,p.currency,p.status,
 c.stripe_status,c.refunded as stripe_refunded,c.amount as stripe_amount,c.currency as stripe_currency,
 c.method,c.fee,c.fee_currency,c.dispute,c.checked_at,
 coalesce((select sum(r.amount) from refunds r where r.payment_id=p.id and r.status='succeeded'),0) as refunded,
 exists(select from refunds r where r.payment_id=p.id and r.status='pending') as pending,
 q.id as request_id,q.state as request_state,q.amount as request_amount,q.reason,q.restore
 from public.payments p left join public.payment_checks c on c.payment_id=p.id
 left join public.refund_requests q on q.payment_id=p.id and q.state in ('reserved','submitted')
 where (select private.is_admin());
revoke all on public.admin_payments from public,anon;
grant select on public.admin_payments to authenticated;

create function public.payment_summary(start_at timestamptz,end_at timestamptz)
returns table(gross bigint,returned bigint) language plpgsql stable set search_path=public,pg_temp as $$
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 return query select
 (select coalesce(sum(p.amount),0) from payments p where p.created_at>=start_at and p.created_at<end_at and p.currency='INR'
 and p.status in ('succeeded','partially_refunded','refunded')),
 (select coalesce(sum(r.amount),0) from refunds r where r.created_at>=start_at and r.created_at<end_at and r.currency='INR' and r.status='succeeded');
end $$;
revoke all on function public.receipt_refunded(uuid),public.reserve_refund(uuid,uuid,integer,integer,text,boolean),
 public.payment_summary(timestamptz,timestamptz),public.payment_audit(text,uuid) from public,anon;
grant execute on function public.receipt_refunded(uuid),public.reserve_refund(uuid,uuid,integer,integer,text,boolean),
 public.payment_summary(timestamptz,timestamptz),public.payment_audit(text,uuid) to authenticated;
revoke all on function public.apply_refund_event(jsonb),public.claim_refund_mail(uuid) from public,anon,authenticated;
grant execute on function public.apply_refund_event(jsonb),public.claim_refund_mail(uuid) to service_role;
