# Calfa: devir notu

Son güncelleme: 12 Aralık 2026. Bu dosya projenin bugünkü durumunu, şimdiye kadar yapılanları, sıradaki işleri ve ileride eklenebilecekleri tek yerde toplar. Kod deposunda (`DEVIR-NOTU.md`) ve proje dosyalarında aynı kopya var.

---

## 1. Calfa nedir?

Calfa, Trendyol satıcıları için yapay zekâ destekli bir yönetim platformu (Hepsiburada desteği daha sonra gelecek). İki parçadan oluşur:

- **Tanıtım sitesi:** Ana sayfa, 66 ürünün her biri için tanıtım sayfası, yedi gruplu ürünler sayfası, fiyatlar, pilot başvurusu, yasal sayfalar ve yardım botu.
- **Demo panel (`dashboard.html`):** Kayıt olmadan örnek mağaza verisiyle bütün araçlar denenir; veri yalnızca tarayıcıda kalır.
- **Gerçek panel (`panel.html`):** Satıcı kaydolur, Trendyol API bilgilerini girer. Sorular, siparişler, ürünler, hakediş ve buybox verisi otomatik çekilir. Yaklaşık 75 ekranda iş yapılır.

Marka renkleri koyu yeşil `#14532d` ve safran `#f6b81a`. Yazı tipi Figtree.

---

## 2. Nerede ne var?

| Ne | Nerede |
|---|---|
| Kod deposu | GitHub `hsynxky/calfa`, dal `main` |
| Canlı site | https://calfa.kyhsynn.workers.dev |
| Barındırma | Cloudflare Workers. `main` dalına her push otomatik yayınlanır (Workers Builds) |
| Veritabanı, giriş, sunucu fonksiyonları | Supabase projesi `kzoeppzgjjutfthitnjp` |
| Yedek | Proje dosyalarında `calfa-app/` klasörü (kodun tam kopyası) |
| Yerel arşiv | `calfa-site.zip` (sadece yerel, yayınlanmadı) |
| E-posta (giriş e-postaları) | Resend üzerinden `lyeli.com` alan adı, Supabase Auth SMTP olarak bağlı |

### Klasör yapısı

```
web/                 Site ve panel (statik dosyalar)
  index.html, urunler.html, fiyatlar.html, pilot.html, 66 ürün sayfası, yasal sayfalar (toplam 80 html)
  panel.html         Gerçek panel
  dashboard.html     Örnek verili demo panel (#demo)
  assets/panel.js    Panelin bütün ekranları (tek dosya)
  assets/helpbot.js  Yardım botu ve bilgi tabanı (yapay zekâsız, ağ isteği yok)
  assets/app.js      Site etkileşimleri (stüdyo demo, soru demo vb.)
  sw.js, manifest    Telefona uygulama olarak kurulum (PWA) ve anlık bildirim
worker/index.js      Cloudflare Worker: /api/stt (ses→yazı), /api/fx (TCMB kuru), /api/scene (AI sahne)
supabase/migrations  Veritabanı şeması (17 dosya)
supabase/functions   Sunucu fonksiyonları (13 adet + _shared)
tests/               Otomatik testler (npm test, 72 test)
```

### Sunucu fonksiyonları (Supabase Edge Functions)

| Fonksiyon | Görevi |
|---|---|
| `connect-store` | Trendyol API bilgilerini doğrular ve Vault'a şifreli kaydeder |
| `poll-questions` | 5 dakikada bir soruları çeker, cevap taslağı üretir, veriyi tazeler |
| `answer-question` | Onaylanan cevabı Trendyol'a gönderir (sahip, yönetici, müşteri hizmetleri) |
| `sync-products` | Onaylı ürünleri ve varyantları çeker |
| `store-sync` | Sipariş, iade, buybox verisini çeker ("Trendyol'dan güncelle") |
| `finance-sync` | Cari hesap ekstresi, hakediş kayıtları |
| `price-update` | Fiyat ve stok gönderimi (sadece satıcı onayıyla) |
| `ai-tool` | İlan yazarı, Calfa'ya sor, iade analizi, çeviri |
| `ai-extra` | Yorum analizi, anahtar kelime önerisi |
| `ai-check` | Yapay zekâ bağlantı kontrolü |
| `automation` | 5 dakikada bir: anlık bildirim, otomatik buybox fiyatı, hatırlatmalar, stok ve reklam kuralları, haftalık rapor |

