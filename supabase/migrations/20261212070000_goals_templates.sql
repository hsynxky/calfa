-- Aylık kâr/ciro hedefi ve ekip içinde paylaşılan hazır cevap şablonları.

alter table public.stores add column if not exists goal jsonb not null default '{}'::jsonb;

create table public.reply_templates (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  title text not null check (length(title) between 2 and 60),
  body text not null check (length(body) between 10 and 2000),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.reply_templates (store_id);
alter table public.reply_templates enable row level security;
create policy "read reply_templates" on public.reply_templates for select to authenticated using (private.can_read(store_id));
create policy "write reply_templates" on public.reply_templates for all to authenticated using (private.can_answer(store_id)) with check (private.can_answer(store_id));
grant select, insert, update, delete on public.reply_templates to authenticated;
