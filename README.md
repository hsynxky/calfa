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

## Faz 2: satış, fiyat, iade ve kurallar

- **Veri:** `store-sync` (panelden "Trendyol'dan güncelle") ve 5 dakikalık `poll-questions` işi ürünleri, son 30 günün siparişlerini (Order V2, 14 günlük parçalar), iadeleri (claims) ve buybox durumunu çeker. Tablolar: `order_lines`, `claims`, `buybox`, `price_jobs`, `rules`, `alerts` (migration `20261211100000_faz2.sql`).
- **Fiyat/stok gönderimi:** `price-update` yalnızca satıcı onayladığında çalışır; taban fiyatın altı, tek seferde %50'den büyük değişiklik ve bilinmeyen barkod reddedilir. Sonuç batch isteğiyle sorgulanır.
- **Kurallar:** yalnızca uyarı üretir (düşük stok, buybox kaybı, zararına satış, iade artışı, bekleyen soru); fiyat ya da stok değiştirmez.
- **AI:** `ai-tool` artık `returns` (iade nedeni analizi) ve `translate` (en, de, ar, az, ru, ro) eylemlerini de yapar.
- **Panel ekranları:** Özet, Satışlar ve kâr (CSV muhasebe dökümü), Stok tahmini, Haftalık rapor (yazdır/PDF), Fiyat alarmı, Toplu düzenleme, Kargo ve iade, E-ihracat, Sezon takvimi, Otomatik kurallar. Panel PWA olarak telefona eklenebilir (`manifest.webmanifest`, `sw.js`).
- **Doğrulanmamış:** buybox isteğindeki `storeFrontCode: TR` başlığı gerçek mağazayla denenmedi.

## Yardım botu

`web/assets/helpbot.js` bütün sayfalarda sağ altta logolu bir yardım asistanı açar. Konuya göre önizleme kartı gösterir (`PV`: Stüdyo modları, paketler, hızlı kâr ve kampanya hesabı, buybox, stok, iade, sezon takvimi vb.; hepsi örnek veri). Yapay zekâya bağlı değildir ve ağ isteği yapmaz: bilgi tabanı dosyanın içindeki `KB` listesidir, anahtar kelime ve yazım hatası toleranslı eşleştirmeyle cevap verir. Gündelik sorular (selam, saat, tarih, yüzde ve KDV hesabı, basit aritmetik) da dosyada. Yeni bilgi için `KB`'ye `{ id, k: [anahtar kelimeler], a: 'cevap', l: [[etiket, 'sayfa.html']] }` ekle; `=` ile başlayan kelime yalnızca tam eşleşir.

### Hakediş kontrolü
- `supabase/functions/finance-sync`: Trendyol cari hesap ekstresi (settlements: Sale, Return, Discount, Coupon, Provision; otherfinancials: PaymentOrder, DeductionInvoices, Stoppage vb.) son 30 gün, 15 günlük parçalarla çekilir ve `settlements` tablosuna yazılır. Desteklenmeyen tür (400) atlanır.
- Panel `#hakedis`: siparişteki komisyon oranı ile ekstrede kesilen oranı, komisyon tutarını, teslim edilip satış kaydı oluşmayan siparişleri ve iadede geri gelmeyen komisyonu karşılaştırır; yaklaşan ödemeleri ve kesinti faturalarını gösterir, itiraz listesini CSV indirir.
- Not: Trendyol belgeleri borç/alacak işaretlerini açıklamıyor; hesap mutlak değerlerle ve kayıt türüne göre yapılır. Gerçek mağaza verisiyle ilk kullanımda rakamlar ekstreyle karşılaştırılmalı.

