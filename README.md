# Calfa — soru-cevap altyapısı (Faz 1a)

Trendyol'daki cevap bekleyen müşteri sorularını çeker, ilan ve onaylı SSS'ye dayanarak Claude ile cevap taslağı hazırlar, kurallara göre kontrol eder ve satıcı onayıyla (ya da "oto" modda yüksek güvenle) gönderir.

## Yapı
- `supabase/migrations/` — şema: mağazalar, sorular, taslaklar, SSS, olay kaydı. API anahtarları Supabase Vault'ta tutulur.
- `supabase/functions/poll-questions` — zamanlanmış çalışır (x-cron-secret), soruları çeker ve taslak üretir.
- `supabase/functions/answer-question` — giriş yapmış satıcı taslağı onaylayıp gönderir.
- `supabase/functions/_shared/` — Trendyol istemcisi, cevap kontrolü (guard), istem ve Claude çağrısı.

## Ortam değişkenleri (Supabase panelinden girilir)
- `AI_PROVIDER` — `gemini` ya da `claude` (boşsa: `GEMINI_API_KEY` varsa gemini)
- `GEMINI_API_KEY` — Gemini API anahtarı
- `GEMINI_MODEL` — isteğe bağlı, varsayılan `gemini-3.8-flash`
- `ANTHROPIC_API_KEY` — Claude API anahtarı (Claude kullanılırsa)
- `TRENDYOL_ENV` — `stage` ise test ortamı kullanılır
- `CALFA_MODEL` — Claude için isteğe bağlı, varsayılan `claude-opus-5-5`

Satıcıların Trendyol API anahtarlarını satıcılar kendi panelinden girer; kodda veya depoda anahtar tutulmaz.

## Zamanlayıcı
pg_cron her 5 dakikada `poll-questions`'ı çağırır. Gizli değer Vault'ta (`calfa_cron_secret`) otomatik üretildi; elle girilmez.

## Test
```
npm test
```

## Web sitesi ve panel (`web/`)
Statik site. Cloudflare Pages'te yayınlanır: derleme komutu yok, çıktı klasörü `web`.
- `panel.html` — gerçek panel (Supabase Auth ile giriş, mağaza, Trendyol bağlantısı, soru kutusu, onaylı SSS).
- `dashboard.html#demo` — örnek verili önizleme panel.
- `assets/config.js` — Supabase adresi ve yayınlanabilir anahtar (herkese açık olması normaldir; veriler RLS ile korunur).

## Faz 1b: ürünler ve araçlar

- `sync-products`: Trendyol Product V2 (`/products/approved`) ile onaylı ürünleri `products` ve `variants` tablolarına çeker. `poll-questions` da 6 saatte bir tazeler; böylece soru taslakları ilan bilgisine dayanır.
- `ai-tool`: `listing` (İlan yazarı) ve `ask` (Calfa'ya sor). Mağaza başına günde `AI_DAILY_LIMIT` (varsayılan 60) istek.
- Panelde: Ürünler ve kâr (maliyet girişi, birim kâr), Kâr hesabı, Kampanya hesaplayıcı, İlan yazarı, Calfa'ya sor.
- Kâr formülü `supabase/functions/_shared/tools.ts` içinde ve testli; `web/assets/panel.js` aynı formülü kullanır.