### Zamanlanmış işler (pg_cron)
- `poll-questions`: 5 dakikada bir.
- `calfa-automation`: 5 dakikada bir. Gizli anahtar Vault'ta (`calfa_cron_secret`), elle girilmez.

### Ortam değişkenleri ve sırlar (Supabase panelinde)
- `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `ANTHROPIC_API_KEY`, `CALFA_MODEL`: Taslak üreten yapay zekâ.
- `AI_DAILY_LIMIT`: Mağaza başına günlük yapay zekâ isteği (varsayılan 60).
- `TRENDYOL_ENV`: `stage` ise Trendyol test ortamı kullanılır.
- `RESEND_API_KEY`: **Henüz yok.** Eklenirse haftalık rapor e-postası çalışmaya başlar.
- `REPORT_FROM`, `SITE_URL`: İsteğe bağlı. Varsayılanlar `Calfa <calfa@lyeli.com>` ve canlı site adresi.

Satıcıların Trendyol anahtarları kodda tutulmaz. Satıcı kendisi girer, Vault'ta şifreli saklanır.

---

## 3. Şimdiye kadar yapılanlar

### Site
- Ana sayfa, 66 ürün sayfası, `urunler.html` (yedi grup: Temel 12, Satış 12, Büyüme ve ekip 8, Teklif ve saha 8, Site/ilan/takvim 9, Sipariş ve alım 8, Sektör ve ekip 9), fiyatlar, pilot başvurusu.
- Ürünler menüsü iki bölmeli: solda yedi grup (fare kısa süre durunca açılır, çapraz geçişte karışmaz), sağda iki sütun. Ürünün üstüne gelince küçük önizleme açılır ve yalnızca aynı sütundaki alttaki ürünler kayar. Menünün beyaz alanı sabit boyda (520 px), esnemez.
- Ana sayfada "Yeni: set, lansman ve fiyat deneyi", "Yeni: para, kargo ve stok" ve dört işletme grubu bölümü; her araç önizlemeli kartla.
- Yasal sayfalar: KVKK, gizlilik, kullanım şartları, güvenlik. **Hepsi taslak, avukat kontrolü gerekir.**
- Logo, yardım botu (sağ altta, mikrofonla yazma destekli, Whisper ile ses→yazı), soru-cevap ve stüdyo demoları.
- Örnek verilerde gerçek şirket adı kullanılmadı, "Örnek" olarak işaretli.
- Ürün sayfalarındaki "Panelde" rozetleri kaldırıldı.
- Ürün sayfalarındaki vaatler panelle karşılaştırıldı. Yapılamayanların metni gerçeğe uyduruldu (bölüm 5).
- Soru cevaplama süresi her yerde **12 saat** olarak düzeltildi (önceden 9 saat yazıyordu).

### Panel (yaklaşık 75 ekran)
**Temel araçlar**
- **Özet:** 7 günlük ciro, kâr, sipariş, bekleyen soru, mağaza sağlığı, haftanın tek işi.
- **Sorular:** Taslak, kaynak gösterme, yasaklı kelime kontrolü, 10–2.000 karakter sınırı, onaylı ve otomatik mod.
- **SSS:** Onaylı mağaza bilgileri.
- **Ürünler ve kâr:** Maliyet girişi, birim kâr, kârlılık listesi.
- **Kâr hesabı** ve **Satışlar:** Muhasebe CSV'si. Trendyol dışı satışlar elle eklenebilir.
- **Hakediş kontrolü:** Ekstre ile siparişler karşılaştırılır, itiraz listesi CSV olarak iner.
- **Stok tahmini.**
- **Kargo ve iade:** Kargoya verilmemiş ve teslimi geciken paketler, müşteri mesajı taslağı (kopyalanır).

**Satış araçları**
- **Fiyat alarmı:** Buybox takibi ve fiyat önerisi. Gönderilen fiyat 30 dakika içinde geri alınabilir. Otomatik buybox fiyatı kuralı taban fiyata ve en az kâra uyar.
- **Toplu düzenleme:** Kategori ve marka filtresi, fiyat ve stok değişikliği, Excel/CSV ile içe ve dışa aktarma.
- **Kampanya hesaplayıcı.**
- **İlan yazarı**, **Anahtar kelime** (İlan yazarına aktarılır), **E-ihracat** (TCMB kuru, 6 dile çeviri, beden tablosu).
- **Pazar araştırması:** Yapıştırılan rakip fiyatlarından ortanca fiyat ve aralık çıkarır.
- **Rakip takibi:** Buybox ve fiyat geçmişi.
- **Reklam yöneticisi:** Rapor yükleme, net kâr hesabı, günlük bütçe sınırı uyarısı.
- **Stüdyo:** Tarayıcıda arka plan temizleme, 10 hazır mod, story ve post ölçüleri, AI sahne (kişi başı günde 10).
- **Stüdyo video:** Tarayıcıda MP4 ya da WebM üretir.

**Büyüme ve ekip**
- **Mağaza puanı koçu:** Haftalık karşılaştırma var.
- **Yorum ve iade analizi**, **Sezon takvimi** (hatırlatma kurulabilir), **Haftalık rapor**, **Muhasebe** (KDV özeti), **Calfa'ya sor**.
- **Otomatik kurallar:** Düşük stok, buybox kaybı, zarar, iade artışı, bekleyen soru, stok bitiş günü, reklam bütçesi, otomatik buybox fiyatı.
- **Ekip:** Rolleri sahip, yönetici, müşteri hizmetleri ve izleyici. "Kim ne yaptı" kaydı var.
- **Bildirimler:** Anlık bildirim (Web Push, ücretsiz) ve sessiz saatler. Ayrıca WhatsApp'ta paylaşılabilen günlük özet, haftalık e-posta ayarı ve yaklaşan hatırlatmalar listesi.
- **Telefona kur (PWA).**

### Güvenlik ve kurallar
- Bütün tablolarda satır düzeyi güvenlik (RLS) açık. Roller `can_read`, `can_write` ve `can_answer` ile kontrol edilir.
- Fiyat ve stok değişikliği yalnızca onayla gönderilir. Taban fiyatın altı, %50'den büyük değişiklik ve bilinmeyen barkod reddedilir.
- Calfa müşteriye kendisi mesaj göndermez, kampanyaya kendisi katılmaz, reklam bütçesini kendisi değiştirmez.

### Bilinçli olarak yapılmayanlar (ücretli oldukları için)
- Kendiliğinden giden WhatsApp mesajı (Meta'nın ücretli API'si). Yerine ücretsiz anlık bildirim var.
- SMS ya da telefonla doğrulama (Twilio).
- Sesli cevap veren bot.
- E-fatura kesimi (özel entegratör gerekir).
- Özel alan adı.

Kural şu: **"Ücretsiz bir seçenek yoksa yapmıyoruz."**


### Pazaryeri dışındaki işler (Faz 10, ürün araştırması PDF'i)

- Panelde işletme türü seçilince (Mağaza ve bağlantı) menüde yeni gruplar açılır: İşler ve teklif, Site ve talepler, Saha, Takvim ve tekrar. Pazaryeri satıcısında bu gruplar gizlidir, arama yine bulur.
- Müşteriye giden her şey `b.html?t=...` bağlantısıdır (teklif, site, seçki, bayi, bakım kartı, teslimat provası, boş saat). Bu sayfalar `biz-public` fonksiyonuyla konuşur; maliyet, iç not, müşteri adı ve telefonu dışarı verilmez.
- Pilot başvuruları Supabase'de `pilot_applications` tablosunda (Table Editor'dan bakılır).
- Kamera ve fotoğraflar: özgün kareler kullanıcının cihazına indirilir, sunucuya yüklenmez; küçük resimler tarayıcıda (IndexedDB) durur. Site ve referans fotoğrafları küçültülüp kayda gömülür.
- Sesli not, yardım botundaki aynı sunucu tarafı tanımayı kullanır (`/api/stt`).
- **Canlı denenmedi:** `biz-public` fonksiyonu ve pilot formu geliştirme ortamından Supabase'e erişilemediği için yalnızca taklit sunucuyla denendi. İlk gerçek kullanımda bir teklif bağlantısı açıp seçim yapmak, bir de pilot formu doldurmak yeterli kontrol olur.

### Sipariş, sektör ve ekip araçları (Faz 11, küresel yapay zekâ PDF'i)

- **16 yeni araç** (panelde "Sipariş, alım ve söz", "Sektör araçları", "Kontrol ve ekip" grupları): Sipariş Okuyucu `#siparis`, Mesajdan İşe `#mesaj`, Söz Takibi `#soz`, Tedarikçi Kıyas `#kiyas`, Üçlü Kontrol `#uclu`, Katalog Denetimi `#katalog`, Şartname Asistanı `#sartname`, Menü Kârı `#menu`, Misafir Masası `#misafir`, Servis Masası `#servis`, Reklamdan Kâra `#reklamkar`, Yenileme Takibi `#yenileme`, Ekip Rehberi `#rehber`, Şube Kontrolü `#sube`, Parti Takibi `#parti`, Tur Paketleyici `#tur`.
- **Kod:** hesaplar `web/assets/biz-core2.js` (testleri `tests/biz2.test.ts`, PDF'teki örneklerle), ekranlar `panel-biz5.js` ve `panel-biz6.js`, şube bağlantı sayfası `public-biz2.js`, demo `dash-biz2.js`, site sayfaları (16 ayrı `*.html`), `urunler.html#grp-4`, mega menüde ikinci grup, arama kataloğu.
- **Veri:** `20261212120000_biz2.sql` (uygulandı): `biz_records.kind` artık serbest küçük harf kod; `stores.business` için restoran, otel, uretim, tur, zincir, uyelik; pilot formuna `try_job` ve `monthly_volume`.
- **Pilot formu:** ilk soru "Hangi işi denemek istiyorsun?"; hacim sorusu seçilen işe göre değişir. Pazaryeri soruları yalnızca pazaryeri seçilince görünür.
- **Yapay zekâ isteğe bağlı:** `ai-tool` fonksiyonuna `action: "biz"` eklendi (order, message, rfp, guest, guide). Anahtar yoksa ya da hata olursa ekranlar kural tabanlı okumayla çalışır. Tutar, adet, tarih ve eşleşmeyi her zaman kural kontrol eder; yapay zekâ yalnızca metni alanlara ayırır.
- **PDF dosyası:** tarayıcıda PDF okuyucu kütüphanesi yüklenemediği için PDF metni kopyalanıp yapıştırılır; Excel hücreleri de yapıştırılır, `.csv` ve `.txt` dosyası doğrudan okunur.
- **Site düzeni:** Ürünler menüsü iki bölmeli (7 grup; üzerine gelince küçük önizleme). `urunler.html#g-N` yalnızca o grubu gösterir (N: 0 Temel, 1 Satış, 2 Büyüme, 3 Teklif ve saha, 4 Site/ilan/takvim, 5 Sipariş ve alım, 6 Sektör ve ekip). Ana sayfada `#isletme-araclari` bölümü 34 işletme aracını önizlemeyle gösterir. Yardım botunda her yeni araç için kayıt (`b2_*`).
- **Yayın:** `ai-tool` (sürüm 3) ve `biz-public` (sürüm 3, şube kontrolü gönderimi) Supabase'e yüklendi; geliştirme ortamından Supabase'e erişim kapalı olduğu için yalnızca taklit sunucuyla denendi.

### Para, kargo ve stok araçları (Faz 12)

Üç yeni temel araç; Temel araçlar grubu 12 araca, toplam 63 araca çıktı. Hesaplar `web/assets/biz-core3.js` (CALFA_BIZ3) içinde, testleri `tests/biz3.test.ts`. Demo `dash-biz3.js`, panel `panel-biz7.js`. Yeni tablo gerekmedi: kayıtlar `biz_records` (cash_plan, box_plan) içinde.

- **Nakit Takvimi** (`nakit-takvimi.html`, panel `#nakit`): Trendyol hakedişlerinin ödeme günleri (settlements.payment_date) ve satıcının girdiği ödemeler (aylık/haftalık tekrar) gün gün işlenir. İlk eksi gün, gereken tutar, en büyük çıkış. Satış tahmini eklenmez.
- **Desi Düşürücü** (`desi-dusurucu.html`, panel `#desi`): desi = en x boy x yükseklik / 3000 (bölen değiştirilebilir), ağırlık büyükse ağırlık. Ürün her yönde döndürülür, dolgu payı eklenir. Kargo tablosunu satıcı girer. Barkod yazılırsa son 30 günün satışı aylık adet olur.
- **Ölü Stok Eritici** (`olu-stok.html`, panel `#olustok`): son N gün satışsız ya da stoku 180 günden uzun yeten ürünler; bağlı para, aylık tutma maliyeti (varsayılan %2). Taban fiyat = maliyet / (1 - komisyon). İndirim payı varsa yeni fiyat, yoksa çok satanla set, yoksa eritme. Fiyat yalnızca iki kez onaylanınca mevcut `price-update` fonksiyonuyla gider.

### Satış deneyleri (Faz 13)

Satış araçlarına üç araç; grup 12 araca, toplam 66 araca çıktı. Hesaplar yine `biz-core3.js` (bundlePairs, launchPlan, priceTest, testSchedule, armUnits), testler `tests/biz3.test.ts`, demo `dash-biz3.js`, panel `panel-biz7.js`. Kayıtlar `biz_records` (launch_plan, price_test).

- **Set Önerici** (`set-onerici.html`, panel `#setoner`): son 90 günün siparişlerinde aynı siparişte geçen çiftler, iki yönlü oran ve lift. Set fiyatı indirimli toplam; komisyon sonrası iki maliyetin altına inmez. İlan açmaz, set metnini kopyalar.
- **Lansman Planı** (`lansman-plani.html`, panel `#lansman`): başlangıç fiyatı rakip medyanının %95'i (taban altıysa tabanın %2 üstü), 15. günden medyan ile hedef marj fiyatının büyüğü (medyanın %115'ini aşarsa %110). Reklam bütçesi %40/%40/%20. 10 maddelik iş listesi, işaretlenebilir.
- **Fiyat Deneyi** (`fiyat-deneyi.html`, panel `#fiyatdeney`): haftalık dönüşümlü A/B takvimi, adetler sipariş satırlarından. Günlük net kâr karşılaştırılır; her kolda 7 gün ve 20 satış yoksa "henüz erken", fark %10'dan küçükse berabere. Bu haftanın fiyatı iki onayla `price-update` ile gider.

