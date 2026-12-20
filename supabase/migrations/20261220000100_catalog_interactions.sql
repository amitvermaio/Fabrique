-- Moderated private uploads. Only the server can attach an object or issue access.
alter table public.reviews add column photo_path text unique
  check(photo_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('fabrique-reviews','fabrique-reviews',false,1048576,array['image/webp']);

create function private.verify_purchase() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  new.verified_purchase := exists(
    select 1 from public.orders o
    join public.order_items i on i.order_id=o.id
    join public.product_variants v on v.id=i.variant_id
    where o.user_id=new.user_id and v.product_id=new.product_id
      and o.status in ('paid','processing','shipped','delivered')
  );
  return new;
end $$;
revoke all on function private.verify_purchase() from public,anon,authenticated;
create trigger verify_review before insert or update of product_id,user_id,approved on public.reviews
for each row execute function private.verify_purchase();

create function public.review_vote_counts(product uuid)
returns table(review_id uuid, votes bigint) language sql stable security definer set search_path='' as $$
  select r.id,count(v.id) from public.reviews r
  join public.products p on p.id=r.product_id
  left join public.review_helpful_votes v on v.review_id=r.id
  where r.product_id=product and r.approved and p.published group by r.id
$$;
revoke all on function public.review_vote_counts(uuid) from public;
grant execute on function public.review_vote_counts(uuid) to anon,authenticated,service_role;

-- Preserve search_products for existing consumers. Word similarity also handles short typos.
create function public.catalog_matches(term text)
returns table(product_id uuid, title text, slug text)
language sql stable security invoker set search_path=public,extensions,pg_temp as $$
  with input as (select lower(trim(term)) q,websearch_to_tsquery('english',term) query)
  select p.id,p.name,p.slug from public.products p cross join input
  where p.published and length(q) between 2 and 100 and (
    p.search_document @@ query or strpos(lower(p.name),q)>0 or
    (length(q)>=3 and (p.name % q or word_similarity(q,lower(p.name))>=0.45))
  )
  order by (lower(p.name)=q) desc, starts_with(lower(p.name),q) desc,
    (strpos(lower(p.name),q)>0) desc, ts_rank(p.search_document,query) desc,
    word_similarity(q,lower(p.name)) desc,p.slug
$$;
grant execute on function public.catalog_matches(text) to anon,authenticated,service_role;
create index reviews_published_date on public.reviews(product_id,created_at desc) where approved;
create index questions_published_date on public.questions(product_id,created_at desc) where approved;
create index answers_published_date on public.answers(question_id,created_at) where approved;
