-- Davet yalnızca e-postası doğrulanmış hesaba bağlanır; başkasının adresiyle kaydolup davete sahip çıkılamaz.
create or replace function public.accept_invites() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer; em text;
begin
  select lower(u.email) into em from auth.users u where u.id = (select auth.uid()) and u.email_confirmed_at is not null;
  if em is null or em = '' then return 0; end if;
  update public.store_members set user_id = (select auth.uid()), accepted_at = now() where lower(email) = em and user_id is null;
  get diagnostics n = row_count; return n;
end; $$;
revoke all on function public.accept_invites() from public, anon;
grant execute on function public.accept_invites() to authenticated;
-- Sahip, e-postayı küçük harfe çevirerek saklasın diye
create or replace function private.lower_member_email() returns trigger language plpgsql set search_path = '' as $$
begin new.email := lower(trim(new.email)); return new; end; $$;
create trigger store_members_lower before insert or update of email on public.store_members for each row execute function private.lower_member_email();
