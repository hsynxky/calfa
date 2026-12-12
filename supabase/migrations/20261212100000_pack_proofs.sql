-- İade Kalkanı: paketleme kaydının kanıt özeti. Video satıcının cihazında kalır; burada sadece parmak izi (SHA-256), süre ve zaman tutulur.
create table public.pack_proofs (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  ref text not null check (length(ref) between 1 and 60),
  order_number text check (order_number is null or length(order_number) <= 60),
  file_name text not null check (length(file_name) <= 120),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  bytes bigint not null check (bytes > 0),
  seconds numeric(6,1) not null check (seconds > 0),
  recorded_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null
);
create index on public.pack_proofs (store_id, order_number);
create index on public.pack_proofs (store_id, recorded_at desc);
alter table public.pack_proofs enable row level security;
create policy "read pack_proofs" on public.pack_proofs for select to authenticated using (private.can_read(store_id));
create policy "add pack_proofs" on public.pack_proofs for insert to authenticated with check (private.can_answer(store_id));
create policy "del pack_proofs" on public.pack_proofs for delete to authenticated using (private.can_write(store_id));
create policy "mfa required" on public.pack_proofs as restrictive for all to authenticated using ((select private.mfa_ok())) with check ((select private.mfa_ok()));
grant select, insert, delete on public.pack_proofs to authenticated;
