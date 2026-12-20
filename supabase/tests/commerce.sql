-- Run after seeding against a disposable local Supabase database only.
begin;
do $$
begin
 if (select count(*) from products)<40 or (select count(*) from product_variants)<150
    or (select count(*) from pg_tables where schemaname='public' and rowsecurity)<27 then
   raise exception 'Incomplete schema or seed';
 end if;
 if has_function_privilege('authenticated','public.decrement_stock(uuid)','execute')
    or has_column_privilege('authenticated','profiles','role','UPDATE') then raise exception 'Unsafe grants'; end if;
end $$;
insert into auth.users(id,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','{"role":"admin"}'),
 ('22222222-2222-4222-8222-222222222222','{}');
insert into carts(user_id) select id from profiles where id in
 ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222');
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
do $$
begin
 if (select count(*) from profiles)<>1 or private.is_admin() or (select count(*) from carts)<>1
 or exists(select 1 from coupons) then raise exception 'Customer isolation failed'; end if;
 begin
   insert into carts(user_id) values('22222222-2222-4222-8222-222222222222');
   raise exception 'Cross-user write allowed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
update profiles set role='admin' where id='22222222-2222-4222-8222-222222222222';
set local role authenticated;
set local request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';
do $$begin
 if not private.is_admin() or (select count(*) from profiles)<2 or not exists(select 1 from coupons)
 then raise exception 'Admin read failed'; end if;
end $$;
set local role anon;
do $$begin
 if not exists(select 1 from search_products('cotton')) or not exists(select 1 from search_products('Oxfrd Cotton Shirt'))
 then raise exception 'Search failed'; end if;
end $$;
set local role service_role;
do $$
declare
 v product_variants;
 oid uuid;
 details jsonb := '{"recipient":"Test","city":"Pune","country":"IN","line1":"Street","postal_code":"411001"}';
begin
 select * into strict v from product_variants where sku='FAB-001-M';
 oid:=place_order(null,'test@example.invalid',details,(select id from shipping_methods where code='standard'),
  jsonb_build_array(jsonb_build_object('variant_id',v.id,'quantity',2,'price',1)),'welcome10');
 if (select total from orders where id=oid)<>469800 then raise exception 'Pricing mismatch'; end if;
 update orders set status='paid' where id=oid;
 update product_variants set stock=1 where id=v.id;
 begin
   perform decrement_stock(oid);
   raise exception 'Unexpected oversell' using errcode='22000';
 exception when raise_exception then
   if sqlerrm<>'Insufficient stock' then raise; end if;
 end;
 if exists(select 1 from stock_movements where order_id=oid) then raise exception 'Partial debit'; end if;
 update product_variants set stock=v.stock where id=v.id;
 perform decrement_stock(oid);
 if decrement_stock(oid) or (select stock from product_variants where id=v.id)<>v.stock-2 then raise exception 'Bad debit'; end if;
 update orders set status='refunded' where id=oid;
 perform restore_stock(oid);
 if restore_stock(oid) or (select stock from product_variants where id=v.id)<>v.stock then raise exception 'Bad reversal'; end if;
 if (select count(*) from order_status_history where order_id=oid)<>3 then raise exception 'History mismatch'; end if;
 insert into stripe_events(id,event_type) values('evt_test','payment_intent.succeeded');
 begin
   insert into stripe_events(id,event_type) values('evt_test','payment_intent.succeeded');
   raise exception 'Duplicate event accepted';
 exception when unique_violation then null; end;
end $$;
rollback;