### Bekleyen zor projeler (PDF'teki 14 iş)

Bunlar ücretli servis, resmî entegrasyon, lisans ya da insan kararı gerektirdiği için şimdi yapılmadı. Yanlarında bugün atılan ilk adım var.

| İş | Neden bekliyor | Bugün olan ilk adım |
|---|---|---|
| WhatsApp, Instagram, e-posta ile tam otomatik satış | Resmî WhatsApp API ücretli, Meta onayı gerekiyor | Mesajdan İşe: mesaj yapıştırılır, kayıt açılır, cevap elle gönderilir |
| 7/24 sesli resepsiyon | Telefon hattı ve sesli arama servisi ücretli | Misafir Masası yazılı mesajlarla çalışır |
| Gerçek zamanlı otel ve kiralama sistemi | Kanal yöneticisi ve OTA bağlantıları gerekiyor | Takvim ve opsiyon, Tur Paketleyici |
| Çift yönlü ERP ve stok | Her ERP için ayrı entegrasyon ve test | Sipariş Okuyucu ve Üçlü Kontrol CSV ile çalışır |
| e-Fatura ve tam muhasebe | Özel entegratör ve mali mühür gerekiyor | Muhasebe ekranı CSV ve KDV özeti verir |
| Canlı rota planlama | Harita ve trafik servisleri ücretli | Söz Takibi tarih çakışmasını gösterir |
| Otomatik ilan yayınlama | Portal API'leri kapalı ya da sözleşmeli | Calfa Emlak ve Calfa Oto bilgileri derler, ilanı kullanıcı yayınlar |
| Kesin ölçülü 3B yerleşim | Cihaz sensörü ve ölçüm doğruluğu garanti edilemez | Teslimat Provası ve Evimde Gör yaklaşık kontrol yapar |
| Endüstriyel kusur ve arıza tespiti | Etiketli veri ve sahada doğrulama gerekiyor | Şube Kontrolü fotoğraf kanıtı toplar, kararı insan verir |
| Fiyat ve reklam bütçesini kendiliğinden yöneten sistem | Yanlış kararın maliyeti yüksek | Reklamdan Kâra ve fiyat önerileri onayla uygulanır |
| Klinik karar ve tanı | Tıbbi cihaz mevzuatı | Yapılmayacak; yalnızca randevu ve hatırlatma |
| Kredi, sigorta ve otomatik hasar kararı | Lisans ve düzenleme | Yapılmayacak |
| Aday eleme ve öğrenci kabulü | Ayrımcılık riski, insan kararı şart | Ekip Rehberi yalnızca iç belgeleri yanıtlar |
| Hukuki karar ve otomatik sözleşme onayı | Avukatlık mevzuatı | Şartname Asistanı maddeleri ayırır, uygunluk kararı kullanıcıda |

