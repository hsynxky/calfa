-- Faz 4: kendiliğinden çalışan kurallar (buybox'ta otomatik fiyat), anlık bildirim (Web Push), AI sahne kotası.
alter table public.rules drop constraint if exists rules_kind_check;
alter table public.rules add constraint rules_kind_check check (kind in ('stock_low','buybox_lost','loss','return_spike','question_wait','buybox_reprice'));
alter table public.stores add column if not exists push_at timestamptz, add column if not exists weekly_push_at timestamptz;

create table public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index on public.push_subs (user_id);
alter table public.push_subs enable row level security;
create policy "own push" on public.push_subs for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.push_subs to authenticated;

-- VAPID anahtarı ilk çalıştırmada fonksiyon içinde üretilir; özel anahtar kimseye görünmez.
create table private.app_keys (name text primary key, value jsonb not null, created_at timestamptz not null default now());
revoke all on private.app_keys from public, anon, authenticated;
create or replace function public.vapid_public() returns text language sql stable security definer set search_path = '' as $$
  select value ->> 'publicKey' from private.app_keys where name = 'vapid';
$$;
grant execute on function public.vapid_public() to authenticated;
create or replace function public.app_key_get(p text) returns jsonb language sql stable security definer set search_path = '' as $$
  select value from private.app_keys where name = p;
$$;
create or replace function public.app_key_init(p text, v jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin insert into private.app_keys (name, value) values (p, v) on conflict (name) do nothing; return (select value from private.app_keys where name = p); end; $$;
revoke all on function public.app_key_get(text), public.app_key_init(text, jsonb) from public, anon, authenticated;
grant execute on function public.app_key_get(text), public.app_key_init(text, jsonb) to service_role;

-- Ücretsiz AI kotası: kişi başı ve toplam günlük sınır.
create or replace function public.use_quota(p_kind text, p_user_limit int, p_total_limit int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); n int; t int;
begin
  if me is null or p_kind not in ('ai_scene') then return false; end if;
  select count(*) into n from public.events where kind = p_kind and actor = me and created_at > now() - interval '1 day';
  select count(*) into t from public.events where kind = p_kind and created_at > now() - interval '1 day';
  if n >= least(p_user_limit, 10) or t >= least(p_total_limit, 120) then return false; end if;
  insert into public.events (actor, kind) values (me, p_kind);
  return true;
end; $$;
revoke all on function public.use_quota(text, int, int) from public, anon;
grant execute on function public.use_quota(text, int, int) to authenticated;
