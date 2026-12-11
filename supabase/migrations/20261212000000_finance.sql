-- Hakediş kontrolü: Trendyol cari hesap ekstresi kayıtları.
create table public.settlements (
  store_id uuid not null references public.stores(id) on delete cascade,
  tx_id text not null,
  tx_type text not null,
  kind text not null check (kind in ('settlement','other')),
  tx_date timestamptz not null,
  barcode text,
  order_number text,
  package_id text,
  description text,
  debt numeric(14,2) not null default 0,
  credit numeric(14,2) not null default 0,
  commission_rate numeric(6,2),
  commission_amount numeric(14,2),
  seller_revenue numeric(14,2),
  payment_date timestamptz,
  payment_order_id text,
  payment_period integer,
  updated_at timestamptz not null default now(),
  primary key (store_id, tx_id, tx_type)
);
create index on public.settlements (store_id, tx_date desc);
create index on public.settlements (store_id, order_number);
alter table public.settlements enable row level security;
create policy "own settlements" on public.settlements for select to authenticated using (private.owns_store(store_id));
grant select on public.settlements to authenticated;
alter table public.stores add column if not exists finance_synced_at timestamptz;