---

## 4. Sıradaki işler (öncelik sırasıyla)

1. **Gerçek mağazayla pilot.** En önemli adım. Bir Trendyol mağazası bağlanıp şunlar gerçek veriyle denenmeli:
   - soru çekme ve gönderme,
   - sipariş ve iade senkronu,
   - buybox isteğindeki `storeFrontCode: TR` başlığı (gerçek mağazayla hiç denenmedi),
   - hakediş ekstresinin işaretleri. Trendyol borç/alacak işaretini belgelemiyor; ilk kullanımda rakamlar ekstreyle karşılaştırılmalı.
   - fiyat gönderimi ve geri alma.
2. **Haftalık rapor e-postası.** Kod hazır, yayında. **Karar bekliyor:** thread'deki "Resend anahtarı oluşturayım mı?" kartı cevaplanmadı. Resend'de yalnızca gönderim yetkili bir anahtar oluşturup Supabase'e `RESEND_API_KEY` sırrı olarak eklemen yeterli. Resend'in ücretsiz katmanında ayda 3.000 e-posta var.
3. **Yasal sayfalar.** KVKK, gizlilik ve kullanım şartları taslak; yayından önce bir avukata kontrol ettirilmeli.
4. **Hepsiburada bağlantısı.** Sitede her yerde "yakında" yazıyor. Merchant API ile soru, sipariş, ürün ve buybox eklenecek. Panelin yapısı buna hazır.
5. **Ödeme ve abonelik.** Fiyatlar sayfası var ama ödeme altyapısı yok. Başlangıçta havale ve elle aktivasyon ücretsiz bir yol.
6. **Özel alan adı.** Şu an `workers.dev` adresinde. Alan adı alınırsa Cloudflare'e bağlanır, `SITE_URL` güncellenir.

