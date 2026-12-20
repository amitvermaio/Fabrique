-- Run in a transaction after seeding. Roll it back afterwards.
insert into auth.users(id,raw_user_meta_data) values('aaabbbcc-1111-4111-8111-111111111111','{}');
set local role authenticated;
set local request.jwt.claim.sub='aaabbbcc-1111-4111-8111-111111111111';
insert into reviews(product_id,user_id,body,rating,display_name)
select id,auth.uid(),'Test review',5,'Fixture' from products where slug='coastal-trench-coat';
insert into review_helpful_votes(review_id,user_id)
select id,auth.uid() from reviews where approved and product_id=(select id from products where slug='coastal-trench-coat') limit 1;
do $$begin
 if not exists(select 1 from reviews where user_id=auth.uid() and not verified_purchase and not approved) then raise exception 'Review must be pending'; end if;
 if has_column_privilege('authenticated','reviews','photo_path','UPDATE') then raise exception 'Unsafe attachment grant'; end if;
end$$;
set local role anon;
do $$begin
 if not exists(select 1 from catalog_matches('tren') where slug='coastal-trench-coat') or
 not exists(select 1 from catalog_matches('oxfrd') where slug='oxford-cotton-shirt') then raise exception 'Match failure'; end if;
 if not exists(select 1 from review_vote_counts((select id from products where slug='coastal-trench-coat')) where votes>=1) then raise exception 'Vote count failure'; end if;
 if exists(select 1 from reviews where not approved) then raise exception 'Unmoderated review exposed'; end if;
end$$;
reset role;
