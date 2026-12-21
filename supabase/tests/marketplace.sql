-- Run inside BEGIN / ROLLBACK against a seeded test project.
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
 ('ad112233-2222-4333-8444-555555555556','cart-fixture@example.invalid',now(),'{}');
insert into carts(user_id,updated_at) values('ad112233-2222-4333-8444-555555555556',now()-interval '3 hours');
insert into cart_items(cart_id,variant_id,quantity) select c.id,v.id,1 from carts c cross join product_variants v
 where c.user_id='ad112233-2222-4333-8444-555555555556' and v.sku='FAB-001-M';
set local role authenticated;
set local request.jwt.claim.sub='ad112233-2222-4333-8444-555555555556';
do $$begin
 begin perform claim_market_mail();raise exception 'Queue accessible';exception when insufficient_privilege then null;end;
 begin perform contact_inbox();raise exception 'Inbox accessible';exception when insufficient_privilege then null;end;
end $$;
set local role service_role;
do $$ declare a product_variants;b product_variants;oid uuid;begin
 select * into strict a from product_variants where sku='FAB-001-M';
 select * into strict b from product_variants where product_id<>a.product_id and stock>0 limit 1;
 insert into newsletter_subscribers(email) values('subscriber-fixture@example.invalid');
 oid:=place_order(null,'guest-fixture@example.invalid','{"recipient":"Test","line1":"Street","city":"Delhi","postal_code":"110001","country":"IN"}',
 (select id from shipping_methods where code='standard'),jsonb_build_array(jsonb_build_object('variant_id',a.id,'quantity',1),jsonb_build_object('variant_id',b.id,'quantity',1)));
 update orders set status='paid' where id=oid;
 insert into payments(order_id,stripe_payment_intent,amount,currency,status) select id,'pi_market_fixture',total,currency,'succeeded' from orders where id=oid;
 update orders set status='processing' where id=oid;
 if not exists(select from purchase_pairs(a.product_id) where product_id=b.product_id and together>0) then raise exception 'Pair missing';end if;
 if (select count(*) from claim_market_mail() where recipient like '%-fixture@example.invalid')<>2 then raise exception 'Wrong guest, welcome or opt-in'; end if;
 update profiles set cart_alerts=true where id='ad112233-2222-4333-8444-555555555556';
 if (select count(*) from claim_market_mail() where recipient='cart-fixture@example.invalid')<>1 then raise exception 'Missing reminder';end if;
 if exists(select from claim_market_mail() where recipient like '%-fixture@example.invalid') then raise exception 'Duplicate send'; end if;
end $$;
reset role;
