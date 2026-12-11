create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Zamanlayıcının gizli değeri Vault'ta üretilir; kimse elle girmez.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'calfa_cron_secret')
where not exists (select 1 from vault.secrets where name = 'calfa_cron_secret');

create or replace function public.get_cron_secret()
returns text language sql security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'calfa_cron_secret';
$$;
revoke all on function public.get_cron_secret() from public, anon, authenticated;
grant execute on function public.get_cron_secret() to service_role;

select cron.schedule('calfa-poll-questions', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://kzoeppzgjjutfthitnjp.supabase.co/functions/v1/poll-questions',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'calfa_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
$$);
