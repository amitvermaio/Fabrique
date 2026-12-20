-- Run inside a rollback-only transaction after seeding.
insert into auth.users(id,email,raw_user_meta_data) values ('ac112233-2222-4333-8444-555555555555','staff-refund@example.invalid','{}'),
 ('ac112233-2222-4333-8444-555555555556','buyer-refund@example.invalid','{}');
update profiles set role='admin' where id='ac112233-2222-4333-8444-555555555555';
set local role service_role;
do $$ declare oid uuid; v product_variants; k uuid; pid uuid; begin
 select * into strict v from product_variants where sku='FAB-001-M';
 for i in 1..2 loop
 oid:=place_order('ac112233-2222-4333-8444-555555555556','buyer-refund@example.invalid',
 '{"recipient":"Test","line1":"Road","city":"Delhi","postal_code":"110001","country":"IN"}',
 (select id from shipping_methods where code='standard'),jsonb_build_array(jsonb_build_object('variant_id',v.id,'quantity',1)));
 insert into checkout_attempts(order_id,expires_at,session_id,intent_id,from_cart)
 values(oid,now(),'cs_test_refund_'||i,'pi_refund_'||i,false) returning attempt_key into k;
 update orders set status='paid' where id=oid;
 perform decrement_stock(oid);
 insert into payments(order_id,stripe_payment_intent,amount,currency,status)
 select id,'pi_refund_'||i,total,currency,'succeeded' from orders where id=oid returning id into pid;
 perform set_config('fixture.pid'||i,pid::text,true);
 perform set_config('fixture.base'||i,jsonb_build_object('order',oid,'key',k,'intent','pi_refund_'||i,'type','charge.refunded',
 'amount',(select total from orders where id=oid),'currency','INR')::text,true);
 perform record_payment_check(pid,'{"status":"succeeded","amount":249900,"currency":"INR","refunded":0,"checked_at":"2026-12-20T00:00:00Z"}');
 end loop;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='ac112233-2222-4333-8444-555555555555';
do $$ declare pid uuid:=current_setting('fixture.pid1')::uuid; total integer; begin
 perform payment_audit('payments.view');
 perform payment_summary(now()-interval '1 day',now()+interval '1 day');
 select amount into strict total from admin_payments where id=pid;
 perform reserve_refund(gen_random_uuid(),pid,100,total,'duplicate',false);
 begin
 perform reserve_refund(gen_random_uuid(),pid,100,total,'duplicate',false);
 raise exception 'Double reservation';
 exception when unique_violation then null; end;
end $$;
set local role service_role;
do $$ declare payload jsonb:=current_setting('fixture.base1')::jsonb; rid uuid; begin
 select id into strict rid from refund_requests where payment_id=current_setting('fixture.pid1')::uuid;
 payload:=payload||jsonb_build_object('event','evt_refund_one','refunds',jsonb_build_array(jsonb_build_object('id','re_test_one','amount',100,'status','succeeded','request_id',rid)));
 perform apply_refund_event(payload);
 perform apply_refund_event(payload);
 perform apply_refund_event(payload||'{"event":"evt_refund_second"}'::jsonb);
 if (select count(*) from refunds where stripe_refund='re_test_one')<>1 or (select state from refund_requests where id=rid)<>'succeeded'
 or (select status from payments where id=current_setting('fixture.pid1')::uuid)<>'partially_refunded'
 then raise exception 'Partial failed'; end if;
end $$;
set local role authenticated;
do $$ declare pid uuid; balance integer; begin
 for i in 1..2 loop
 pid:=current_setting('fixture.pid'||i)::uuid;
 select amount-refunded into strict balance from admin_payments where id=pid;
 perform reserve_refund(gen_random_uuid(),pid,balance,balance,'requested_by_customer',i=2);
 end loop;
end $$;
set local role service_role;
do $$ declare payload jsonb; req refund_requests; oid uuid; begin
 for i in 1..2 loop
 payload:=current_setting('fixture.base'||i)::jsonb;
 oid:=(payload->>'order')::uuid;
 select * into strict req from refund_requests where payment_id=current_setting('fixture.pid'||i)::uuid and state='reserved';
 perform apply_refund_event(payload||jsonb_build_object('event','evt_final_'||i,'refunds',jsonb_build_array(jsonb_build_object('id','re_final_'||i,'amount',req.amount,'status','succeeded','request_id',req.id))));
 if (select stock_state from orders where id=oid)<>(case when i=1 then 'debited' else 'restored' end)
 or (select status from orders where id=oid)<>'refunded'
 or (select count(*) from claim_refund_mail(oid))<>3-i or exists(select from claim_refund_mail(oid))
 then raise exception 'Stock or delivery %',i; end if;
 end loop;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='ac112233-2222-4333-8444-555555555556';
do $$begin
 if exists(select from refunds) or exists(select from refund_requests) or exists(select from payment_checks) or exists(select from refund_mail)
 or exists(select from admin_payments) or receipt_refunded((current_setting('fixture.base1')::jsonb->>'order')::uuid)=0
 then raise exception 'Privacy'; end if;
 begin
 perform reserve_refund(gen_random_uuid(),current_setting('fixture.pid1')::uuid,1,1,'fraudulent',false);
 raise exception 'Customer refund';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
