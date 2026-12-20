-- Owner-only notes never appear in the public order row.
create table public.order_notes(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders on delete cascade,
 author_id uuid references public.profiles on delete set null,
 body text not null check(length(trim(body)) between 1 and 2000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index order_notes_order on public.order_notes(order_id,created_at desc);
create index order_notes_author on public.order_notes(author_id);
alter table public.order_notes enable row level security;
revoke all on public.order_notes from public,anon,authenticated;
grant select on public.order_notes to authenticated,service_role;
create policy staff_read on public.order_notes for select to authenticated using ((select private.is_admin()));
create trigger touch before update on public.order_notes for each row execute function private.touch_row();
create index orders_latest on public.orders(created_at desc,id);
create index payments_order_latest on public.payments(order_id,created_at desc);
create index audit_latest on public.audit_logs(created_at desc);
alter table public.product_variants add column low_stock_threshold integer not null default 5 check(low_stock_threshold>=0);

create function public.admin_read(action_name text,subject uuid default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not private.is_admin() or action_name not in ('dashboard.view','orders.view','order.view','orders.export','invoice.print','packing.print','audit.view','settings.view')
 then raise exception 'Forbidden' using errcode='42501'; end if;
 insert into audit_logs(actor_id,action,entity,entity_id) values(auth.uid(),action_name,split_part(action_name,'.',1),subject);
end $$;

create function public.admin_order_rows(filters jsonb)
returns table(id uuid,created_at timestamptz,email text,customer text,status text,payment text,total integer,currency text,units bigint,tracking_number text)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 return query
 select o.id,o.created_at,o.email,coalesce(o.shipping_address->>'recipient','Guest'),o.status::text,
        coalesce(p.status,'unpaid'),o.total,o.currency,
        (select sum(i.quantity) from order_items i where i.order_id=o.id),o.tracking_number
 from orders o
 left join lateral (select pay.status from payments pay where pay.order_id=o.id order by pay.created_at desc,pay.id limit 1) p on true
 where (filters->>'status' is null or o.status::text=filters->>'status')
 and (filters->>'payment' is null or coalesce(p.status,'unpaid')=filters->>'payment')
 and (filters->>'from' is null or o.created_at>=((filters->>'from')::date::timestamp at time zone 'Asia/Kolkata'))
 and (filters->>'to' is null or o.created_at<(((filters->>'to')::date+1)::timestamp at time zone 'Asia/Kolkata'))
 and (filters->>'min' is null or o.total>=(filters->>'min')::integer)
 and (filters->>'max' is null or o.total<=(filters->>'max')::integer)
 and (filters->>'q' is null or strpos(lower(concat_ws(' ',o.id,o.email,o.shipping_address->>'recipient',o.tracking_number)),lower(filters->>'q'))>0
 or exists(select from order_items i where i.order_id=o.id and strpos(lower(i.product_name||' '||i.sku),lower(filters->>'q'))>0));
end $$;

create function public.admin_metrics(days integer) returns jsonb
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare
 today date:=(now() at time zone 'Asia/Kolkata')::date;
 since timestamptz:=(today-days+1)::timestamp at time zone 'Asia/Kolkata';
 result jsonb;
begin
 if not private.is_admin() or days not in (7,30,90) then raise exception 'Forbidden' using errcode='42501'; end if;
 with cohort as (
   select o.id, (o.created_at at time zone 'Asia/Kolkata')::date d,
   a.order_id is not null attempted,
   coalesce(p.captured,false) paid,coalesce(p.net,0) net
   from orders o left join checkout_attempts a on a.order_id=o.id
   left join lateral (
     select true captured, sum(pay.amount-coalesce((select sum(r.amount) from refunds r
       where r.payment_id=pay.id and r.status='succeeded'),0)) net
     from payments pay where pay.order_id=o.id and pay.status in ('succeeded','partially_refunded','refunded')
     having count(*)>0
   ) p on true
   where o.created_at>=since and o.created_at<=now() and o.currency='INR'
 ), daily as (
   select today-g.n as day,count(c.id) orders,coalesce(sum(c.net),0) revenue
   from generate_series(0,days-1) g(n) left join cohort c on c.d=today-g.n group by g.n
 ), top_items as (
   select i.product_name name,sum(i.quantity) units,sum(i.quantity::bigint*i.price) gross
   from cohort c join order_items i on i.order_id=c.id where c.paid and c.net>0
   group by i.product_name order by units desc,name limit 6
 ), low as (
   select p.name,v.sku,v.stock,v.low_stock_threshold threshold from product_variants v
   join products p on p.id=v.product_id where p.published and v.stock<=v.low_stock_threshold
 )
 select jsonb_build_object(
   'daily',(select jsonb_agg(series.* order by series.day) from daily series),
   'attempts',count(*) filter(where attempted),
   'converted',count(*) filter(where attempted and paid),
   'captured',count(*) filter(where paid),
   'customers',(select count(*) from profiles where role='customer' and created_at>=since and created_at<=now()),
   'top',coalesce((select jsonb_agg(t order by t.units desc,t.name) from top_items t),'[]'),
   'lowCount',(select count(*) from low),
   'low',coalesce((select jsonb_agg(l order by l.stock,l.sku) from (select * from low order by stock,sku limit 8) l),'[]')
 ) into result from cohort;
 return result;
end $$;

-- Share the existing mail queue and lease with the scheduler. Guests receive shipment notices only.
alter table public.account_notifications alter column user_id drop not null,
 add constraint guest_shipping_only check(user_id is not null or (topic='delivery' and order_id is not null)),
 add column shipment boolean not null default false;
create unique index one_shipment_notice on public.account_notifications(order_id) where shipment;
create function public.claim_updates(shipments uuid[] default null) returns table(notice_id uuid,recipient text,body text)
language sql security definer set search_path=public,pg_temp as $$
 with picked as (
 select n.id,case when n.user_id is null then o.email else u.email::text end email,n.message
 from account_notifications n left join profiles p on p.id=n.user_id
 left join auth.users u on u.id=p.id
 left join orders o on o.id=n.order_id
 left join stock_subscriptions s on n.subscription_id=s.id
 left join product_variants v on s.variant_id=v.id
 where n.sent_at is null and (n.lease_until is null or n.lease_until<now())
 and n.created_at>now()-interval '24 hours'
 and (shipments is null or (n.shipment and n.order_id=any(shipments)))
 and ((n.user_id is null and n.shipment and o.user_id is null) or
 (u.email_confirmed_at is not null and case n.topic when 'delivery' then p.delivery_alerts when 'return' then p.return_alerts else p.stock_alerts and v.stock>0 end))
 order by n.created_at limit 10 for update of n skip locked
 )
 update account_notifications n set lease_until=now()+interval '5 minutes' from picked
 where n.id=picked.id returning n.id,picked.email::text,picked.message
$$;
create or replace function public.claim_account_mail() returns table(notice_id uuid,recipient text,body text)
language sql security definer set search_path=public,pg_temp as $$
 select * from public.claim_updates(null)
$$;
revoke all on function public.claim_updates(uuid[]) from public,anon,authenticated;
grant execute on function public.claim_updates(uuid[]) to service_role;

create function public.admin_change_orders(ids uuid[],operation text,fields jsonb)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare
 o orders;
 n integer:=0;
 next_status order_state;
 tracking text:=nullif(trim(fields->>'tracking'),'');
 link text:=nullif(trim(fields->>'url'),'');
 note text:=nullif(trim(fields->>'note'),'');
 notice text;
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 if coalesce(cardinality(ids),0) not between 1 and 50 or operation is null or operation not in
 ('note','tracking','processing','shipped','delivered','cancelled','expire')
 or (operation in ('expire','tracking') and cardinality(ids)<>1) then raise exception 'Invalid command'; end if;
 for o in select * from orders where id=any(ids) order by id for update loop
   n:=n+1;
   if operation='note' then
     if note is null then raise exception 'Missing note'; end if;
     insert into order_notes(order_id,author_id,body) values(o.id,auth.uid(),note);
   elsif operation='tracking' then
     if o.status not in ('paid','processing','shipped') or tracking is null then raise exception 'Tracking unavailable'; end if;
     update orders set tracking_number=tracking,tracking_url=link where id=o.id;
   elsif operation='expire' then
     if o.status<>'pending' then raise exception 'Not pending'; end if;
   else
     next_status:=operation::order_state;
     if not ((o.status='paid' and next_status in ('processing','cancelled'))
       or (o.status='processing' and next_status in ('shipped','cancelled'))
       or (o.status='shipped' and next_status='delivered'))
     then raise exception 'Invalid transition'; end if;
     if next_status='shipped' and nullif(trim(o.tracking_number),'') is null then raise exception 'Tracking required'; end if;
     update orders set status=next_status where id=o.id;
     if next_status='cancelled' then
       perform restore_stock(o.id);
     elsif next_status='shipped' then
       notice:='Order '||left(o.id::text,8)||' has shipped. Tracking number '||o.tracking_number||coalesce(E'\n'||o.tracking_url,'');
       if o.user_id is null then
         insert into account_notifications(order_id,topic,message,shipment) values(o.id,'delivery',notice,true);
       else
         -- The account trigger just inserted this notification in our transaction.
         update account_notifications set message=notice,shipment=true where id=(
           select id from account_notifications where order_id=o.id and topic='delivery' and created_at=now()
           and message='Order '||left(o.id::text,8)||' is now shipped.' limit 1);
         if not found then raise exception 'Missing shipment notice'; end if;
       end if;
     end if;
   end if;
   insert into audit_logs(actor_id,action,entity,entity_id,details)
   values(auth.uid(),'order.'||operation,'orders',o.id,
   jsonb_build_object('previous',o.status,'batch_size',cardinality(ids),'tracking',case when operation='tracking' then tracking end));
 end loop;
 if n<>cardinality(ids) then raise exception 'Unknown or duplicate orders'; end if;
end $$;
revoke all on function public.admin_change_orders(uuid[],text,jsonb),public.admin_metrics(integer),
 public.admin_order_rows(jsonb),public.admin_read(text,uuid) from public,anon;
grant execute on function public.admin_change_orders(uuid[],text,jsonb),public.admin_metrics(integer),
 public.admin_order_rows(jsonb),public.admin_read(text,uuid) to authenticated;
