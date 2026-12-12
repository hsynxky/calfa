-- İki adımlı giriş (TOTP): doğrulanmış faktörü olan kullanıcı, kodu girmeden (aal2 olmadan) hiçbir tabloyu okuyamaz ya da yazamaz.
-- Faktörü olmayan kullanıcılar etkilenmez. Sunucu işleri service_role ile çalıştığı için etkilenmez.
create or replace function private.mfa_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified');
$$;
revoke all on function private.mfa_ok() from public, anon;
grant execute on function private.mfa_ok() to authenticated;

do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity loop
    execute format('drop policy if exists "mfa required" on public.%I', t);
    execute format('create policy "mfa required" on public.%I as restrictive for all to authenticated using ((select private.mfa_ok())) with check ((select private.mfa_ok()))', t);
  end loop;
end $$;
