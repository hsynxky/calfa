-- Otomasyon (anlık bildirim, otomatik buybox fiyatı, haftalık özet) 5 dakikada bir çalışır.
select cron.schedule('calfa-automation', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://kzoeppzgjjutfthitnjp.supabase.co/functions/v1/automation',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'calfa_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
$$);
