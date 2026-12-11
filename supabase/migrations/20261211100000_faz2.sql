-- Faz 2: siparişler, iadeler, buybox, fiyat işleri, kurallar ve uyarılar.
alter table public.stores add column if not exists orders_synced_at timestamptz, add column if not exists buybox_synced_at timestamptz;
alter table public.variants add column if not exists min_price numeric(12,2) check (min_price is null or min_price >= 0);
grant update (min_price) on public.variants to authenticated;

create table public.order_lines (
  store_id uuid not null references public.stores(id) on delete cascade,
  line_key text not null,
  order_number text not null,
  package_id text,
  order_date timestamptz not null,
  status text,
  barcode text not null,
  product_name text,
  qty integer not null default 1,
  gross numeric(12,2) not null default 0,
  seller_discount numeric(12,2) not null default 0,
  revenue numeric(12,2) not null default 0,
  commission numeric(5,2),
  vat_rate numeric(5,2),
  cargo_provider text,
  updated_at timestamptz not null default now(),
  primary key (store_id, line_key)
);
create index on public.order_lines (store_id, order_date desc);
create index on public.order_lines (store_id, barcode);

create table public.claims (
  store_id uuid not null references public.stores(id) on delete cascade,
  item_id text not null,
  claim_id text,
  order_number text,
  claim_date timestamptz not null,
  barcode text,
  product_name text,
  price numeric(12,2),
  reason text,
  reason_code text,
  status text,
  customer_note text,
  updated_at timestamptz not null default now(),
  primary key (store_id, item_id)
);
create index on public.claims (store_id, claim_date desc);

create table public.buybox (
  store_id uuid not null references public.stores(id) on delete cascade,
  barcode text not null,
  buybox_order integer,
  buybox_price numeric(12,2),
  second_price numeric(12,2),
  has_multiple boolean,
  checked_at timestamptz not null default now(),
  primary key (store_id, barcode)
);

create table public.price_jobs (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  actor uuid references auth.users(id),
  batch_id text,
  items jsonb not null,
  status text not null default 'sent',
  result jsonb,
  created_at timestamptz not null default now()
);
create index on public.price_jobs (store_id, created_at desc);

create table public.rules (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  kind text not null check (kind in ('stock_low','buybox_lost','loss','return_spike','question_wait')),
  params jsonb not null default '{}'::jsonb,
  "on" boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.rules (store_id);

create table public.alerts (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  rule_id uuid references public.rules(id) on delete set null,
  kind text not null,
  ref text not null,
  title text not null,
  body text,
  day date not null default current_date,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (store_id, kind, ref, day)
);
create index on public.alerts (store_id, created_at desc);

alter table public.order_lines enable row level security;
alter table public.claims enable row level security;
alter table public.buybox enable row level security;
alter table public.price_jobs enable row level security;
alter table public.rules enable row level security;
alter table public.alerts enable row level security;
create policy "own order_lines" on public.order_lines for select to authenticated using (private.owns_store(store_id));
create policy "own claims" on public.claims for select to authenticated using (private.owns_store(store_id));
create policy "own buybox" on public.buybox for select to authenticated using (private.owns_store(store_id));
create policy "own price_jobs" on public.price_jobs for select to authenticated using (private.owns_store(store_id));
create policy "own rules" on public.rules for all to authenticated using (private.owns_store(store_id)) with check (private.owns_store(store_id));
create policy "own alerts read" on public.alerts for select to authenticated using (private.owns_store(store_id));
create policy "own alerts mark" on public.alerts for update to authenticated using (private.owns_store(store_id)) with check (private.owns_store(store_id));
revoke insert, update, delete on public.order_lines, public.claims, public.buybox, public.price_jobs, public.alerts from anon, authenticated;
grant select on public.order_lines, public.claims, public.buybox, public.price_jobs, public.alerts to authenticated;
grant update (read_at) on public.alerts to authenticated;
