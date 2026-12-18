create function private.create_profile() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  insert into public.profiles(id,full_name)
  values(new.id,left(new.raw_user_meta_data->>'full_name',120));
  return new;
end $$;
revoke all on function private.create_profile() from public,anon,authenticated;
create trigger profile_on_signup after insert on auth.users
for each row execute function private.create_profile();
insert into public.profiles(id,full_name)
select id,left(raw_user_meta_data->>'full_name',120) from auth.users on conflict do nothing;

create function private.is_admin() returns boolean language sql stable
security definer set search_path='' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin')
$$;
revoke all on function private.is_admin() from public,anon;
grant execute on function private.is_admin() to authenticated;

-- Application admins can inspect all data. Payment, inventory, role and audit
-- mutations use a trusted server path even when the caller is an admin.
create policy admin on profiles for select to authenticated using ((select private.is_admin()));
create policy admin on addresses for select to authenticated using ((select private.is_admin()));
create policy admin on categories for all to authenticated using ((select private.is_admin()));
create policy admin on products for all to authenticated using ((select private.is_admin()));
create policy admin on product_variants for select to authenticated using ((select private.is_admin()));
create policy admin on product_images for all to authenticated using ((select private.is_admin()));
create policy admin on collections for all to authenticated using ((select private.is_admin()));
create policy admin on collection_products for all to authenticated using ((select private.is_admin()));
create policy admin on wishlists for select to authenticated using ((select private.is_admin()));
create policy admin on carts for select to authenticated using ((select private.is_admin()));
create policy admin on cart_items for select to authenticated using ((select private.is_admin()));
create policy admin on coupons for all to authenticated using ((select private.is_admin()));
create policy admin on shipping_methods for all to authenticated using ((select private.is_admin()));
create policy admin on orders for select to authenticated using ((select private.is_admin()));
create policy admin on order_items for select to authenticated using ((select private.is_admin()));
create policy admin on order_status_history for select to authenticated using ((select private.is_admin()));
create policy admin on payments for select to authenticated using ((select private.is_admin()));
create policy admin on refunds for select to authenticated using ((select private.is_admin()));
create policy admin on reviews for select to authenticated using ((select private.is_admin()));
create policy admin on review_helpful_votes for select to authenticated using ((select private.is_admin()));
create policy admin on questions for select to authenticated using ((select private.is_admin()));
create policy admin on answers for select to authenticated using ((select private.is_admin()));
create policy admin on returns for select to authenticated using ((select private.is_admin()));
create policy admin on stock_movements for select to authenticated using ((select private.is_admin()));
create policy admin on audit_logs for select to authenticated using ((select private.is_admin()));
create policy admin on stripe_events for select to authenticated using ((select private.is_admin()));
create policy admin on newsletter_subscribers for select to authenticated using ((select private.is_admin()));
grant insert,update,delete on categories,products,product_images,collections,collection_products,shipping_methods,coupons to authenticated;
grant update(full_name,avatar_url) on profiles to authenticated;
create policy self on profiles for select to authenticated using (id=(select auth.uid()));
create policy edit_own on profiles for update to authenticated using (id=(select auth.uid()));

grant select on categories,products,collections,collection_products,product_images,product_variants,
 shipping_methods,reviews,questions,answers to anon;
create policy browse on categories for select to anon, authenticated using (true);
create policy browse on collections for select to anon, authenticated using (true);
create policy browse on products for select to anon, authenticated using (published);
create policy browse on shipping_methods for select to anon, authenticated using (active);
create policy browse on collection_products for select to anon,authenticated
 using (exists(select 1 from products p where p.id=product_id and p.published));
create policy browse on product_images for select to anon,authenticated
 using (exists(select 1 from products p where p.id=product_id and p.published));
create policy browse on product_variants for select to anon,authenticated
 using (exists(select 1 from products p where p.id=product_id and p.published));

grant insert,update,delete on addresses,carts,cart_items,wishlists to authenticated;
create policy own on addresses for all to authenticated using (user_id=(select auth.uid()));
create policy own on carts for all to authenticated using (user_id=(select auth.uid()));
create policy own on wishlists for all to authenticated using (user_id=(select auth.uid()));
create policy own on cart_items for all to authenticated using (
 exists(select 1 from carts c where c.id=cart_id and c.user_id=(select auth.uid()))
) with check (
 exists(select 1 from carts c where c.id=cart_id and c.user_id=(select auth.uid()))
 and exists(select 1 from product_variants v where v.id=variant_id)
);
create policy own on orders for select to authenticated using(user_id=(select auth.uid()));
create policy own on order_items for select to authenticated using (
 exists(select 1 from orders o where o.id=order_id and o.user_id=(select auth.uid())));
create policy own on payments for select to authenticated using (
 exists(select 1 from orders o where o.id=order_id and o.user_id=(select auth.uid())));
create policy own on order_status_history for select to authenticated using (
 exists(select 1 from orders o where o.id=order_id and o.user_id=(select auth.uid())));
create policy own on refunds for select to authenticated using (
 exists(select 1 from payments p where p.id=payment_id));
create policy own on returns for select to authenticated using (
 exists(select 1 from order_items i where i.id=order_item_id));
grant insert(order_item_id,reason,quantity) on returns to authenticated;
create policy request on returns for insert to authenticated with check (
 exists(select 1 from order_items i join orders o on o.id=i.order_id where i.id=order_item_id
 and o.user_id=(select auth.uid()) and o.status='delivered' and returns.quantity<=i.quantity));
grant update(status) on returns to authenticated;
create policy process on returns for update to authenticated using ((select private.is_admin()));

grant insert(product_id,user_id,body,rating,display_name) on reviews to authenticated;
grant insert(product_id,user_id,body) on questions to authenticated;
grant insert(question_id,user_id,body) on answers to authenticated;
create policy published on reviews for select to anon,authenticated using (approved and exists(select 1 from products p where p.id=product_id and p.published));
create policy own on reviews for select to authenticated using (user_id=(select auth.uid()));
create policy submit on reviews for insert to authenticated with check (user_id=(select auth.uid()) and exists(select 1 from products p where p.id=product_id and p.published));
grant update(approved),delete on reviews to authenticated;
create policy moderate on reviews for update to authenticated using ((select private.is_admin()));
create policy remove on reviews for delete to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy published on questions for select to anon,authenticated using (approved and exists(select 1 from products p where p.id=product_id and p.published));
create policy own on questions for select to authenticated using (user_id=(select auth.uid()));
create policy submit on questions for insert to authenticated with check (user_id=(select auth.uid()) and exists(select 1 from products p where p.id=product_id and p.published));
grant update(approved),delete on questions to authenticated;
create policy moderate on questions for update to authenticated using ((select private.is_admin()));
create policy remove on questions for delete to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy published on answers for select to anon,authenticated using (approved and exists(select 1 from questions q where q.id=question_id and q.approved));
create policy own on answers for select to authenticated using (user_id=(select auth.uid()));
create policy submit on answers for insert to authenticated with check (user_id=(select auth.uid()) and exists(select 1 from questions q where q.id=question_id and q.approved));
grant update(approved),delete on answers to authenticated;
create policy moderate on answers for update to authenticated using ((select private.is_admin()));
create policy remove on answers for delete to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
grant insert(review_id,user_id),delete on review_helpful_votes to authenticated;
create policy own on review_helpful_votes for all to authenticated using(user_id=(select auth.uid()))
with check(user_id=(select auth.uid()) and exists(select 1 from reviews r where r.id=review_id and r.approved));
