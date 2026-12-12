-- Faz 10: pazaryeri dışı satıcılar (teklifle, ölçüyle, randevuyla, bayiye satanlar, emlak ve oto) için ortak kayıt yapısı.
-- Tek tablo: biz_records. Her ürün kendi "kind" değerini kullanır, ayrıntılar data (jsonb) içindedir.
-- Müşteriye açık bağlantılar token ile çalışır ve yalnızca biz-public edge function'ı (service role) üzerinden okunur/yazılır.

alter table public.stores add column if not exists business text not null default 'pazaryeri'
  check (business in ('pazaryeri','hizmet','emlak','oto','bayi','etkinlik','kiralama','randevu','hepsi'));

create table public.biz_records (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  kind text not null check (kind in ('quote','lead','site','reference','selection','visit','portfolio','showing','vehicle','dealer','order','resource','booking','waitlist','service_card','price_list','delivery_check','room_try')),
  parent_id uuid references public.biz_records(id) on delete cascade,
  title text not null default '' check (length(title) <= 200),
  status text not null default 'acik' check (length(status) <= 30),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 200000),
  token text unique check (token is null or token ~ '^[A-Za-z0-9_-]{3,40}$'),
  token_expires timestamptz,
  owner_name text check (owner_name is null or length(owner_name) <= 80),
  due_at timestamptz,
  starts_at timestamptz,
  ends_at timestamptz,
  amount numeric(14,2),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.biz_records (store_id, kind, updated_at desc);
create index on public.biz_records (parent_id);
create index on public.biz_records (store_id, kind, starts_at) where starts_at is not null;

create or replace function private.touch_updated() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger biz_records_touch before update on public.biz_records for each row execute function private.touch_updated();

alter table public.biz_records enable row level security;
create policy "read biz" on public.biz_records for select to authenticated using (private.can_read(store_id));
create policy "add biz" on public.biz_records for insert to authenticated with check (private.can_answer(store_id));
create policy "edit biz" on public.biz_records for update to authenticated using (private.can_answer(store_id)) with check (private.can_answer(store_id));
create policy "del biz" on public.biz_records for delete to authenticated using (private.can_write(store_id));
create policy "mfa required" on public.biz_records as restrictive for all to authenticated using ((select private.mfa_ok())) with check ((select private.mfa_ok()));
grant select, insert, update, delete on public.biz_records to authenticated;

-- Müşterinin bağlantı üzerinden yaptığı her işlem (görüntüleme, seçim, onay, talep). Sadece edge function yazar.
create table public.biz_events (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  record_id uuid references public.biz_records(id) on delete cascade,
  kind text not null check (length(kind) <= 30),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 20000),
  ip_hash text,
  created_at timestamptz not null default now()
);
create index on public.biz_events (record_id, created_at desc);
create index on public.biz_events (store_id, created_at desc);
alter table public.biz_events enable row level security;
create policy "read biz_events" on public.biz_events for select to authenticated using (private.can_read(store_id));
create policy "mfa required" on public.biz_events as restrictive for all to authenticated using ((select private.mfa_ok())) with check ((select private.mfa_ok()));
grant select on public.biz_events to authenticated;

-- Pilot başvuruları: sadece service role yazar ve okur (Supabase tablo ekranından görülür).
create table public.pilot_applications (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 2 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  phone text not null check (length(phone) between 7 and 30),
  store_name text not null check (length(store_name) between 1 and 120),
  marketplace text check (length(marketplace) <= 40),
  daily_questions text check (length(daily_questions) <= 20),
  category text check (length(category) <= 60),
  note text check (length(note) <= 2000),
  status text not null default 'yeni' check (status in ('yeni','arandi','secildi','bekleme','red')),
  owner_name text,
  ip_hash text,
  created_at timestamptz not null default now()
);
alter table public.pilot_applications enable row level security;
