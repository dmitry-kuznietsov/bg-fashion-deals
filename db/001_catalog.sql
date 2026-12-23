-- Private, local catalogue. Only its owner runs the importer and reads the view.
create schema if not exists dealhub;
revoke all on schema dealhub from public;

create table if not exists dealhub.stores (
  name text primary key,
  homepage text not null check (homepage like 'https://%')
);

create table if not exists dealhub.brands (
  key text primary key,
  name text not null
);

create table if not exists dealhub.products (
  id text primary key,
  store text not null references dealhub.stores(name),
  external_id text not null,
  brand_key text not null references dealhub.brands(key),
  model text not null,
  category text not null,
  gender text not null check (gender in ('men', 'women', 'unisex')),
  color text not null,
  image text not null,
  gallery text[],
  price_cents integer not null check (price_cents > 0),
  old_price_cents integer not null check (old_price_cents >= price_cents),
  currency text not null default 'EUR' check (currency = 'EUR'),
  position integer not null,
  listed boolean not null default true,
  added_at timestamptz not null default now(),
  checked_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (store, external_id)
);

create table if not exists dealhub.product_variants (
  product_id text not null references dealhub.products(id) on delete cascade,
  size text not null,
  available boolean not null,
  position integer not null,
  primary key (product_id, size)
);

create table if not exists dealhub.price_history (
  id bigint generated always as identity primary key,
  product_id text not null references dealhub.products(id),
  price_cents integer not null,
  old_price_cents integer not null,
  observed_at timestamptz not null default now()
);
create index if not exists history_by_product on dealhub.price_history (product_id, observed_at desc);

create table if not exists dealhub.scraper_logs (
  id bigint generated always as identity primary key,
  source text not null,
  imported integer not null default 0,
  error_code text,
  finished_at timestamptz not null default clock_timestamp()
);

create or replace function dealhub.record_price() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  if tg_op = 'INSERT' or new.price_cents <> old.price_cents
      or new.old_price_cents <> old.old_price_cents then
    insert into dealhub.price_history (product_id, price_cents, old_price_cents)
    values (new.id, new.price_cents, new.old_price_cents);
  end if;
  return new;
end;
$$;

create or replace trigger price_observed after insert or update of price_cents, old_price_cents
on dealhub.products for each row execute function dealhub.record_price();

create or replace view dealhub.catalog as
select p.id, p.store, b.name as brand, p.model, p.category, p.gender, p.color,
  p.image, p.gallery, p.price_cents, p.old_price_cents, p.checked_at,
  v.sizes, v.sold_out, p.added_at, p.position
from dealhub.products p
join dealhub.brands b on b.key = p.brand_key
cross join lateral (
  select array_agg(size order by position) filter (where available) as sizes,
    array_agg(size order by position) filter (where not available) as sold_out
  from dealhub.product_variants where product_id = p.id
) v
where p.listed and p.price_cents < p.old_price_cents and v.sizes is not null
  and (p.expires_at is null or p.expires_at > now());

alter table dealhub.stores enable row level security;
alter table dealhub.brands enable row level security;
alter table dealhub.products enable row level security;
alter table dealhub.product_variants enable row level security;
alter table dealhub.price_history enable row level security;
alter table dealhub.scraper_logs enable row level security;
revoke all on all tables in schema dealhub from public;
revoke all on all functions in schema dealhub from public;
