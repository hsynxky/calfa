-- Tedarikçi rehberi: tedarikçiler ve ürün (barkod) eşleşmesi. Stok tahmini tedarikçinin süresini kullanır, mesajı doğru kişiye hazırlar.
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null check (length(name) between 2 and 80),
  phone text check (phone is null or phone ~ '^[0-9+ ()-]{7,20}$'),
  email text check (email is null or length(email) <= 120),
  lead_days int check (lead_days is null or lead_days between 1 and 120),
  note text check (note is null or length(note) <= 300),
  created_at timestamptz not null default now()
);
create index on public.suppliers (store_id);
alter table public.suppliers enable row level security;
create policy "read suppliers" on public.suppliers for select to authenticated using (private.can_read(store_id));
create policy "write suppliers" on public.suppliers for all to authenticated using (private.can_write(store_id)) with check (private.can_write(store_id));
grant select, insert, update, delete on public.suppliers to authenticated;

create table public.supplier_items (
  store_id uuid not null references public.stores(id) on delete cascade,
  barcode text not null,
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  primary key (store_id, barcode)
);
create index on public.supplier_items (supplier_id);
alter table public.supplier_items enable row level security;
create policy "read supplier_items" on public.supplier_items for select to authenticated using (private.can_read(store_id));
create policy "write supplier_items" on public.supplier_items for all to authenticated using (private.can_write(store_id)) with check (private.can_write(store_id));
grant select, insert, update, delete on public.supplier_items to authenticated;
