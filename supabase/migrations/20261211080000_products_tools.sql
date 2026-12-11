-- Faz 1b: Trendyol ürünleri (varyant bazında), satıcının girdiği maliyetler ve AI araç kullanım sınırı.

alter table public.products
  add column if not exists brand text,
  add column if not exists category text,
  add column if not exists image text;

alter table public.stores add column if not exists products_synced_at timestamptz;

create table public.variants (
  store_id uuid not null references public.stores(id) on delete cascade,
  barcode text not null,
  content_id text not null,
  title text not null,
  attrs jsonb not null default '[]'::jsonb,
  sale_price numeric(12,2),
  list_price numeric(12,2),
  stock integer,
  commission numeric(5,2),
  vat_rate numeric(5,2),
  on_sale boolean,
  product_url text,
  image text,
  -- satıcının girdiği alanlar (senkron bunlara dokunmaz)
  cost numeric(12,2) check (cost is null or cost >= 0),
  cargo_cost numeric(12,2) check (cargo_cost is null or cargo_cost >= 0),
  other_cost numeric(12,2) check (other_cost is null or other_cost >= 0),
  updated_at timestamptz not null default now(),
  primary key (store_id, barcode)
);
create index on public.variants (store_id, content_id);
alter table public.variants enable row level security;
create policy "own variants read" on public.variants for select to authenticated using (private.owns_store(store_id));
create policy "own variants cost" on public.variants for update to authenticated
  using (private.owns_store(store_id)) with check (private.owns_store(store_id));
-- İstemci yalnızca maliyet alanlarını değiştirebilir.
revoke insert, update, delete on public.variants from anon, authenticated;
grant select on public.variants to authenticated;
grant update (cost, cargo_cost, other_cost) on public.variants to authenticated;

create index if not exists events_kind_idx on public.events (store_id, kind, created_at desc);
