alter table public.products add column archived boolean not null default false,
 add column seo_title text, add column seo_description text, add column model_url text,
 add constraint archive_hidden check(not (archived and published));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('fabrique-catalog','fabrique-catalog',true,10485760,array['image/webp','model/gltf-binary']);
alter table public.profiles add column blocked boolean not null default false check(not blocked or role='customer');

create function private.active_customer() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles where id=auth.uid() and not blocked)
$$;
revoke all on function private.active_customer() from public,anon;
grant execute on function private.active_customer() to authenticated;
do $$ declare t text; begin
 foreach t in array array['addresses','wishlists','carts','cart_items','orders','order_items','payments','order_status_history','returns','reviews','review_helpful_votes','questions','answers','stock_subscriptions','account_notifications'] loop
 execute format('create policy account_active on public.%I as restrictive to authenticated using ((select private.active_customer())) with check ((select private.active_customer()))',t);
 end loop;
end $$;
create policy active_profile on public.profiles as restrictive for update to authenticated using (not blocked);
create function private.check_order_customer() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if exists(select from profiles where id=new.user_id and blocked) then raise exception 'Blocked account'; end if;
 return new;
end $$;
create trigger active_buyer before insert on public.orders for each row execute function private.check_order_customer();

create function public.staff_customers() returns table(id uuid,full_name text,email text,blocked boolean,created_at timestamptz,orders_count bigint,lifetime bigint)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 return query select u.id,p.full_name,u.email::text,p.blocked,p.created_at,
 (select count(*) from orders o where o.user_id=p.id),
 (select coalesce(sum(pay.amount-coalesce((select sum(r.amount) from refunds r where r.payment_id=pay.id and r.status='succeeded'),0)),0)::bigint
 from orders o join payments pay on pay.order_id=o.id where o.user_id=p.id and pay.currency='INR'
 and pay.status in ('succeeded','partially_refunded','refunded'))
 from profiles p join auth.users u on u.id=p.id where p.role='customer';
end $$;

create function private.set_inventory(vid uuid,stock_target integer,threshold integer,why text,version timestamptz)
returns void language plpgsql set search_path=public,pg_temp as $$
declare v product_variants; held bigint;
begin
 select * into strict v from product_variants where id=vid for update;
 if v.updated_at is distinct from version then raise exception 'Stale variant'; end if;
 if stock_target<>v.stock then
   if nullif(trim(why),'') is null then raise exception 'Reason required'; end if;
   select coalesce(sum(i.quantity),0) into held from order_items i join orders o on o.id=i.order_id
   join checkout_attempts a on a.order_id=o.id where i.variant_id=vid and o.status='pending';
   if stock_target<held then raise exception 'Stock reserved'; end if;
   insert into stock_movements(variant_id,delta,reason) values(vid,stock_target-v.stock,why);
 end if;
 update product_variants set stock=stock_target,low_stock_threshold=threshold where id=vid;
end $$;
revoke all on function private.set_inventory(uuid,integer,integer,text,timestamptz) from public,anon,authenticated;

create function public.save_catalog(batch jsonb) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare doc jsonb; pid uuid; v jsonb; vid uuid; seen uuid[]; im text; pos integer;
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 if jsonb_array_length(batch) not between 1 and 100 then raise exception 'Invalid batch'; end if;
 for doc in select value from jsonb_array_elements(batch) loop
  pid:=(doc->>'id')::uuid;
  if jsonb_array_length(doc->'variants') not between 1 and 100 or
   (doc->>'state'='published' and jsonb_array_length(doc->'images')=0) then raise exception 'Incomplete product'; end if;
  if pid is null then
    insert into products(name,slug,brand,description,category_id,seo_title,seo_description,model_url,published,archived)
    values(doc->>'name',doc->>'slug',doc->>'brand',doc->>'description',(doc->>'category')::uuid,doc->>'seo_title',doc->>'seo_description',
     doc->>'model',doc->>'state'='published',doc->>'state'='archived') returning id into pid;
  else
    update products set name=doc->>'name',slug=doc->>'slug',brand=doc->>'brand',description=doc->>'description',
    category_id=(doc->>'category')::uuid,seo_title=doc->>'seo_title',seo_description=doc->>'seo_description',
    model_url=doc->>'model',published=doc->>'state'='published',archived=doc->>'state'='archived'
    where id=pid and updated_at=(doc->>'version')::timestamptz;
    if not found then raise exception 'Stale product'; end if;
  end if;
  seen:='{}';
  for v in select value from jsonb_array_elements(doc->'variants') order by value->>'id' loop
   vid:=(v->>'id')::uuid;
   if vid is null then
    insert into product_variants(product_id,sku,size,color,price,compare_at_price,currency,stock,low_stock_threshold)
    values(pid,v->>'sku',v->>'size',v->>'color',(v->>'price')::integer,(v->>'compare')::integer,'INR',(v->>'stock')::integer,(v->>'threshold')::integer)
    returning id into vid;
    if (v->>'stock')::integer>0 then
     insert into stock_movements(variant_id,delta,reason) values(vid,(v->>'stock')::integer,'Opening stock');
    end if;
   else
    if vid=any(seen) or not exists(select from product_variants where id=vid and product_id=pid) then raise exception 'Wrong variant'; end if;
    perform private.set_inventory(vid,(v->>'stock')::integer,(v->>'threshold')::integer,doc->>'reason',(v->>'version')::timestamptz);
    update product_variants set sku=v->>'sku',size=v->>'size',color=v->>'color',price=(v->>'price')::integer,
    compare_at_price=(v->>'compare')::integer where id=vid;
   end if;
   seen:=array_append(seen,vid);
  end loop;
  if exists(select from product_variants where product_id=pid and not (id=any(seen))) then raise exception 'Missing variant'; end if;
  delete from product_images where product_id=pid;
  pos:=0;
  for im in select jsonb_array_elements_text(doc->'images') loop
   insert into product_images(product_id,url,alt,position) values(pid,im,doc->>'name',pos);
   pos:=pos+1;
  end loop;
  insert into audit_logs(actor_id,action,entity,entity_id,details) values(auth.uid(),case when doc->>'id' is null then 'product.create' else 'product.edit' end,
  'products',pid,jsonb_build_object('state',doc->>'state','variants',seen,'images',pos));
 end loop;
 return pid;
