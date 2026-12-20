-- Seed first, run inside BEGIN, then ROLLBACK.
insert into auth.users(id,raw_user_meta_data) values('ab112233-2222-4333-8444-555555555555','{}');
set local role service_role;
do $$
declare
 uid uuid:='ab112233-2222-4333-8444-555555555555';
 v product_variants;
 body jsonb;
 oid uuid;
 other uuid;
 msg jsonb;
begin
 if has_function_privilege('anon','public.process_stripe_event(jsonb)','execute')
 or has_function_privilege('authenticated','public.reserve_checkout(jsonb)','execute') then raise exception 'Unsafe grants'; end if;
 select * into strict v from product_variants where sku='FAB-001-M';
 update product_variants set stock=1 where id=v.id;
 perform write_shopping(uid,0,gen_random_uuid(),jsonb_build_object('method','standard','later','{}'::jsonb,'saved','[]'::jsonb,'quantities',jsonb_build_object(v.id,1)));
 body:=jsonb_build_object('method','standard','expected',249900,'from_cart',true,'owner',uid,'email','test@example.invalid',
 'address','{"recipient":"Demo","line1":"Street","city":"Delhi","postal_code":"110001","country":"IN"}'::jsonb,
 'lines',jsonb_build_array(jsonb_build_object('variant_id',v.id,'quantity',1)));
 oid:=reserve_checkout(body);
 begin
 perform reserve_checkout(body);
 raise exception 'Oversold';
 exception when raise_exception then if sqlerrm<>'Not enough unreserved stock' then raise; end if; end;
 update checkout_attempts set session_id='cs_test_first' where order_id=oid;
 perform process_stripe_event(jsonb_build_object('event','evt_expire','type','checkout.session.expired','kind','expired',
 'order',oid,'key',(select attempt_key from checkout_attempts where order_id=oid),'session','cs_test_first'));
 if (select status from orders where id=oid)<>'cancelled' then raise exception 'Expiry failed'; end if;
 oid:=reserve_checkout(body);
 update checkout_attempts set session_id='cs_test_second' where order_id=oid;
 msg:=jsonb_build_object('event','evt_ok','type','payment_intent.succeeded','order',oid,'kind','paid','amount',249900,'currency','inr',
 'key',(select attempt_key from checkout_attempts where order_id=oid),'intent','pi_test_01');
 perform process_stripe_event(msg||'{"event":"evt_failed","type":"payment_intent.payment_failed","kind":"failed"}');
 if (select stock from product_variants where id=v.id)<>1 then raise exception 'Early debit'; end if;
 begin
 perform process_stripe_event(msg||'{"amount":1}');
 raise exception 'Bad amount accepted';
 exception when raise_exception then if sqlerrm<>'Payment mismatch' then raise; end if; end;
 perform process_stripe_event(msg);
 perform process_stripe_event(msg);
 perform process_stripe_event(msg||'{"event":"evt_second","type":"checkout.session.completed","session":"cs_test_second"}');
 if (select stock from product_variants where id=v.id)<>0 or (select count(*) from order_status_history where order_id=oid)<>2
 or (select status from payments where order_id=oid)<>'succeeded' or (read_shopping(uid,gen_random_uuid())->'quantities')<>'{}'::jsonb
 or not claim_confirmation(oid) then raise exception 'Fulfillment mismatch'; end if;
 if claim_confirmation(oid) then raise exception 'Duplicate email'; end if;
 perform process_stripe_event(msg||'{"event":"evt_partial","type":"charge.refunded","kind":"refund","refunded":900,"refunds":[{"id":"re_one","amount":900}]}');
 if (select stock from product_variants where id=v.id)<>0 then raise exception 'Partial restoration'; end if;
 perform process_stripe_event(msg||'{"event":"evt_full","type":"charge.refunded","kind":"refund","refunded":249900,"refunds":[{"id":"re_one","amount":900},{"id":"re_two","amount":249000}]}');
 if (select stock from product_variants where id=v.id)<>1 or (select status from orders where id=oid)<>'refunded' then raise exception 'Reversal failed'; end if;
 other:=reserve_checkout(body-'owner');
 perform abort_checkout(other);
 if (select status from orders where id=other)<>'cancelled' then raise exception 'Abort failed'; end if;
end $$;
reset role;
