-- Run in a rollback-only session on a seeded database.
insert into auth.users(id,email,raw_user_meta_data) values
 ('ad112233-2222-4333-8444-555555555555','management@example.invalid','{}'),
 ('ad112233-2222-4333-8444-555555555556','buyer@example.invalid','{}');
update profiles set role='admin' where id='ad112233-2222-4333-8444-555555555555';
set local role authenticated;
set local request.jwt.claim.sub='ad112233-2222-4333-8444-555555555556';
do $$begin
 begin perform save_catalog('[]'); raise exception 'Unauthorized';
 exception when insufficient_privilege then null; end;
 begin perform manage_store('settings','{}'); raise exception 'Unauthorized';
 exception when insufficient_privilege then null; end;
 if exists(select from store_settings) then raise exception 'Settings leaked'; end if;
end $$;
set local request.jwt.claim.sub='ad112233-2222-4333-8444-555555555555';
do $$declare pid uuid; v product_variants; payload jsonb; buyer uuid:='ad112233-2222-4333-8444-555555555556'; q uuid;
begin
 perform manage_store('view','{"section":"inventory"}');
 perform manage_store('settings','{"name":"Fixture","currency":"INR","tax_bps":500}');
 perform manage_store('block',jsonb_build_object('id',buyer,'blocked',true));
 if not exists(select from staff_customers() where id=buyer and blocked) then raise exception 'Block failed'; end if;
 perform manage_store('block',jsonb_build_object('id',buyer,'blocked',false));
 payload:=jsonb_build_object('name','Sample','description','Test','brand','Demo','slug','admin-fixture','state','published',
 'category',(select id from categories limit 1),'images',jsonb_build_array('https://example.invalid/one'),
 'variants','[{"size":"S","sku":"FIXTURE-NEW","color":"Navy","price":10000,"stock":4,"threshold":2}]'::jsonb);
 pid:=save_catalog(jsonb_build_array(payload));
 select * into strict v from product_variants where product_id=pid;
 perform manage_store('inventory',jsonb_build_object('id',v.id,'version',v.updated_at,'stock',1,'threshold',3,'reason','Fixture count'));
 if (select sum(delta) from stock_movements where variant_id=v.id)<>1 then raise exception 'Movement mismatch'; end if;
 insert into questions(product_id,user_id,body) values(pid,auth.uid(),'Fixture') returning id into q;
 perform manage_store('moderate',jsonb_build_object('table','questions','id',q,'approved',true));
 if not exists(select from questions where id=q and approved) then raise exception 'Moderation'; end if;
 perform set_config('fixture.pid',pid::text,true);
end $$;
set local role service_role;
do $$ declare oid uuid; vid uuid; rid uuid; pay uuid; begin
 select id into strict vid from product_variants where sku='FIXTURE-NEW';
 oid:=place_order('ad112233-2222-4333-8444-555555555556','buyer@example.invalid','{"recipient":"Test","line1":"Road","city":"Delhi","postal_code":"110001","country":"IN"}',
 (select id from shipping_methods where code='standard'),jsonb_build_array(jsonb_build_object('variant_id',vid,'quantity',1)));
 if (select included_tax from orders where id=oid)<>476 then raise exception 'Tax snapshot'; end if;
 insert into checkout_attempts(order_id,expires_at,from_cart) values(oid,now(),true);
 perform set_config('fixture.oid',oid::text,true);
end $$;
set local role authenticated;
do $$declare v product_variants; begin
 select * into strict v from product_variants where sku='FIXTURE-NEW';
 begin
 perform manage_store('inventory',jsonb_build_object('id',v.id,'version',v.updated_at,'stock',0,'threshold',3,'reason','Fixture count'));
 raise exception 'Reservation ignored';
 exception when raise_exception then if sqlerrm<>'Stock reserved' then raise; end if; end;
end $$;
set local role service_role;
do $$ declare oid uuid:=current_setting('fixture.oid')::uuid; rid uuid; pay uuid; begin
 update orders set status='delivered' where id=oid;
 insert into payments(order_id,stripe_payment_intent,amount,currency,status) select oid,'pi_management',total,'INR','succeeded' from orders where id=oid returning id into pay;
 insert into returns(order_item_id,reason,quantity) select id,'Wrong size',1 from order_items where order_id=oid returning id into rid;
 perform set_config('fixture.rid',rid::text,true);
 perform set_config('fixture.pay',pay::text,true);
end $$;
set local role authenticated;
do $$ declare rid uuid:=current_setting('fixture.rid')::uuid; pay uuid:=current_setting('fixture.pay')::uuid; begin
 perform manage_store('return',jsonb_build_object('id',rid,'status','approved'));
 perform reserve_return_refund(rid,gen_random_uuid(),pay,100,(select amount from payments where id=pay),'requested_by_customer',false);
 perform manage_store('archive',jsonb_build_object('id',current_setting('fixture.pid'),'version',(select updated_at from products where id=current_setting('fixture.pid')::uuid)));
end $$;
set local role service_role;
update refund_requests set state='succeeded' where return_id=current_setting('fixture.rid')::uuid;
do $$begin
 if (select status from returns where id=current_setting('fixture.rid')::uuid)<>'refunded' then raise exception 'Return not settled'; end if;
end $$;
reset role;