end $$;

alter table public.refund_requests add column return_id uuid references public.returns;
create unique index one_return_refund on public.refund_requests(return_id) where state in ('reserved','submitted','succeeded');
create function public.reserve_return_refund(return_key uuid,rid uuid,pid uuid,requested integer,expected integer,why text,restock boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 perform 1 from returns r join order_items i on i.id=r.order_item_id join payments p on p.order_id=i.order_id
 where r.id=return_key and r.status in ('approved','received') and p.id=pid and requested<=i.price::bigint*r.quantity for update of r;
 if not found then raise exception 'Ineligible return'; end if;
 perform reserve_refund(rid,pid,requested,expected,why,restock);
 update refund_requests set return_id=return_key where id=rid;
end $$;
create function private.finish_return() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update returns set status='refunded' where id=new.return_id and status in ('approved','received');
 return new;
end $$;
create trigger finish_return after update of state on public.refund_requests for each row
 when(new.return_id is not null and new.state='succeeded') execute function private.finish_return();

create table public.store_settings(
 singleton boolean primary key default true check(singleton),
 name text not null default 'Fabrique', contact text, support_email text, reply_email text,
 currency text not null default 'INR' check(currency='INR'), tax_bps integer not null default 0 check(tax_bps between 0 and 10000),
 updated_at timestamptz not null default now(),created_at timestamptz not null default now()
);
alter table public.store_settings enable row level security;
revoke all on public.store_settings from public,anon,authenticated;
grant select on public.store_settings to authenticated,service_role;
create policy staff on public.store_settings for select to authenticated using ((select private.is_admin()));
create trigger touch before update on public.store_settings for each row execute function private.touch_row();
insert into public.store_settings default values;
create function public.store_info() returns table(name text,contact text,support_email text,currency text,tax_bps integer)
language sql stable security definer set search_path='' as $$
 select s.name,s.contact,s.support_email,s.currency,s.tax_bps from public.store_settings s
$$;
grant execute on function public.store_info() to anon,authenticated;
alter table public.orders add column included_tax integer check(included_tax>=0);
create function private.record_tax() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare rate integer;
begin
 select tax_bps into strict rate from store_settings;
 new.included_tax:=round((new.subtotal-new.discount)::numeric*rate/(10000+rate));
 return new;
end $$;
create trigger tax_snapshot before insert on public.orders for each row execute function private.record_tax();

create function public.manage_store(op text,fields jsonb) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare target uuid:=(fields->>'id')::uuid; entity_name text; status_next text:=fields->>'status';
begin
 if not private.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 if op in ('view','export','upload') then
   entity_name:=fields->>'section';
   if entity_name not in ('products','inventory','customers','reviews','returns','settings','coupons','shipping') then raise exception 'Unknown section'; end if;
 elsif op='inventory' then
   entity_name:='product_variants';
   perform private.set_inventory(target,(fields->>'stock')::integer,(fields->>'threshold')::integer,fields->>'reason',(fields->>'version')::timestamptz);
 elsif op='block' then
   entity_name:='profiles';
   update profiles set blocked=(fields->>'blocked')::boolean where id=target and role='customer' and blocked<>(fields->>'blocked')::boolean;
   if not found then raise exception 'Invalid customer'; end if;
 elsif op='archive' then
   entity_name:='products';
   update products set archived=true,published=false where id=target and updated_at=(fields->>'version')::timestamptz;
   if not found then raise exception 'Stale product'; end if;
 elsif op='moderate' then
   entity_name:=fields->>'table';
   if entity_name not in ('reviews','questions','answers') then raise exception 'Invalid moderation'; end if;
   execute format('update public.%I set approved=$1 where id=$2 returning id',entity_name) into strict target using (fields->>'approved')::boolean,target;
 elsif op='return' then
   entity_name:='returns';
   update returns set status=status_next where id=target and
    ((status='requested' and status_next in ('approved','rejected')) or (status='approved' and status_next='received'));
   if not found then raise exception 'Invalid transition'; end if;
 elsif op='settings' then
   entity_name:='store_settings';
   update store_settings set name=fields->>'name',contact=fields->>'contact',support_email=fields->>'support_email',
   reply_email=fields->>'reply_email',currency=fields->>'currency',tax_bps=(fields->>'tax_bps')::integer;
 else raise exception 'Invalid operation'; end if;
 insert into audit_logs(actor_id,action,entity,entity_id,details) values(auth.uid(),entity_name||'.'||op,entity_name,target,
  case when op='settings' then '{}'::jsonb else fields-'id' end);
end $$;
revoke all on function public.manage_store(text,jsonb),public.save_catalog(jsonb),public.staff_customers(),
 public.reserve_return_refund(uuid,uuid,uuid,integer,integer,text,boolean) from public,anon;
grant execute on function public.manage_store(text,jsonb),public.save_catalog(jsonb),public.staff_customers(),
 public.reserve_return_refund(uuid,uuid,uuid,integer,integer,text,boolean) to authenticated;