---

## 5. Sitede vaadi düzeltilen konular (ileride yapılabilir)

Bunlar sitede önceden vaat ediliyordu. Ücretsiz ya da yasal bir yolu olmadığı için metinleri düzeltildi:

| Konu | Neden yok | Nasıl eklenebilir |
|---|---|---|
| Siteleri tarayan pazar araştırması (Akakçe, n11, Amazon) | Kazıma (scraping) kurallara aykırı olabilir, ücretli veri servisi gerekir | Resmî fiyat API'si ya da ücretli veri sağlayıcı |
| Rakip mağaza takibi (yeni ürün, kampanya, yorum) | Trendyol API'si rakip mağaza vermez | Aynı şekilde dış veri gerekir |
| Kampanya davetleri listesi | Trendyol API'sinde yok | Trendyol açarsa doğrudan eklenir |
| E-fatura kesme, muhasebe programına aktarma | Entegratör ücretli | Paraşüt, Logo gibi programların API'leri ya da entegratör anlaşması |
| Toplu başlık ve açıklama düzenleme | Trendyol'da ürün güncelleme onay sürecine girer, risk yüksek | Ürün güncelleme API'siyle, tek tek onaylı |
| Stüdyo'da açı seti, hayalet manken, doku, renk varyantı | Güçlü görüntü modeli gerekir | Ücretli görüntü modeli bütçesi olursa |
| Geçen yılın satışına göre sezon hazırlığı | API sadece son dönemi veriyor | Calfa'da bir yıl veri birikince kendiliğinden mümkün |

