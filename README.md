# Calfa — soru-cevap altyapısı (Faz 1a)

Trendyol'daki cevap bekleyen müşteri sorularını çeker, ilan ve onaylı SSS'ye dayanarak Claude ile cevap taslağı hazırlar, kurallara göre kontrol eder ve satıcı onayıyla (ya da "oto" modda yüksek güvenle) gönderir.

## Yapı
- `supabase/migrations/` — şema: mağazalar, sorular, taslaklar, SSS, olay kaydı. API anahtarları Supabase Vault'ta tutulur.
- `supabase/functions/poll-questions` — zamanlanmış çalışır (x-cron-secret), soruları çeker ve taslak üretir.
- `supabase/functions/answer-question` — giriş yapmış satıcı taslağı onaylayıp gönderir.
- `supabase/functions/_shared/` — Trendyol istemcisi, cevap kontrolü (guard), istem ve Claude çağrısı.

## Ortam değişkenleri (Supabase panelinden girilir)
- `ANTHROPIC_API_KEY` — Claude API anahtarı
- `TRENDYOL_ENV` — `stage` ise test ortamı kullanılır
- `CALFA_MODEL` — isteğe bağlı, varsayılan `claude-opus-5-5`

Satıcıların Trendyol API anahtarlarını satıcılar kendi panelinden girer; kodda veya depoda anahtar tutulmaz.

## Zamanlayıcı
pg_cron her 5 dakikada `poll-questions`'ı çağırır. Gizli değer Vault'ta (`calfa_cron_secret`) otomatik üretildi; elle girilmez.

## Test
```
npm test
```
