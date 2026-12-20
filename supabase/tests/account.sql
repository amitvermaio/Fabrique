-- Run in a transaction after seeding, then roll back.
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
 ('ac112233-2222-4333-8444-555555555555','account-fixture@example.invalid',now(),'{}'),
 ('ac112233-2222-4333-8444-555555555556',null,null,'{}');
set local role service_role;
do $$
declare
 uid uuid:='ac112233-2222-4333-8444-555555555555';
 v product_variants; oid uuid; iid uuid;
begin
 select * into strict v from product_variants where sku='FAB-001-M';
 oid:=place_order(uid,'account-fixture@example.invalid','{"recipient":"Fixture","line1":"Road","city":"Delhi","postal_code":"110001","country":"IN"}',
 (select id from shipping_methods where code='standard'),jsonb_build_array(jsonb_build_object('variant_id',v.id,'quantity',1)));
 select id into iid from order_items where order_id=oid;
 begin
 perform request_returns(uid,oid,jsonb_build_array(jsonb_build_object('id',iid,'quantity',1)),'Wrong fit','return','{}');
 raise exception 'Early return';
 exception when raise_exception then if sqlerrm<>'Ineligible request' then raise; end if; end;
 update orders set status='delivered',tracking_number='TEST',tracking_url='https://example.invalid/parcel' where id=oid;
 begin
 perform request_returns(uid,oid,jsonb_build_array(jsonb_build_object('id',iid,'quantity',2)),'Wrong fit','return','{}');
 raise exception 'Oversized return';
 exception when raise_exception then if sqlerrm<>'Invalid item' then raise; end if; end;
 perform request_returns(uid,oid,jsonb_build_array(jsonb_build_object('id',iid,'quantity',1)),'Wrong fit','refund',array[uid::text||'/'||gen_random_uuid()::text||'.webp']);
 update returns set status='approved' where order_item_id=iid;
 update product_variants set stock=0 where id=v.id;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='ac112233-2222-4333-8444-555555555555';
insert into addresses(user_id,recipient,line1,city,country,postal_code) values(auth.uid(),'Test','Road','Delhi','IN','110001');
select default_address((select id from addresses where user_id=auth.uid()));
select subscribe_stock((select id from product_variants where sku='FAB-001-M'));
select subscribe_stock((select id from product_variants where sku='FAB-001-M'));
update profiles set stock_alerts=false where id=auth.uid();
do $$begin
 if (select count(*) from stock_subscriptions)<>1 or not exists(select from addresses where is_default)
 or not exists(select from returns where status='approved') or has_function_privilege('authenticated','public.claim_account_mail()','execute')
 then raise exception 'Owner access or grants'; end if;
end $$;
set local request.jwt.claim.sub='ac112233-2222-4333-8444-555555555556';
do $$begin
 if exists(select from stock_subscriptions) or exists(select from account_notifications) or exists(select from returns)
 then raise exception 'Privacy failure'; end if;
end $$;
set local role service_role;
update product_variants set stock=2 where sku='FAB-001-M';
do $$begin
 if (select count(*) from account_notifications where user_id='ac112233-2222-4333-8444-555555555555')<>3 then raise exception 'Missing notification'; end if;
 if (select count(*) from claim_account_mail() where recipient='account-fixture@example.invalid')<>2 then raise exception 'Preference mismatch'; end if;
 if exists(select from claim_account_mail() where recipient='account-fixture@example.invalid') then raise exception 'Duplicate lease'; end if;
end $$;
reset role;
