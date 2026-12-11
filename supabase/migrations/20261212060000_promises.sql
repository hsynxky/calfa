-- Ürün sayfalarındaki vaatleri karşılayan ek yapılar.

-- 1) Yeni kural türleri: stok bitmeden uyarı (kalan gün) ve reklam günlük bütçesi.
alter table public.rules drop constraint if exists rules_kind_check;
alter table public.rules add constraint rules_kind_check check (kind in ('stock_low','buybox_lost','loss','return_spike','question_wait','buybox_reprice','stock_days','ad_budget'));

-- 2) Hatırlatmalar: kampanya bitişi, şikâyet cevap süresi, sezon hazırlığı. Zamanı gelince anlık bildirim gider.
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  kind text not null check (kind in ('kampanya','sikayet','sezon','diger')),
  title text not null check (length(title) between 2 and 200),
  note text check (length(note) <= 500),
  due_at timestamptz not null,
  url text check (url is null or url like '/panel.html#%'),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  pushed_at timestamptz,
  done_at timestamptz
);
create index on public.reminders (store_id, due_at);
create index on public.reminders (due_at) where pushed_at is null and done_at is null;
alter table public.reminders enable row level security;
create policy "read reminders" on public.reminders for select to authenticated using (private.can_read(store_id));
create policy "write reminders" on public.reminders for all to authenticated using (private.can_write(store_id)) with check (private.can_write(store_id));
grant select, insert, update, delete on public.reminders to authenticated;

-- 3) Elle eklenen satışlar (API'den gelmeyen kanallar: kendi siten, Instagram, mağaza).
create table public.manual_sales (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  sold_on date not null,
  channel text not null default 'Diğer' check (length(channel) between 1 and 40),
  name text not null check (length(name) between 1 and 200),
  barcode text,
  qty int not null check (qty between 1 and 100000),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unit_cost numeric(12,2) check (unit_cost >= 0),
  cargo numeric(12,2) not null default 0 check (cargo >= 0),
  fee_pct numeric(5,2) not null default 0 check (fee_pct between 0 and 100),
  vat_rate numeric(5,2) not null default 20 check (vat_rate between 0 and 100),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.manual_sales (store_id, sold_on desc);
alter table public.manual_sales enable row level security;
create policy "read manual_sales" on public.manual_sales for select to authenticated using (private.can_read(store_id));
create policy "write manual_sales" on public.manual_sales for all to authenticated using (private.can_write(store_id)) with check (private.can_write(store_id));
grant select, insert, update, delete on public.manual_sales to authenticated;

-- 4) Ekip: müşteri hizmetleri rolü (soruları cevaplar; fiyat, maliyet ve kurallara dokunamaz).
alter table public.store_members drop constraint if exists store_members_role_check;
alter table public.store_members add constraint store_members_role_check check (role in ('yonetici','destek','izleyici'));
create or replace function private.can_answer(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.owns_store(s) or private.member_role(s) in ('yonetici','destek');
$$;
create or replace function public.can_answer(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$ select private.can_answer(s); $$;
revoke all on function public.can_answer(uuid) from public, anon;
grant execute on function public.can_answer(uuid) to authenticated, service_role;

-- 5) "Kim neyi yaptı" kaydı: mağaza sahibi ve yöneticiler mağazanın olay kaydını okur.
drop policy if exists "manager read events" on public.events;
create policy "manager read events" on public.events for select to authenticated using (store_id is not null and private.can_write(store_id));
alter table public.stores add column if not exists weekly_mail_at timestamptz;
