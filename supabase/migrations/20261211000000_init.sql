-- Calfa Faz 1a: mağazalar, anahtarlar (Vault), SSS, ürünler, sorular, taslaklar, olay kaydı.

create type public.marketplace as enum ('trendyol', 'hepsiburada');
create type public.answer_mode as enum ('onay', 'oto');
create type public.question_status as enum ('new', 'drafted', 'needs_review', 'approved', 'sent', 'rejected', 'expired', 'failed');

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  marketplace public.marketplace not null default 'trendyol',
  seller_id text check (seller_id ~ '^[0-9]{3,20}$'),
  answer_mode public.answer_mode not null default 'onay',
  notify jsonb not null default '{"email": true, "telegram": false, "whatsapp": false}'::jsonb,
  connected_at timestamptz,
  last_polled_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.stores (owner_id);

-- API anahtarı Vault'ta tutulur; burada sadece Vault kaydının kimliği var.
create table public.store_credentials (
  store_id uuid primary key references public.stores(id) on delete cascade,
  secret_id uuid not null,
  updated_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  topic text not null,
  body text not null check (char_length(body) between 3 and 1000),
  source text,
  approved boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.faqs (store_id);

create table public.products (
  store_id uuid not null references public.stores(id) on delete cascade,
  ext_id text not null,
  title text not null,
  description text,
  attributes jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (store_id, ext_id)
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  ext_id text not null,
  product_name text,
  product_ext_id text,
  text text not null,
  asked_at timestamptz not null,
  status public.question_status not null default 'new',
  created_at timestamptz not null default now(),
  unique (store_id, ext_id)
);
create index on public.questions (store_id, status);

create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  body text not null,
  sources jsonb not null default '[]'::jsonb,
  confidence text not null default 'low' check (confidence in ('high', 'medium', 'low')),
  flags jsonb not null default '[]'::jsonb,
  model text,
  final_body text,
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  sent_at timestamptz,
  ext_answer_id text,
  error text,
  created_at timestamptz not null default now()
);
create index on public.drafts (question_id);

create table public.events (
  id bigint generated always as identity primary key,
  store_id uuid references public.stores(id) on delete cascade,
  actor uuid references auth.users(id),
  kind text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index on public.events (store_id, created_at desc);

-- RLS: her satıcı sadece kendi mağazasını görür.
alter table public.stores enable row level security;
alter table public.store_credentials enable row level security;
alter table public.faqs enable row level security;
alter table public.products enable row level security;
alter table public.questions enable row level security;
alter table public.drafts enable row level security;
alter table public.events enable row level security;

create schema if not exists private;
create or replace function private.owns_store(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.stores where id = s and owner_id = (select auth.uid()));
$$;

create policy "own stores" on public.stores for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
-- store_credentials: istemciye hiçbir politika yok, sadece service_role okur.
create policy "own faqs" on public.faqs for all to authenticated
  using (private.owns_store(store_id)) with check (private.owns_store(store_id));
create policy "own products" on public.products for select to authenticated using (private.owns_store(store_id));
create policy "own questions" on public.questions for select to authenticated using (private.owns_store(store_id));
create policy "own drafts" on public.drafts for select to authenticated
  using (exists (select 1 from public.questions q where q.id = question_id and private.owns_store(q.store_id)));
create policy "own events" on public.events for select to authenticated using (private.owns_store(store_id));

-- Anahtarı Vault'a yazar. Sadece mağaza sahibi çağırabilir; anahtar geri okunamaz.
create or replace function public.set_store_credentials(p_store uuid, p_api_key text, p_api_secret text)
returns void language plpgsql security definer set search_path = '' as $$
declare sid uuid; old uuid;
begin
  if not private.owns_store(p_store) then raise exception 'not allowed'; end if;
  if char_length(coalesce(p_api_key, '')) < 6 or char_length(coalesce(p_api_secret, '')) < 6 then
    raise exception 'invalid credentials';
  end if;
  select secret_id into old from public.store_credentials where store_id = p_store;
  if old is not null then
    perform vault.update_secret(old, json_build_object('key', p_api_key, 'secret', p_api_secret)::text);
    update public.store_credentials set updated_at = now() where store_id = p_store;
  else
    sid := vault.create_secret(json_build_object('key', p_api_key, 'secret', p_api_secret)::text, 'calfa-store-' || p_store::text);
    insert into public.store_credentials (store_id, secret_id) values (p_store, sid);
  end if;
  insert into public.events (store_id, actor, kind) values (p_store, (select auth.uid()), 'credentials_saved');
end; $$;
revoke all on function public.set_store_credentials(uuid, text, text) from public, anon;
grant execute on function public.set_store_credentials(uuid, text, text) to authenticated;

-- Bağlantıyı kes: anahtarı Vault'tan siler.
create or replace function public.delete_store_credentials(p_store uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare old uuid;
begin
  if not private.owns_store(p_store) then raise exception 'not allowed'; end if;
  select secret_id into old from public.store_credentials where store_id = p_store;
  if old is not null then
    delete from vault.secrets where id = old;
    delete from public.store_credentials where store_id = p_store;
  end if;
  update public.stores set connected_at = null where id = p_store;
  insert into public.events (store_id, actor, kind) values (p_store, (select auth.uid()), 'credentials_deleted');
end; $$;
revoke all on function public.delete_store_credentials(uuid) from public, anon;
grant execute on function public.delete_store_credentials(uuid) to authenticated;

-- Sadece sunucu (service_role) anahtarı çözebilir.
create or replace function public.get_store_credentials(p_store uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select ds.decrypted_secret::jsonb from public.store_credentials c
  join vault.decrypted_secrets ds on ds.id = c.secret_id where c.store_id = p_store;
$$;
revoke all on function public.get_store_credentials(uuid) from public, anon, authenticated;
grant execute on function public.get_store_credentials(uuid) to service_role;
revoke all on function private.owns_store(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.owns_store(uuid) to authenticated;