### Faz 3: bütün araçlar panelde
Panel menüsü üç grupta: **Temel araçlar**, **Satış araçları**, **Büyüme ve ekip** (site menüsü ve `urunler.html` aynı sırada).
- `20261212010000_tools_all.sql`: `price_history` ve `buybox_history` (tetikleyiciyle her değişiklik yazılır), `ad_reports`, `store_members` (yonetici, izleyici), `private.can_read/can_write`, üyeler için okuma politikaları, `accept_invites()` ve `member_stores()`. `20261212020000_invite_verified.sql`: davet yalnızca e-postası doğrulanmış hesaba bağlanır.
- `supabase/functions/ai-extra`: `reviews` (yapıştırılan yorumları temalara ayırır) ve `keywords` (arama ifadesi önerisi). `ai-tool` ile aynı günlük sınırı paylaşır.
- Panel sayfaları: `#puan` mağaza puanı koçu, `#yorum` yorum analizi, `#rakip` buybox geçmişi, `#kelime` anahtar kelime, `#muhasebe` KDV özeti ve CSV, `#studyo` tarayıcıda arka plan temizleme ve Trendyol ölçüsü, `#video` MediaRecorder ile kısa video, `#arastirma` fiyat dağılımı, `#reklam` ROAS ve net kâr, `#ekip`, `#bildirim` tarayıcı bildirimi ve WhatsApp paylaşım linki, `#mobil`.
- Ekstralar: Kargo ve iade sayfasında kargoya verilmemiş paketler; Fiyat alarmı ve Toplu düzenlemede son 30 günün en düşük fiyatı (indirim yönetmeliği).
- Ücretli olduğu için yok: kendiliğinden gelen WhatsApp mesajı (Meta Business API), yapay zekâ sahne görseli, e-fatura kesimi (entegratör).

### Faz 4: otomasyon ve kalan parçalar (hepsi ücretsiz)

- **Anlık bildirim (Web Push):** `supabase/functions/automation` 5 dakikada bir (`calfa-automation` cron) yeni soru ve uyarıları abone cihazlara gönderir. Şifreleme ve VAPID imzası yalnızca WebCrypto ile (`webpush.ts`); VAPID anahtarı ilk çalışmada üretilip `private.app_keys`'te durur. Abonelikler `push_subs` tablosunda, kullanıcı başına RLS. Sessiz saatler ve pazartesi 08:00 haftalık özet de buradan. Panelde Bildirimler > "Bu cihazda aç".
- **Buybox'ı otomatik geri al:** `rules.kind = 'buybox_reprice'`. Karar mantığı `automation/reprice.ts` (testli): taban fiyat, en az birim kâr, tek seferde en fazla indirim (%1–30), günlük sınır (en fazla 50), 90 dakikada bir ürün. Yalnızca mağaza sahibi açabilir (kısıtlayıcı RLS). Her değişiklik `events.auto_reprice` ve uyarı olarak kaydedilir.
- **Fiyatı geri al:** Fiyat alarmı ve Toplu düzenlemede son gönderim 30 dakika içinde eski fiyatlara döndürülebilir.
- **E-ihracat:** `/api/fx` (worker) TCMB `today.xml` kurlarını 1 saat önbellekle verir; panelde yurt dışı fiyat hesabı ve beden dönüşüm tablosu.
- **Stüdyo AI sahne:** `/api/scene` (worker) Supabase oturumunu doğrular, `use_quota` ile kişi başı günde 10, toplam günde 120 sınırını uygular, Workers AI `flux-1-schnell` (4 adım) ile boş sahne üretir. Ürün, tarayıcıda kesilip sahneye gölgesiyle yerleştirilir. Workers AI ücretsiz kotası (günde 10.000 nöron) içinde kalır.
- Hâlâ yok (ücretsiz yolu olmadığı için): kendiliğinden giden WhatsApp mesajı, e-fatura kesme, rakip mağaza adı ve sitelerin otomatik taranması.

### Faz 5: ürün sayfalarındaki vaatler panelde