---

## 6. Eklenebilecek yeni fikirler

12 Aralık'ta eklenenler: aylık kâr/ciro hedefi (Özet ve Haftalık rapor), hazır cevap şablonları (SSS ve Sorular), tedarikçi rehberi ve tedarikçiye göre ayrılan sipariş mesajı (Stok tahmini), indirim kaydı CSV'si (Fiyat alarmı), iade analizinden İlan yazarına aktarım, tüm mağazalar özeti (Özet).

Rakip araştırmasından sonra eklenenler (ayrıntı `RAKIP-ARASTIRMASI.md`): Trendyol hizmet bedeli ve stopaj (Kâr hesabı), tarife analizi (Kampanya hesaplayıcı), satışı duran ürünler (Özet), yavaş dönen stok (Stok tahmini), kategori ve marka kârlılığı (Satışlar), iki adımlı giriş (Ekip ve yetkiler).

**Kaçak Avcısı (12 Aralık):** Panelde `Kaçak Avcısı` sayfası ve Özet kartı. Son 30 günde mağazadan sızan parayı TL olarak bulur, itiraz metni hazırlar. Gerçek ekstreyle doğrulanmalı (hakediş işaretleri pilotta kontrol edilecek).

Fikir belgesinin geri kalanı da eklendi (12 Aralık): Onay kutusu, Soru doktoru, "Ya şöyle olursa?" kâr simülatörü, İade Kalkanı (paketleme videosu kanıtı), Fotoğraftan yayına (yeni `ai-photo` fonksiyonu), Yapay zekâ vitrini (ilan puanı). Ayrıntı README Faz 9.

