-- Bütün araçlar panelde: fiyat ve buybox geçmişi, reklam raporları, ekip üyeleri, bildirim ayarları.

-- Fiyat geçmişi: "son 30 günün en düşük fiyatı" kuralı ve fiyat değişikliği takibi için.
create table public.price_history (
  store_id uuid not null references public.stores(id) on delete cascade,
  barcode text not null,
  price numeric(12,2) not null,
  at timestamptz not null default now()
);
create index on public.price_history (store_id, barcode, at desc);
create or replace function private.log_price() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.sale_price is not null and (tg_op = 'INSERT' or new.sale_price is distinct from old.sale_price) then
    insert into public.price_history (store_id, barcode, price) values (new.store_id, new.barcode, new.sale_price);
  end if;
  return new;
end; $$;
create trigger variants_price_log after insert or update of sale_price on public.variants for each row execute function private.log_price();
insert into public.price_history (store_id, barcode, price, at) select store_id, barcode, sale_price, coalesce(updated_at, now()) from public.variants where sale_price is not null;

-- Buybox geçmişi: rakip fiyat hareketleri (buybox fiyatı ve sıran değiştikçe).
create table public.buybox_history (
  store_id uuid not null references public.stores(id) on delete cascade,
  barcode text not null,
  buybox_order integer,
  buybox_price numeric(12,2),
  second_price numeric(12,2),
  at timestamptz not null default now()
);
create index on public.buybox_history (store_id, at desc);
create or replace function private.log_buybox() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.buybox_price is distinct from old.buybox_price or new.buybox_order is distinct from old.buybox_order then
    insert into public.buybox_history (store_id, barcode, buybox_order, buybox_price, second_price) values (new.store_id, new.barcode, new.buybox_order, new.buybox_price, new.second_price);
  end if;
  return new;
end; $$;
create trigger buybox_log after insert or update on public.buybox for each row execute function private.log_buybox();
insert into public.buybox_history (store_id, barcode, buybox_order, buybox_price, second_price, at) select store_id, barcode, buybox_order, buybox_price, second_price, coalesce(checked_at, now()) from public.buybox;

-- Reklam raporları: satıcının girdiği ya da CSV ile yüklediği reklam harcaması ve getirisi.
create table public.ad_reports (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  barcode text,
  name text not null,
  spend numeric(12,2) not null default 0,
  revenue numeric(12,2) not null default 0,
  orders integer not null default 0,
  clicks integer,
  created_at timestamptz not null default now()
);
create index on public.ad_reports (store_id, period_end desc);

-- Ekip: mağaza sahibi e-postayla üye ekler; üye aynı e-postayla giriş yapınca bağlanır.
create table public.store_members (
  store_id uuid not null references public.stores(id) on delete cascade,
  email text not null check (position('@' in email) > 1),
  role text not null check (role in ('yonetici', 'izleyici')),
  user_id uuid references auth.users(id) on delete cascade,
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (store_id, email)
);
create index on public.store_members (user_id);

create or replace function private.member_role(s uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.store_members where store_id = s and user_id = (select auth.uid()) and accepted_at is not null limit 1;
$$;
create or replace function private.can_read(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.owns_store(s) or private.member_role(s) is not null;
$$;
create or replace function private.can_write(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.owns_store(s) or private.member_role(s) = 'yonetici';
$$;

-- Bildirim ayarları (hangi olaylar, sessiz saatler, WhatsApp numarası).
alter table public.stores add column if not exists notify jsonb not null default '{}'::jsonb;

-- RLS
alter table public.price_history enable row level security;
alter table public.buybox_history enable row level security;
alter table public.ad_reports enable row level security;
alter table public.store_members enable row level security;
create policy "read price_history" on public.price_history for select to authenticated using (private.can_read(store_id));
create policy "read buybox_history" on public.buybox_history for select to authenticated using (private.can_read(store_id));
create policy "read ad_reports" on public.ad_reports for select to authenticated using (private.can_read(store_id));
create policy "write ad_reports" on public.ad_reports for insert to authenticated with check (private.can_write(store_id));
create policy "delete ad_reports" on public.ad_reports for delete to authenticated using (private.can_write(store_id));
create policy "owner members" on public.store_members for all to authenticated using (private.owns_store(store_id)) with check (private.owns_store(store_id));
create policy "self member" on public.store_members for select to authenticated using (user_id = (select auth.uid()));
grant select on public.price_history, public.buybox_history to authenticated;
grant select, insert, delete on public.ad_reports to authenticated;
grant select, insert, update, delete on public.store_members to authenticated;

-- Üyeler için okuma (her rol) ve yönetici için yazma politikaları. Sahip politikaları aynen kalır.
create policy "member read products" on public.products for select to authenticated using (private.can_read(store_id));
create policy "member read questions" on public.questions for select to authenticated using (private.can_read(store_id));
create policy "member read drafts" on public.drafts for select to authenticated using (exists (select 1 from public.questions q where q.id = question_id and private.can_read(q.store_id)));
create policy "member read variants" on public.variants for select to authenticated using (private.can_read(store_id));
create policy "member read order_lines" on public.order_lines for select to authenticated using (private.can_read(store_id));
create policy "member read claims" on public.claims for select to authenticated using (private.can_read(store_id));
create policy "member read buybox" on public.buybox for select to authenticated using (private.can_read(store_id));
create policy "member read settlements" on public.settlements for select to authenticated using (private.can_read(store_id));
create policy "member read alerts" on public.alerts for select to authenticated using (private.can_read(store_id));
create policy "member read faqs" on public.faqs for select to authenticated using (private.can_read(store_id));
create policy "member read rules" on public.rules for select to authenticated using (private.can_read(store_id));
create policy "manager write faqs" on public.faqs for all to authenticated using (private.can_write(store_id)) with check (private.can_write(store_id));
create policy "manager write rules" on public.rules for all to authenticated using (private.can_write(store_id)) with check (private.can_write(store_id));
create policy "manager cost" on public.variants for update to authenticated using (private.can_write(store_id)) with check (private.can_write(store_id));
create policy "manager alerts" on public.alerts for update to authenticated using (private.can_write(store_id)) with check (private.can_write(store_id));
-- Yöneticiler mağaza satırını görür (sunucu işlemleri için); izleyiciler mağazayı yalnızca member_stores() ile görür.
create policy "manager stores read" on public.stores for select to authenticated using (private.member_role(id) = 'yonetici');

-- Giriş yapan kullanıcının e-postasına gelmiş davetleri bağlar.
create or replace function public.accept_invites() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer; em text := lower(coalesce((select auth.jwt()) ->> 'email', ''));
begin
  if em = '' then return 0; end if;
  update public.store_members set user_id = (select auth.uid()), accepted_at = now() where lower(email) = em and user_id is null;
  get diagnostics n = row_count; return n;
end; $$;
-- Üye olunan mağazalar ve rolü.
create or replace function public.member_stores() returns table (id uuid, name text, connected_at timestamptz, role text, last_polled_at timestamptz, answer_mode text,
  products_synced_at timestamptz, orders_synced_at timestamptz, buybox_synced_at timestamptz, finance_synced_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.name, s.connected_at, m.role, s.last_polled_at, s.answer_mode::text, s.products_synced_at, s.orders_synced_at, s.buybox_synced_at, s.finance_synced_at
  from public.store_members m join public.stores s on s.id = m.store_id
  where m.user_id = (select auth.uid()) and m.accepted_at is not null;
$$;
revoke all on function public.accept_invites(), public.member_stores() from public, anon;
grant execute on function public.accept_invites(), public.member_stores() to authenticated;
