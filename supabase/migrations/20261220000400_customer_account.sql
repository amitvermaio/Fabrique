alter table public.profiles
 add column delivery_alerts boolean not null default true,
 add column return_alerts boolean not null default true,
 add column stock_alerts boolean not null default true;
grant update(delivery_alerts,return_alerts,stock_alerts) on public.profiles to authenticated;
alter table public.orders
 add column tracking_number text check(length(tracking_number) between 1 and 120),
 add column tracking_url text check(tracking_url ~ '^https://' and length(tracking_url)<=2048);
alter table public.returns
 add column request_kind text not null default 'return' check(request_kind in ('return','refund')),
 add column photo_paths text[] not null default '{}' check(cardinality(photo_paths)<=3);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('fabrique-returns','fabrique-returns',false,2097152,array['image/webp']);

-- Limit photo association to the service after owner and media checks.
create function public.request_returns(owner_id uuid,oid uuid,items jsonb,reason_text text,kind text,photos text[])
returns void language plpgsql set search_path=public,pg_temp as $$
declare
 n integer;
begin
 perform 1 from orders where id=oid and user_id=owner_id and status='delivered' for update;
 if not found or jsonb_array_length(items) not between 1 and 100
   or exists(select from unnest(photos) path where path !~ ('^'||owner_id::text||'/[0-9a-f-]{36}[.]webp$'))
 then raise exception 'Ineligible request'; end if;
 insert into returns(order_item_id,quantity,reason,request_kind,photo_paths)
 select i.id,x.quantity,reason_text,kind,photos from jsonb_to_recordset(items) x(id uuid,quantity integer)
 join order_items i on i.id=x.id and i.order_id=oid and x.quantity between 1 and i.quantity;
 get diagnostics n = row_count;
 if n<>jsonb_array_length(items) then raise exception 'Invalid item'; end if;
end $$;
revoke all on function public.request_returns(uuid,uuid,jsonb,text,text,text[]) from public,anon,authenticated;
grant execute on function public.request_returns(uuid,uuid,jsonb,text,text,text[]) to service_role;

create function public.default_address(aid uuid) returns void
language plpgsql set search_path=public,pg_temp as $$
begin
 perform 1 from addresses where user_id=auth.uid() order by id for update;
 if not exists(select from addresses where id=aid and user_id=auth.uid()) then raise exception 'Unknown address'; end if;
 update addresses set is_default=false where user_id=auth.uid() and is_default;
 update addresses set is_default=true where id=aid and user_id=auth.uid();
end $$;
revoke all on function public.default_address(uuid) from public,anon;
grant execute on function public.default_address(uuid) to authenticated;

create table public.stock_subscriptions(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles on delete cascade,
 variant_id uuid not null references public.product_variants on delete cascade,
 available_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(user_id,variant_id)
);
create index stock_subscriptions_variant on public.stock_subscriptions(variant_id);
create table public.account_notifications(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles on delete cascade,
 topic text not null check(topic in ('delivery','return','stock')),
 order_id uuid references public.orders on delete cascade,
 subscription_id uuid references public.stock_subscriptions on delete cascade,
 message text not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 sent_at timestamptz, lease_until timestamptz
);
create index account_notifications_user on public.account_notifications(user_id,created_at desc);
create index account_notifications_queue on public.account_notifications(created_at) where sent_at is null;
create index account_notifications_order on public.account_notifications(order_id);
create index account_notifications_subscription on public.account_notifications(subscription_id);
alter table public.stock_subscriptions enable row level security;
alter table public.account_notifications enable row level security;
revoke all on public.stock_subscriptions,public.account_notifications from anon,public,authenticated;
grant select on public.stock_subscriptions,public.account_notifications to authenticated;
grant delete on public.stock_subscriptions to authenticated;
grant select,insert,update,delete on public.stock_subscriptions,public.account_notifications to service_role;
create policy subscriptions_owner on public.stock_subscriptions for all to authenticated
 using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy notices_owner on public.account_notifications for select to authenticated using(user_id=(select auth.uid()));
create trigger touch before update on public.stock_subscriptions for each row execute function private.touch_row();
create trigger touch before update on public.account_notifications for each row execute function private.touch_row();

create function public.subscribe_stock(variant uuid) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 perform 1 from product_variants v join products p on p.id=v.product_id
 where v.id=variant and v.stock=0 and p.published for share of v;
 if not found or auth.uid() is null then raise exception 'Not sold out'; end if;
 -- Renew an already-fulfilled subscription only when the variant sells out again.
 delete from stock_subscriptions where user_id=auth.uid() and variant_id=variant and available_at is not null;
 insert into stock_subscriptions(user_id,variant_id) values(auth.uid(),variant) on conflict do nothing;
end $$;
revoke all on function public.subscribe_stock(uuid) from public,anon;
grant execute on function public.subscribe_stock(uuid) to authenticated;

create function private.account_notice() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if tg_table_name='product_variants' then
   with ready as (
     update stock_subscriptions set available_at=now() where variant_id=new.id and available_at is null returning *
   )
   insert into account_notifications(user_id,topic,subscription_id,message)
   select ready.user_id,'stock',ready.id,p.name||' · '||new.color||' · '||new.size||' is back in stock.'
   from ready join products p on p.id=new.product_id and p.published;
 elsif tg_table_name='orders' then
   insert into account_notifications(user_id,topic,order_id,message)
   select new.user_id,'delivery',new.id,'Order '||left(new.id::text,8)||' is now '||new.status::text||'.'
   where new.user_id is not null;
 else
   insert into account_notifications(user_id,topic,order_id,message)
   select o.user_id,'return',o.id,'Your '||new.request_kind||' request for '||i.product_name||' is now '||new.status||'.'
   from order_items i join orders o on o.id=i.order_id where i.id=new.order_item_id and o.user_id is not null;
 end if;
 return new;
end $$;
revoke all on function private.account_notice() from public,anon,authenticated;
create trigger on_restock after update of stock on public.product_variants for each row
 when(old.stock=0 and new.stock>0) execute function private.account_notice();
create trigger delivery_notice after update of status on public.orders for each row
 when(old.status<>new.status and new.status in ('processing','shipped','delivered')) execute function private.account_notice();
create trigger return_notice after update of status on public.returns for each row
 when(old.status<>new.status) execute function private.account_notice();

create function public.claim_account_mail() returns table(notice_id uuid,recipient text,body text)
language sql security definer set search_path=public,pg_temp as $$
 with picked as (
 select n.id,u.email,n.message from account_notifications n join profiles p on p.id=n.user_id
 join auth.users u on u.id=p.id and u.email_confirmed_at is not null
 left join stock_subscriptions s on n.subscription_id=s.id
 left join product_variants v on s.variant_id=v.id
 where n.sent_at is null and (n.lease_until is null or n.lease_until<now())
 and n.created_at>now()-interval '24 hours'
 and case n.topic when 'delivery' then p.delivery_alerts when 'return' then p.return_alerts else p.stock_alerts and v.stock>0 end
 order by n.created_at limit 10 for update of n skip locked
 )
 update account_notifications n set lease_until=now()+interval '5 minutes' from picked
 where n.id=picked.id returning n.id,picked.email::text,picked.message
$$;
revoke all on function public.claim_account_mail() from public,anon,authenticated;
grant execute on function public.claim_account_mail() to service_role;