- `20261212060000_promises.sql`: `reminders` (kampanya, şikâyet, sezon hatırlatması), `manual_sales` (Trendyol dışı satış), `store_members` için `destek` rolü ve `can_answer`, yöneticilerin olay kaydını okuması, `stores.weekly_mail_at`; kurallara `stock_days` ve `ad_budget`.
- `automation`: zamanı gelen hatırlatmaları bildirir, stok bitiş ve reklam bütçe kurallarını işler, pazartesi 08:00'de haftalık rapor e-postası (`RESEND_API_KEY` sırrı tanımlıysa; `automation/extra.ts` testli).
- `answer-question`: sadece sahip, yönetici ve müşteri hizmetleri rolü cevap gönderebilir.
- Panel: elle satış, toplu düzenlemede kategori/marka filtresi ve CSV içe aktarma, teslimi geciken paketler ve mesaj taslakları, puan için haftalık karşılaştırma, raporda cevap süresi ve en az satanlar, Kelime → İlan → E-ihracat aktarımı, Stüdyo hazır modları ve story/post ölçüleri, videoda toplam süre seçeneği, Ekip'te "kim ne yaptı".
- Yapılamayanlar ürün sayfalarında düzeltildi: siteleri tarayan pazar araştırması ve rakip mağaza takibi, kampanya davet listesi (API yok), e-fatura kesme ve muhasebe API aktarımı, toplu başlık/açıklama, açı seti, hayalet manken, Hepsiburada (yakında).

### Faz 6: küçük ama kullanışlı eklemeler

- `20261212070000_goals_templates.sql`: `stores.goal` (aylık net kâr ya da ciro hedefi), `reply_templates` (ekipçe paylaşılan hazır cevaplar; yazma yetkisi `can_answer`).
- Panel: Özet'te hedef kartı ve ay sonu tahmini, SSS'te şablon yönetimi ve Sorular'da şablon seçimi (`{urun}` yer tutucusu), Stok tahmininde tedarikçi mesajı (kopyala / WhatsApp), Fiyat alarmında indirim kaydı CSV'si (son 30 günün en düşük fiyatı), İade analizinden İlan yazarına aktarım.
- `20261212080000_suppliers.sql`: `suppliers` ve `supplier_items` (barkod → tedarikçi). Stok tahmini tedarikçinin teslim süresini kullanır, mesajı tedarikçiye göre ayırır (wa.me numarasıyla ya da e-postayla). Özet'te birden fazla mağaza varsa "Tüm mağazalar" tablosu; aylık hedef Haftalık rapor sayfasında da görünür.

### Faz 7: rakip araştırmasından gelenler

- Araştırma: `RAKIP-ARASTIRMASI.md` (Türkiye, pazaryeri ve yurt dışı araçları, karşılaştırma, ücretsiz yapılamayanlar).
- Panel: Kâr hesabında Trendyol hizmet bedeli düğmesi ve stopaj notu; Kampanya hesaplayıcıda tarife analizi (4 fiyat/komisyon bandı); Özet'te satışı duran ürünler; Stok tahmininde yavaş dönen stok ve bağlı sermaye; Satışlar'da kategori ve marka kârlılığı.
- `20261212090000_mfa.sql`: İki adımlı giriş (TOTP). `private.mfa_ok()` ve tüm tablolarda kısıtlayıcı "mfa required" politikası: doğrulanmış faktörü olan kullanıcı aal2 olmadan veri göremez. Panelde Ekip sayfasında açma/kapama, girişte kod ekranı.

### Faz 8: Kaçak Avcısı

- Panel `#kacak` sayfası ve Özet'te kart. `huntCompute()` son 30 günün siparişleri, hakediş ekstresi, iadeleri ve stoğundan kayıp kalemlerini çıkarır: fazla kesilen komisyon, iadede geri gelmeyen komisyon (itiraz edilebilir), zararına satış (düzeltilebilir), hakedişi görünmeyen teslimat ve mükerrer kesinti faturası (kontrol et), önlenebilir iade ve satışı duran ürün (tahmini), yavaş dönen stoğa bağlı sermaye. İtiraz kalemleri için hazır destek talebi metni ve CSV.
- Fikir belgesi: "Calfa: çığır açacak ürün fikirleri" (Claude Docs). Sıradaki fikirler: Soru doktoru, Ya şöyle olursa? simülatörü, Onay kutusu, İade Kalkanı, Fotoğraftan yayına.

### Faz 9: fikir belgesinin geri kalanı

