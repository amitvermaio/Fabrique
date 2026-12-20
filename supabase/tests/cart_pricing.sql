-- Run after seeding inside a transaction and roll back.
insert into auth.users(id,raw_user_meta_data) values ('aaaabbbb-1111-4111-8111-111111111111','{}');
set local role service_role;
do $$
declare
 uid uuid:='aaaabbbb-1111-4111-8111-111111111111';
 token uuid:=gen_random_uuid();
 v product_variants;
 snapshot jsonb;
 addr jsonb:='{"recipient":"Test","city":"Pune","country":"IN","line1":"Street","postal_code":"411001"}';
 lines jsonb;
 method uuid;
 oid uuid;
begin
 if has_function_privilege('authenticated','public.read_shopping(uuid,uuid)','execute')
 then raise exception 'Unsafe cart read'; end if;
 select * into strict v from product_variants where sku='FAB-001-M';
 snapshot:=read_shopping(uid,token)||jsonb_build_object('quantities',jsonb_build_object(v.id,2),'saved',jsonb_build_array(v.product_id));
 if not write_shopping(uid,0,token,snapshot) then raise exception 'Merge failed'; end if;
 if write_shopping(uid,1,token,snapshot) or write_shopping(uid,0,null,snapshot) then raise exception 'Duplicate merge or stale write'; end if;
 snapshot:=read_shopping(uid,token);
 if not (snapshot->>'merged')::boolean or snapshot->'quantities'->>v.id::text <> '2'
 or not (snapshot->'saved' ? v.product_id::text) then raise exception 'Snapshot mismatch'; end if;
 lines:=jsonb_build_array(jsonb_build_object('variant_id',v.id,'quantity',2));
 select id into strict method from shipping_methods where code='standard';
 oid:=place_order(uid,'fixture@example.invalid',addr,method,lines,'WELCOME10');
 if (select total from orders where id=oid)<>469800 then raise exception 'Cap or free shipping mismatch'; end if;
 begin
 perform place_order(uid,'fixture@example.invalid',addr,method,lines,'WELCOME10');
 raise exception 'Duplicate coupon';
 exception when raise_exception then if sqlerrm<>'Coupon usage limit reached' then raise; end if; end;
 oid:=place_order(uid,'fixture@example.invalid',addr,(select id from shipping_methods where code='express'),lines,'FLAT200');
 if (select total from orders where id=oid)<>499700 then raise exception 'Express mismatch'; end if;
 update coupons set usage_limit=1 where code='FLAT200';
 begin
 perform place_order(null,'second@example.invalid',addr,method,lines,'FLAT200');
 raise exception 'Global limit bypass';
 exception when raise_exception then if sqlerrm<>'Coupon usage limit reached' then raise; end if; end;
 update product_variants set price=210000 where id=v.id;
 lines:=jsonb_build_array(jsonb_build_object('variant_id',v.id,'quantity',1));
 update coupons set per_customer_limit=2 where code='WELCOME10';
 oid:=place_order(uid,'fixture@example.invalid',addr,method,lines,'WELCOME10');
 if (select shipping from orders where id=oid)<>9900 then raise exception 'Threshold must be after discounts'; end if;
 begin
 update coupons set percent_off=71 where code='WELCOME10';
 raise exception 'Percentage cap bypass';
 exception when check_violation then null; end;
end $$;
reset role;
update profiles set role='admin' where id='aaaabbbb-1111-4111-8111-111111111111';
set local role authenticated;
set local request.jwt.claim.sub='aaaabbbb-1111-4111-8111-111111111111';
update shipping_methods set price=12000 where code='standard';
do $$begin
 if not exists(select from shipping_methods where code='standard' and price=12000)
 or not exists(select from audit_logs where actor_id=auth.uid() and entity='shipping_methods')
 then raise exception 'Missing admin edit or audit'; end if;
end $$;
reset role;
