create table public.weekly_reports (
  store_id uuid not null references public.stores(id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  report jsonb not null check (jsonb_typeof(report) = 'object'),
  created_at timestamptz not null default now(),
  primary key (store_id, week_start)
);

alter table public.weekly_reports enable row level security;

create policy "read own weekly reports"
  on public.weekly_reports for select to authenticated
  using (private.owns_store(store_id));

create policy "save own weekly reports"
  on public.weekly_reports for insert to authenticated
  with check (
    private.owns_store(store_id)
    and week_start < date_trunc('week', now() at time zone 'Europe/Istanbul')::date
  );

create policy "mfa required"
  on public.weekly_reports as restrictive for all to authenticated
  using ((select private.mfa_ok()))
  with check ((select private.mfa_ok()));

grant select on public.weekly_reports to authenticated;
grant insert (store_id, week_start, report) on public.weekly_reports to authenticated;