- **Onay kutusu** (`#onay`): soru taslakları, zarar eden ürüne fiyat önerisi (%5 marj, alt sınırın altına inmez), hakediş itirazı, satışı duran ürün, hatırlatma ve uyarı tek listede. Sağa kaydırma ya da "Onayla" işlemi yapar (cevap gönderir, fiyatı `price-update` ile yollar); "Sonra" 24 saat gizler. Ertelemeler tarayıcıda (localStorage) tutulur.
- **Soru doktoru** (`#doktor`): son 90 günün soruları ve 30 günün iadeleri anahtar kelimeyle 8 konuya ayrılır; ilanda geçmeyen konu "İlanda yok" olarak işaretlenir, İlan yazarına not aktarılır.
- **Ya şöyle olursa?** (`#simule`): fiyat, adet, kargo, komisyon, maliyet değişikliğini son 30 günün satırlarıyla yeniden hesaplar; düz Türkçe cümle kodla (yapay zekâsız) alanlara çevrilir.
- **İade Kalkanı** (`#kalkan`): `20261212100000_pack_proofs.sql`. Tarayıcı kamerasıyla, ekrana sipariş no ve saat yazılı video; video cihaza indirilir, tabloya SHA-256, süre, zaman yazılır. Şüpheli iadede itiraz metni.
- **Fotoğraftan yayına** (`#yeni`): yeni edge function `ai-photo` (fotoğraf küçültülüp gönderilir, saklanmaz; `ai_tool` günlük sınırını paylaşır). Başlık, açıklama, kategori, özellikler, kontrol listesi; fiyat `priceFor` ile hedef marja göre. Stüdyo'ya fotoğraf aktarımı. Trendyol'a doğrudan ürün oluşturma henüz yok (kategori özellik eşleştirmesi gerekiyor).
- **Yapay zekâ vitrini** (`#vitrin`): 12 ölçütle 100 üzerinden ilan puanı.
- **Arama:** `web/assets/catalog.js` bütün ürün ve özelliklerin tek listesidir. Sitedeki Ctrl+K araması (`app.js`) ve paneldeki arama (`panel-search.js`, Ctrl+K ya da kenar çubuğundaki "Ara") bu listeyi kullanır; Türkçe harfe duyarsız, çok kelimeli arar. Yeni bir ekran eklenince buraya da bir satır eklenmeli.

### Pazaryeri bilgisi
- `helpbot.js` içindeki `pk_` ile başlayan KB kayıtları Trendyol, Hepsiburada ve e-ticaret mevzuatı hakkındadır (komisyon, hakediş, kargo, soru kuralları, satıcı puanı, ceza puanı, cayma ve iade, 30 gün indirim kuralı, görsel ve başlık, barkod, buybox, kampanya, reklam, belgeler, e-fatura, KDV, Hepsiburada puanı ve yaptırımları, iade süreci ve ihtilaf, iade faturası, sipariş akışı, paketleme ve kargo hasarı, garanti ve ayıplı mal, mesafeli satış istisnaları, yasaklı ürünler, marka tescili, varyant ve kategori, fiyat hatası, kampanya takvimi, müşteri verisi, diğer pazaryerleri).
- `src: 1` olan cevapların sonuna "kurallar değişebilir, güncel bilgi satıcı panelinde" notu eklenir. Rakamlar Aralık 2026 rehberlerinden alındı; yılda en az iki kez kontrol edilmeli.
- Ürün kayıtları (soru, kar, buybox, studyo vb.) ürün sayfalarındaki "nasıl çalışır" adımlarını ve paket sınırlarını (fiyatlar.html tablosu) da anlatır; "yakında" olan araçlar planlanan olarak yazılır.

### Ses (mikrofonla yazma)
- Tarayıcıya model indirilmez, tarayıcının yerleşik konuşma özellikleri kullanılmaz.
- `worker/index.js`: `/api/stt` sesi Cloudflare Workers AI üzerinde Whisper Large v3 Turbo (MIT) ile yazıya çevirir (`wrangler.jsonc` içinde `ai` bağlantısı; önizlemeler için `previews` içinde de tanımlı). Workers AI'ın günlük ücretsiz kotası: 10.000 neuron, yaklaşık 200 dakika ses.
- Sesli cevap (bot sesi) yok: ücretsiz, ticari lisanslı ve kaliteli bir Türkçe ses bulunmadığı için bilinçli olarak eklenmedi.
- Yalnızca sitenin kendi sayfaları çağırabilir; parça başına en fazla yaklaşık 34 saniye. Konuşurken kısa duraklamalarda parça kesinleşir, parça sürerken her ~1 saniyede ara sonuç gösterilir.