Sıradaki: Fotoğraftan yayına için Trendyol'a doğrudan ürün oluşturma (kategori özelliklerini Trendyol'un listesinden çekip eşleştirmek gerekiyor), Onay kutusu sayısının menüde her açılışta görünmesi.

Hâlâ yapılabilecekler:
- **Telegram uyarısı** (bot ücretsiz) ve **saatlik planlı kampanya fiyatı** (otomasyona plan tablosu eklenir).
- **Geciken ödeme uyarısı, teslim sözü önerisi, salt okuma ChatGPT/Claude bağlantısı:** pilot verisinden sonra.
- **Kâr hedefinin haftalık rapor e-postasına eklenmesi** (panelde var; e-posta anahtarı gelince `automation` fonksiyonuna eklenir).
- **Tedarikçi siparişi geçmişi:** Verilen siparişleri kaydedip teslimi takip etmek.
- **n11, Amazon TR, Shopify:** Sitede "Sırada" olarak duruyor.

## 7. Teknik notlar (geliştirici için)

- **Test:** `npm test` (72 test). Kâr formülü `supabase/functions/_shared/tools.ts` dosyasında, panel aynı formülü kullanır. Otomasyonun yan etkisiz parçaları `automation/reprice.ts` ve `automation/extra.ts` dosyalarında, testleriyle birlikte.
- **Yayın:** `main` dalına push → Cloudflare otomatik derler. Derleme durumu GitHub'da commit'in check-runs bölümünde görünür.
- **Veritabanı değişikliği:** Yeni migration dosyası eklenir ve Supabase'e uygulanır.
- **İki adımlı giriş:** `20261212090000_mfa.sql` tüm tablolara kısıtlayıcı "mfa required" politikası ekler. Yeni tablo eklenince bu politika o tabloya da eklenmeli (migration'daki döngü yeniden çalıştırılabilir).
- **ai-photo fonksiyonu:** Supabase'e yüklenen sürümde `_shared/draft.ts` sadece `PROVIDER` satırını içerir (fonksiyon taslak üretmez). Depodaki tam `draft.ts` ile yeniden yüklemek de sorun çıkarmaz.
- **Panel kodu:** `web/assets/panel.js` tek dosya. Ekranlar `VIEWS` haritasında, adres `panel.html#ekran` biçiminde.
- **Arama listesi:** `web/assets/catalog.js` hem sitedeki hem paneldeki aramayı besler. Yeni ekran ya da ürün eklenince bu dosyaya bir satır ekle.
- **Ücretsiz katmanlar:** Supabase free, Cloudflare Workers free, Workers AI (Whisper ve FLUX sahne, günlük kotası var), Resend free.
- **Açık kontrol:** Workers AI ücretsiz kotası aşılırsa sahne üretimi ve ses→yazı o gün durur. Sınır panelde kullanıcıya bildirilir.

---

## 8. Hesaplar ve erişim (kontrol listesi)

Abonelik bitse bile bunlar senin hesaplarında kalır:

- [ ] GitHub: `hsynxky/calfa` deposu
- [ ] Cloudflare: `calfa` Worker'ı ve otomatik derleme
- [ ] Supabase: `kzoeppzgjjutfthitnjp` projesi. Ücretsiz projeler 7 gün kullanılmazsa duraklatılabilir; panelden tek tıkla yeniden açılır.
- [ ] Resend: `lyeli.com` alan adı (giriş e-postaları)
- [ ] Yapay zekâ anahtarı (Gemini ya da Claude), Supabase sırlarında

Kodun tamamı GitHub'da ve proje dosyalarındaki `calfa-app/` yedeğinde duruyor. Başka bir geliştirici ya da yeni bir Claude oturumu bu dosyayı ve README'yi okuyarak devam edebilir.

---

## 9. Kısa özet: yapılanlar ve bundan sonrası

### Bugüne kadar (özet)
- **Faz 1-9:** Tanıtım sitesi, gerçek panel (Supabase + Trendyol API), demo panel, yardım botu, stüdyo, otomasyonlar, ekip rolleri, iki adımlı giriş, PWA, rakip araştırmasından gelen eklemeler, Kaçak Avcısı.
- **Faz 10-11:** Pazaryeri dışındaki işletmeler için 34 araç (teklif, saha, site, ilan, takvim, sipariş, sektör). Zor 14 iş ertelendi (bölüm 3).
- **Site düzeni (12 Aralık):** İki bölmeli Ürünler menüsü, grup sayfaları (`urunler.html#g-N`), ana sayfa önizlemeleri, menü hareket düzeltmeleri.
- **Faz 12:** Nakit Takvimi, Desi Düşürücü, Ölü Stok Eritici.
- **Faz 13:** Set Önerici, Lansman Planı, Fiyat Deneyi.

### Bundan sonra yapmak istediklerim (öncelik sırasıyla)
1. **Gerçek mağazayla pilot** (bölüm 4, madde 1). Özellikle hakediş işaretleri, buybox başlığı, fiyat gönderme/geri alma. Yeni araçlardan Nakit Takvimi (ödeme günleri), Ölü Stok Eritici ve Fiyat Deneyi (sipariş adetleri) gerçek veriyle kontrol edilmeli.
2. **Resend kararı:** Cevap gelirse yalnızca gönderim yetkili anahtar açılır, kullanıcı Supabase'e `RESEND_API_KEY` olarak ekler. Ücretsiz.
3. **Yasal sayfaların avukat kontrolü.**
4. **Ödeme:** Başta havale ve elle aktivasyon (ücretsiz). Kart altyapısı sonra.
5. **Hepsiburada bağlantısı** (Merchant API). Sitede "yakında".
6. **Fotoğraftan yayına için Trendyol'a doğrudan ürün oluşturma** (kategori özelliği eşleştirmesi).
7. **Küçük ücretsiz eklemeler:** Telegram uyarısı, saatlik planlı kampanya fiyatı, tedarikçi sipariş geçmişi, Set Önerici'den doğrudan set ilanı taslağı (Trendyol ürün oluşturma gelince), Fiyat Deneyi haftası değişince anlık bildirim.
8. **Sonra:** n11, Amazon TR, Shopify; özel alan adı (satın alma kullanıcının kararı).

### Yapılmayacaklar (kural: ücretsiz seçenek yoksa yapmıyoruz)
Ücretli WhatsApp API, SMS/telefon doğrulama, sesli bot, e-fatura entegratörü, ücretli veri kazıma. Klinik, kredi/sigorta, aday eleme ve hukuki karar araçları hiç yapılmayacak.

### Yeni bir oturum nasıl devam eder?
1. Bu dosyayı ve `README.md`'yi oku.
2. `npm test` ile testleri çalıştır (72 test).
3. Yeni araç eklerken izlenen yol: hesap `web/assets/biz-core*.js` + test, ürün sayfası (stok-tahmini.html şablonu), demo `dash-biz*.js` ve `dashboard.html` menüsü, panel `panel-biz*.js` ve `panel.html` menüsü, Ürünler menüsü (74+ html'deki mega), `urunler.html`, ana sayfa, `catalog.js`, `helpbot.js`.
4. `main`'e push otomatik yayınlar; derleme sonucu commit'in check-runs bölümünde.
