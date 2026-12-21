-- Aggregate co-purchases without returning order or customer identifiers.
create function public.purchase_pairs(source_id uuid) returns table(product_id uuid,together bigint,buyers bigint)
language sql stable set search_path=public,pg_temp as $$
 with included as (
 select distinct o.id,o.user_id,v.product_id from orders o join order_items i on i.order_id=o.id
 join product_variants v on v.id=i.variant_id
 where o.status in ('paid','processing','shipped','delivered')
 and exists(select from payments p where p.order_id=o.id and p.status in ('succeeded','partially_refunded'))
 ), source as (select * from included where product_id=source_id)
 select b.product_id,count(distinct a.id) filter(where a.id=b.id),count(distinct a.user_id)
 from source a join included b on a.id=b.id or a.user_id=b.user_id
 join products p on b.product_id=p.id and p.published
 where b.product_id<>source_id
 group by b.product_id order by 2 desc,3 desc,b.product_id limit 24
$$;

alter table public.profiles add column cart_alerts boolean not null default false;
grant update(cart_alerts) on public.profiles to authenticated;
create table public.market_mail(
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('welcome','cart','status')),
 subscriber uuid references public.newsletter_subscribers on delete cascade,
 cart uuid references public.carts on delete cascade, revision integer,
 purchase uuid references public.orders on delete cascade, stage text,
 lease_until timestamptz, sent_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(subscriber),unique(cart,revision),unique(purchase,stage),
 check((kind='welcome' and subscriber is not null) or (kind='cart' and cart is not null and revision is not null)
 or (kind='status' and purchase is not null and stage is not null))
);
create index market_pending on public.market_mail(created_at) where sent_at is null;
create table public.contact_messages(
 id uuid primary key default gen_random_uuid(),name text not null check(length(name) between 1 and 100),
 email text not null check(length(email) between 3 and 254),body text not null check(length(body) between 10 and 3000),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index contact_recent on public.contact_messages(email,created_at);
alter table public.market_mail enable row level security;
alter table public.contact_messages enable row level security;
revoke all on public.market_mail,public.contact_messages from public,anon,authenticated;
grant select,insert,update on public.market_mail,public.contact_messages to service_role;
grant select on public.contact_messages to authenticated;
create policy staff on public.contact_messages for select to authenticated using ((select private.is_admin()));
create trigger touch before update on public.contact_messages for each row execute function private.touch_row();
create trigger touch before update on public.market_mail for each row execute function private.touch_row();

create function private.market_notice() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if tg_table_name='newsletter_subscribers' then
  insert into market_mail(kind,subscriber) values('welcome',new.id) on conflict do nothing;
 elsif new.user_id is null and new.status in ('processing','delivered') then
  insert into market_mail(kind,purchase,stage) values('status',new.id,new.status) on conflict do nothing;
 elsif new.status='cancelled' and old.status in ('paid','processing') then
  if new.user_id is null then
   insert into market_mail(kind,purchase,stage) values('status',new.id,new.status) on conflict do nothing;
  else
   insert into account_notifications(user_id,topic,order_id,message)
   values(new.user_id,'delivery',new.id,'Order '||left(new.id::text,8)||' has been cancelled.');
  end if;
 end if;
 return new;
end $$;
create trigger subscriber_welcome after insert on public.newsletter_subscribers for each row execute function private.market_notice();
create trigger guest_status after update of status on public.orders for each row when(old.status<>new.status) execute function private.market_notice();

create function public.claim_market_mail() returns table(mid uuid,kind text,recipient text,reference_id uuid,stage text)
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into market_mail(kind,cart,revision)
 select 'cart',c.id,c.revision from carts c join profiles p on p.id=c.user_id
 where p.cart_alerts and not p.blocked and c.updated_at between now()-interval '24 hours' and now()-interval '2 hours'
 and exists(select from cart_items i where i.cart_id=c.id)
 and not exists(select from market_mail m where m.cart=c.id and m.created_at>now()-interval '7 days')
 and not exists(select from orders o where o.user_id=c.user_id and o.created_at>=c.updated_at and o.status<>'cancelled')
 on conflict do nothing;
 return query with picked as (
 select m.id,case m.kind when 'welcome' then s.email when 'cart' then u.email::text else o.email end addr
 from market_mail m left join newsletter_subscribers s on s.id=m.subscriber
 left join orders o on o.id=m.purchase left join carts c on c.id=m.cart
 left join profiles p on p.id=c.user_id left join auth.users u on u.id=p.id
 where m.sent_at is null and (m.lease_until is null or m.lease_until<now()) and m.created_at>now()-interval '24 hours'
 and ((m.kind='welcome' and s.unsubscribed_at is null)
 or (m.kind='status' and o.user_id is null and o.status::text=m.stage)
 or (m.kind='cart' and c.revision=m.revision and p.cart_alerts and not p.blocked and u.email_confirmed_at is not null
 and not exists(select from orders x where x.user_id=c.user_id and x.created_at>=c.updated_at and x.status<>'cancelled')
 and exists(select from cart_items i join product_variants v on v.id=i.variant_id join products pr on pr.id=v.product_id
 where i.cart_id=c.id and v.stock>0 and pr.published)))
 order by m.created_at limit 20 for update of m skip locked
 )
 update market_mail m set lease_until=now()+interval '5 minutes' from picked
 where m.id=picked.id returning m.id,m.kind,picked.addr,coalesce(m.subscriber,m.purchase,m.id),m.stage;
end $$;
create function public.contact_inbox() returns setof public.contact_messages language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 insert into audit_logs(actor_id,action,entity) values(auth.uid(),'messages.view','contact_messages');
 return query select * from contact_messages order by created_at desc;
end $$;
revoke all on function public.contact_inbox() from public,anon;
grant execute on function public.contact_inbox() to authenticated;
revoke all on function public.purchase_pairs(uuid),public.claim_market_mail() from public,anon,authenticated;
grant execute on function public.purchase_pairs(uuid),public.claim_market_mail() to service_role;
