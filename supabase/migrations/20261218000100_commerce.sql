create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
set search_path = public, extensions;

create table profiles (
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'customer' check (role in ('customer','admin')),
  full_name text check (length(full_name) <= 120),
  avatar_url text
);
create table addresses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  user_id uuid not null references profiles on delete cascade,
  recipient text not null, line1 text not null, line2 text, city text not null,
  region text, postal_code text not null, country text not null check(country ~ '^[A-Z]{2}$'),
  phone text, is_default boolean not null default false
);
create unique index one_default_address on addresses(user_id) where is_default;

create table categories (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  name text not null, slug text unique not null, parent_id uuid references categories,
  check (parent_id <> id)
);
create table products (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  category_id uuid not null references categories,
  slug text not null unique, name text not null, description text not null,
  brand text not null default 'Fabrique', published boolean not null default false,
  search_document tsvector generated always as (
    setweight(to_tsvector('english',name),'A') ||
    setweight(to_tsvector('english',brand),'B') ||
    setweight(to_tsvector('english',description),'C')
  ) stored
);
create index products_search on products using gin(search_document);
create index products_trigram on products using gin(name gin_trgm_ops);
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  product_id uuid not null references products on delete cascade,
  size text not null, color text not null, sku text unique not null,
  price integer not null check(price > 0), compare_at_price integer check(compare_at_price > price),
  currency text not null check(currency ~ '^[A-Z]{3}$'),
  stock integer not null default 0 check(stock >= 0),
  unique(product_id,size,color)
);
create table product_images (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  product_id uuid not null references products on delete cascade,
  url text not null check(url ~ '^https://'), alt text not null,
  position integer not null default 0 check(position >= 0), unique(product_id,position)
);
create table collections (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  slug text not null unique, name text not null, description text not null
);
create table collection_products (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  collection_id uuid not null references collections on delete cascade,
  product_id uuid not null references products on delete cascade, unique(collection_id,product_id)
);
create table wishlists (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  user_id uuid not null references profiles on delete cascade,
  product_id uuid not null references products on delete cascade, unique(user_id,product_id)
);
create table carts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  user_id uuid not null unique references profiles on delete cascade
);
create table cart_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  cart_id uuid not null references carts on delete cascade,
  variant_id uuid not null references product_variants on delete cascade,
  quantity integer not null check(quantity between 1 and 99), unique(cart_id,variant_id)
);
create table coupons (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  code text not null unique check(code ~ '^[A-Z0-9_-]{3,40}$'),
  percent_off integer check(percent_off between 1 and 100),
  amount_off integer check(amount_off > 0),
  currency text not null check(currency ~ '^[A-Z]{3}$'),
  minimum integer not null default 0 check(minimum >= 0),
  starts_at timestamptz not null default now(), ends_at timestamptz,
  active boolean not null default true,
  check(num_nonnulls(percent_off,amount_off)=1), check(ends_at > starts_at)
);
create table shipping_methods (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  code text not null unique, name text not null, price integer not null check(price >= 0),
  currency text not null check(currency ~ '^[A-Z]{3}$'),
  min_days integer not null check(min_days >= 0), max_days integer not null check(max_days >= min_days),
  active boolean not null default true
);
create type order_state as enum ('pending','paid','processing','shipped','delivered','cancelled','refunded','return_requested');
create table orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  user_id uuid references profiles, email text not null check(position('@' in email)>1),
  shipping_address jsonb not null check(jsonb_typeof(shipping_address)='object'),
  shipping_method_id uuid not null references shipping_methods,
  coupon_id uuid references coupons,
  status order_state not null default 'pending',
  currency text not null check(currency ~ '^[A-Z]{3}$'),
  subtotal integer not null check(subtotal > 0),
  discount integer not null check(discount between 0 and subtotal),
  shipping integer not null check(shipping >= 0), tax integer not null check(tax >= 0),
  total integer generated always as (subtotal - discount + shipping + tax) stored,
  stock_state text not null default 'untouched' check(stock_state in ('untouched','debited','restored')),
  unique(id,currency)
);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  order_id uuid not null, variant_id uuid not null references product_variants,
  product_name text not null, sku text not null, size text not null, color text not null,
  price integer not null check(price > 0), quantity integer not null check(quantity between 1 and 99),
  currency text not null, foreign key(order_id,currency) references orders(id,currency),
  unique(order_id,variant_id)
);
create table order_status_history (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  order_id uuid not null references orders, status order_state not null
);
create table payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  order_id uuid not null, stripe_payment_intent text not null unique,
  amount integer not null check(amount>0), currency text not null,
  status text not null check(status in ('pending','succeeded','failed','cancelled','partially_refunded','refunded')),
  foreign key(order_id,currency) references orders(id,currency), unique(id,currency)
);
create table refunds (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  payment_id uuid not null, stripe_refund text not null unique,
  amount integer not null check(amount>0), currency text not null, reason text,
  status text not null check(status in ('pending','succeeded','failed','cancelled')),
  foreign key(payment_id,currency) references payments(id,currency)
);
create table reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  product_id uuid not null references products on delete cascade,
  user_id uuid default auth.uid() references profiles on delete set null,
  display_name text not null, rating smallint not null check(rating between 1 and 5),
  body text not null check(length(trim(body)) between 1 and 4000),
  approved boolean not null default false, verified_purchase boolean not null default false,
  unique(product_id,user_id)
);
create table review_helpful_votes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  review_id uuid not null references reviews on delete cascade,
  user_id uuid not null references profiles on delete cascade, unique(review_id,user_id)
);
create table questions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  product_id uuid not null references products on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  body text not null check(length(trim(body)) between 1 and 2000), approved boolean not null default false
);
create table answers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  question_id uuid not null references questions on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  body text not null check(length(trim(body)) between 1 and 2000), approved boolean not null default false
);
create table returns (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  order_item_id uuid not null references order_items, reason text not null check(length(trim(reason)) between 1 and 1000),
  quantity integer not null check(quantity between 1 and 99),
  status text not null default 'requested' check(status in ('requested','approved','rejected','received','refunded'))
);
create unique index one_open_return on returns(order_item_id) where status <> 'rejected';
create table stock_movements (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  variant_id uuid not null references product_variants, order_id uuid references orders,
  delta integer not null check(delta<>0), reason text not null,
  unique(order_id,variant_id,reason)
);
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  actor_id uuid references profiles on delete set null, action text not null, entity text not null,
  entity_id uuid, details jsonb not null default '{}'
);
create table stripe_events (
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  id text primary key, event_type text not null, processed_at timestamptz not null default now()
);
create table newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  email text not null check(position('@' in email)>1), unsubscribed_at timestamptz
);
create unique index newsletter_email on newsletter_subscribers(lower(email));
create index addresses_user_id_idx on addresses(user_id);
create index categories_parent_id_idx on categories(parent_id);
create index products_category_id_idx on products(category_id);
create index collection_products_product_id_idx on collection_products(product_id);
create index wishlists_product_id_idx on wishlists(product_id);
create index cart_items_variant_id_idx on cart_items(variant_id);
create index orders_user_id_idx on orders(user_id);
create index orders_shipping_method_id_idx on orders(shipping_method_id);
create index orders_coupon_id_idx on orders(coupon_id);
create index order_items_variant_id_idx on order_items(variant_id);
create index order_status_history_order_id_idx on order_status_history(order_id);
create index payments_order_id_idx on payments(order_id);
create index refunds_payment_id_idx on refunds(payment_id);
create index reviews_user_id_idx on reviews(user_id);
create index review_helpful_votes_user_id_idx on review_helpful_votes(user_id);
create index questions_product_id_idx on questions(product_id);
create index questions_user_id_idx on questions(user_id);
create index answers_question_id_idx on answers(question_id);
create index answers_user_id_idx on answers(user_id);
create index returns_order_item_id_idx on returns(order_item_id);
create index stock_movements_variant_id_idx on stock_movements(variant_id);
create index audit_logs_actor_id_idx on audit_logs(actor_id);
create index audit_logs_entity_id_idx on audit_logs(entity_id);
create index orders_status_created on orders(status,created_at desc);
create index products_visible on products(category_id, created_at desc) where published;
create index variants_available on product_variants(price) where stock>0;
create index order_history_time on order_status_history(order_id,created_at);
create function private.touch_row() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=clock_timestamp(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles',
    'addresses',
    'categories',
    'products',
    'product_variants',
    'product_images',
    'collections',
    'collection_products',
    'wishlists',
    'carts',
    'cart_items',
    'coupons',
    'shipping_methods',
    'orders',
    'order_items',
    'order_status_history',
    'payments',
    'refunds',
    'reviews',
    'review_helpful_votes',
    'questions',
    'answers',
    'returns',
    'stock_movements',
    'audit_logs',
    'stripe_events',
    'newsletter_subscribers'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to service_role',t);
    execute format('create trigger touch before update on public.%I for each row execute function private.touch_row()',t);
  end loop;
end $$;
reset search_path;
