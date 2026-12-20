-- Run inside a rollback-only transaction after seeding.
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
 ('ad112233-2222-4333-8444-555555555555','owner@example.invalid',now(),'{}'),
 ('ad112233-2222-4333-8444-555555555556','customer@example.invalid',now(),'{}');
update profiles set role='admin' where id='ad112233-2222-4333-8444-555555555555';
set local role service_role;
do $$
declare
 v product_variants; oid uuid; seq integer;
begin
 select * into strict v from product_variants where sku='FAB-001-M';
 perform set_config('fixture.stock',v.stock::text,true);
 for seq in 1..3 loop
 oid:=place_order(case when seq=1 then 'ad112233-2222-4333-8444-555555555556'::uuid end,'owner-order-fixture@example.invalid',
 '{"recipient":"Owner fixture","line1":"Street","city":"Delhi","postal_code":"110001","country":"IN"}',
 (select id from shipping_methods where code='standard'),jsonb_build_array(jsonb_build_object('variant_id',v.id,'quantity',1)));
 insert into checkout_attempts(order_id,expires_at,from_cart) values(oid,now(),true);
 update orders set status='paid' where id=oid;
 perform decrement_stock(oid);
 insert into payments(order_id,stripe_payment_intent,amount,currency,status) values(oid,'pi_owner_fixture_'||seq,249900,'INR','succeeded');
 perform set_config('fixture.oid'||seq,oid::text,true);
 end loop;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='ad112233-2222-4333-8444-555555555556';
do $$begin
 begin
 perform admin_metrics(7);
 raise exception 'Dashboard exposed';
 exception when insufficient_privilege then null; end;
 begin
 perform admin_change_orders(array[current_setting('fixture.oid1')::uuid],'processing','{}');
 raise exception 'Customer mutation';
 exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='ad112233-2222-4333-8444-555555555555';
do $$
declare
 a uuid:=current_setting('fixture.oid1')::uuid;
 b uuid:=current_setting('fixture.oid2')::uuid;
 c uuid:=current_setting('fixture.oid3')::uuid;
begin
 perform admin_read('orders.view');
 if (select count(*) from admin_order_rows('{"q":"Owner fixture","status":"paid","payment":"succeeded","min":249900,"max":249900}'))<>3
 or jsonb_array_length(admin_metrics(30)->'daily')<>30 or (admin_metrics(7)->>'converted')::int<3
 then raise exception 'Dashboard or filters'; end if;
 perform admin_change_orders(array[a,b],'processing','{}');
 begin
 perform admin_change_orders(array[a,c],'shipped','{}');
 raise exception 'No tracking';
 exception when raise_exception then if sqlerrm<>'Tracking required' and sqlerrm<>'Invalid transition' then raise; end if; end;
 perform admin_change_orders(array[a],'note','{"note":"staff only"}');
 perform admin_change_orders(array[a],'tracking','{"tracking":"TEST1","url":"https://example.invalid/parcel"}');
 perform admin_change_orders(array[b],'tracking','{"tracking":"TEST2"}');
 perform admin_change_orders(array[a,b],'shipped','{}');
 perform admin_change_orders(array[a],'delivered','{}');
 perform admin_change_orders(array[c],'cancelled','{}');
 begin
 perform admin_change_orders(array[c],'cancelled','{}');
 raise exception 'Duplicate cancel';
 exception when raise_exception then if sqlerrm<>'Invalid transition' then raise; end if; end;
 if (select stock from product_variants where sku='FAB-001-M')<>current_setting('fixture.stock')::int-2
 or (select count(*) from audit_logs where entity_id in (a,b,c) and actor_id=auth.uid())<>9
 or (select count(*) from order_notes where order_id=a)<>1 then raise exception 'Stock, audit or notes mismatch'; end if;
end $$;
set local request.jwt.claim.sub='ad112233-2222-4333-8444-555555555556';
do $$begin
 if exists(select from order_notes) then raise exception 'Staff note exposed'; end if;
end $$;
set local role service_role;
do $$begin
 if (select count(*) from claim_updates(array[current_setting('fixture.oid1')::uuid,current_setting('fixture.oid2')::uuid]))<>2
 then raise exception 'Shipment lease mismatch'; end if;
end $$;
reset role;