### Faz 10: ürün araştırması PDF'i (pazaryeri dışındaki işler)

- **Pilot öncesi düzeltmeler:** "kaynakları tarar" iddiaları kaldırıldı; fiyat tablosunda bildirim, Hepsiburada ve WhatsApp satırları gerçeğe göre yazıldı; dashboard'a Hepsiburada notu; pilot formu artık gerçekten kaydediyor (`biz-public` → `pilot_applications`, bal küpü alanı, saatte 5 başvuru sınırı).
- **Veri:** `20261212110000_biz.sql`: `stores.business` (işletme türü), `biz_records` (tek tablo, `kind` ile: quote, lead, site, reference, selection, visit, portfolio, showing, vehicle, dealer, order, resource, booking, waitlist, service_card, price_list, delivery_check, room_try), `biz_events`, `pilot_applications`. Hepsinde RLS ve "mfa required".
- **Müşteri bağlantıları:** `web/b.html?t=TOKEN` (public.js, public-more.js, public-biz.js) ve edge function `biz-public` (oturumsuz; maliyet ve iç not dışarı çıkmaz; IP günlük tuzlu özetle sınırlanır).
- **Ortak hesaplar:** `web/assets/biz-core.js` (testleri `tests/biz.test.ts`).
- **Panel modülleri:** `panel-biz.js` (Teklif, Üretim Onayı, İş Kârı, Kaçan Satışlar, Tedarikçi Fiyatları, Teslimat Provası), `panel-biz2.js` (Calfa Site, Gelen talepler, Referans, Mağaza Seçkisi), `panel-biz3.js` (Calfa Emlak, Calfa Oto, Keşif Defteri; rehberli kamera, cihazda küçük resim, sesli not), `panel-biz4.js` (Calfa Bayi, Takvim ve opsiyon `#ajanda`, Boş Saat, Bakım Kartı).
- **Menü:** Mağaza ve bağlantı ekranında işletme türü seçilir; menü `data-g` / `data-m` ile türe göre süzülür. Arama bütün araçları her zaman bulur.
- **Site:** ana sayfada "giriş kapısı" (5 işletme türü), yeni `isletmeler.html` (biz-core ile canlı küçük örnekler), mega menüde bağlantı, yardım botunda 4 yeni kayıt.
- **Bilinçli olarak yapılmayanlar:** sanal mobilya yerleştirme ve 360° tur, kendiliğinden giden WhatsApp mesajı (ücretli API), ilan yayınlama ve ekspertiz. Fiyatlar değiştirilmedi (PDF de önce pilot sonucunu bekliyor).

### Faz 13: Set Önerici, Lansman Planı, Fiyat Deneyi

Satış araçlarına üç ürün eklendi (toplam 66). Ayrıntı: DEVIR-NOTU.md.

### Faz 12: Nakit Takvimi, Desi Düşürücü, Ölü Stok Eritici

Temel araçlara üç ürün eklendi (toplam 63). Ayrıntı: DEVIR-NOTU.md.

### Faz 11: küresel yapay zekâ PDF'i (sipariş, sektör ve ekip)

- 16 yeni araç: Sipariş Okuyucu, Mesajdan İşe, Söz Takibi, Tedarikçi Kıyas, Üçlü Kontrol, Katalog Denetimi, Şartname Asistanı, Menü Kârı, Misafir Masası, Servis Masası, Reklamdan Kâra, Yenileme Takibi, Ekip Rehberi, Şube Kontrolü, Parti Takibi, Tur Paketleyici.
- Hesaplar `web/assets/biz-core2.js` (testler `tests/biz2.test.ts`), panel `panel-biz5.js` ve `panel-biz6.js`, şube bağlantısı `public-biz2.js`, demo `dash-biz2.js`, migration `20261212120000_biz2.sql`.
- `ai-tool` fonksiyonunda `action: "biz"`; yapay zekâ yoksa kural tabanlı okuma çalışır.
- Pilot formunun ilk sorusu "Hangi işi denemek istiyorsun?".
- PDF'teki 14 zor iş bekliyor; liste DEVIR-NOTU.md içinde.
