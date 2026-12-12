# Calfa rakip ve pazaryeri araçları araştırması

Tarih: 12 Aralık 2026. Kaynak: rakiplerin kendi web sayfaları, pazaryerlerinin satıcı duyuruları ve yardım sayfaları. Fiyatlar sayfalarda yazanlardır, değişebilir.

Amaç: Türkiye'de ve yurt dışında pazaryeri satıcılarına sunulan araçları çıkarmak, Calfa'da eksik olanları bulmak ve **ücretsiz yapılabilenleri hemen panele eklemek.**

---

## 1. Kısa sonuç

- Türkiye'deki rakiplerin neredeyse tüm "temel" özellikleri Calfa'da zaten vardı: kâr hesabı, soru cevaplama, buybox, otomatik fiyat, stok tahmini, hakediş kontrolü, iade analizi, ekip ve roller, çoklu mağaza.
- Bu araştırmadan sonra 7 eksik özellik ücretsiz olarak eklendi (bölüm 4).
- Geriye kalan farkların çoğu **kazıma (scraping), ücretli veri ya da Trendyol API'sinde olmayan veri** gerektiriyor. Bunlar bölüm 5'te, nedenleriyle birlikte.
- Calfa'nın güçlü olduğu yerler: Türkçe yapay zekâ cevap taslakları, ürün stüdyosu ve video, Calfa'ya sor sohbeti, mevzuat bilgi bankası ve hepsinin tek panelde olması. Rakiplerin çoğu bunlardan sadece birkaçını sunuyor.

---

## 2. İncelenen araçlar

### 2.1 Türkiye: satıcı analiz ve otomasyon araçları

| Araç | Öne çıkan özellikler | Fiyat (aylık) |
|---|---|---|
| Pazarbaz | "Ne satarım" ürün araştırması, Chrome eklentisi, rakip satış tahmini, stopajlı kâr hesabı, takip listesi, Trendyol API ile mağaza paneli, pazaryerleri arası fiyat karşılaştırma, arama sırası takibi, ChatGPT/Claude bağlantısı, mobil uygulama | 500 – 1.000 TL |
| KarPanel | 20 özellik: fazla kesinti tespiti, geciken ödeme kontrolü, ceza takibi, teslim sözü önerisi, yayından düşen ürün tespiti, muhasebeci Excel'i, mağaza sağlık puanı, kampanya simülatörü, yorum analizi, yapay zekâ içerik | 349 – 1.299 TL |
| Melontik | Trendyol + Hepsiburada; rakip mağaza, reklam ve influencer takibi, Chrome eklentisi, mobil uygulama, desi kontrolü, rapor e-postaları, e-fatura (KolayBi), iki adımlı giriş | 599 – 2.899 TL |
| SellBox | "Otopilot" fiyatlandırma, rakip stoğu bitince uyarı, yapay zekâ soru cevaplama, iade kutusu | – |
| Buybox Panel | Alt/üst sınırlı ve adımlı otomatik fiyat, Telegram/WhatsApp uyarısı, saatlik kampanya indirimi, yapay zekâ cevap | 299 – 999 TL |
| Satıcıyız | Komisyon tarifesi analizi, avantajlı ürün etiketi ve flaş tarife analizi, eksik ödeme, iade riski, çoklu mağaza ve ekip, kategori raporu, duyurular | – |

### 2.2 Türkiye: entegratörler

Sentos, Dopigo, Entegra, Sopyo, StockMount, KolayBi ve benzerleri. Sipariş, stok ve fiyat eşitleme, e-fatura, kargo etiketi, toplu fiyat. Yaklaşık 900 TL/ay ile 35.250 TL/yıl arası.

Bu araçlar "operasyon" tarafında. Calfa'nın odağı analiz ve yapay zekâ. Pilot sonrası bir entegratörle iş birliği (onlardan veri, Calfa'dan analiz) düşünülebilir.

### 2.3 Pazaryerlerinin kendi araçları

| Pazaryeri | Araç | Ne yapıyor |
|---|---|---|
| Trendyol | "Ortak" dijital asistan, Trendyol LLM, yapay zekâ talep analizi | Satıcı paneli içinde soru-cevap, 10 dilde içerik, kategori talep önerileri |
| Hepsiburada | HepsiAd | Sponsorlu üründe yapay zekâ teklif, Dönüşüm Skoru |
| Amazon | Seller Assistant, Creative Studio | Stok ve yavaş dönen ürün uyarısı, hesap sağlığı, uyumluluk, büyüme ve sezon planı, reklam görseli |
| Shopify | Magic / Sidekick | İçerik üretimi, arka plan silme ve sahne, gelen kutusunda önerilen cevaplar, mağaza verisine soru sorma, onaylı işlemler |

Not: Pazaryeri araçları ücretsiz ama sadece kendi pazaryerinde çalışıyor ve Türkçe kâr hesabı yapmıyor. Calfa'nın farkı bütün mağazayı kâr açısından tek yerde göstermesi.

### 2.4 Yurt dışı (Amazon satıcı araçları)

Helium 10, Jungle Scout, Sellerboard ve benzerleri:
- ürün araştırması ve satış tahmini,
- anahtar kelime araçları, ilan yazarı,
- reklam (PPC) otomasyonu ve saat dilimine göre teklif,
- gelir-gider tablosu (P&L), müşteri yaşam boyu değeri,
- stok tahmini,
- kayıp ve hasarlı ürün için iade talebi (reimbursement),
- yorum isteme otomasyonu.

---

## 3. Calfa ile karşılaştırma

| Özellik | Rakiplerde | Calfa'da |
|---|---|---|
| Ürün bazlı net kâr | Hepsinde | Var |
| Stopaj ve hizmet bedeli | Pazarbaz, KarPanel | **Eklendi** |
| Komisyon tarifesi / avantajlı ürün analizi | Satıcıyız | **Eklendi** (Kampanya hesaplayıcı) |
| Kampanya simülatörü | KarPanel | Var |
| Hakediş ve eksik ödeme kontrolü | KarPanel, Satıcıyız | Var (Hakediş kontrolü) |
| Yayından düşen ürün | KarPanel | **Eklendi** (Satışı duran ürünler) |
| Yavaş dönen stok | Amazon Seller Assistant | **Eklendi** |
| Kategori ve marka raporu | Satıcıyız | **Eklendi** |
| Mağaza sağlık puanı | KarPanel | Var (Mağaza puanı) |
| Otomatik fiyat (alt/üst sınır) | Buybox Panel, SellBox | Var (Otomatik kurallar) |
| Yapay zekâ soru cevap | Çoğunda | Var |
| Yorum analizi | KarPanel | Var |
| Rapor e-postası | Melontik | Var (anahtar bekliyor) |
| Çoklu mağaza ve ekip rolleri | Satıcıyız, Melontik | Var |
| İki adımlı giriş | Melontik | **Eklendi** |
| Ürün görseli ve video stüdyosu | Amazon, Shopify | Var |
| Mobil | Pazarbaz, Melontik (uygulama) | Var (yüklenebilir web uygulaması ve anlık bildirim) |
| Hepsiburada | Melontik | Yakında |
| Rakip satış tahmini, arama sırası | Pazarbaz, Helium 10 | Yok (bölüm 5) |
| Chrome eklentisi | Pazarbaz, Melontik | Yok (bölüm 5) |
| E-fatura | Entegratörler, Melontik | Yok (bölüm 5) |

---

## 4. Bu araştırmadan sonra panele eklenenler

1. **Trendyol hizmet bedeli ve stopaj (Kâr hesabı).** Tek tıkla 13,19 TL hizmet bedeli (10,99 TL + KDV) "diğer giderler"e eklenir. Stopaj (KDV hariç fiyatın %1'i) ayrıca gösterilir; vergiden mahsup edildiği için net kârdan düşülmez.
2. **Tarife analizi (Kampanya hesaplayıcı).** Trendyol'un avantajlı ürün ve flaş tarifelerindeki gibi 4 fiyat ve komisyon bandını girersin. Her bantta net kâr hesaplanır, en kârlısı işaretlenir ve aynı kârı almak için kaç kat satış gerektiği yazar.
3. **Satışı duran ürünler (Özet).** Son 30 günde satmış ama şu an satışta olmayan ya da stoğu biten ürünler. Yayından düşen ürünü fark etmeye yarar.
4. **Yavaş dönen stok (Stok tahmini).** Bu hızla 90 günden uzun yetecek ürünler ve bunlara bağlı sermaye (stok × maliyet). Kampanyaya bağlantı verir.
5. **Kategori ve marka kârlılığı (Satışlar).** Ciro, adet, net kâr ve marj kategoriye ve markaya göre.
6. **İki adımlı giriş (Ekip ve yetkiler).** Google Authenticator gibi bir uygulamayla açılır. Açıksa girişte 6 haneli kod sorulur. Veritabanı da kodsuz oturuma veri vermez.
7. Hepsi ücretsiz: ek servis yok, mevcut Trendyol verisi ve Supabase kullanılıyor.

---

## 5. Ücretsiz yapılamayanlar ve nedenleri

| Özellik | Neden şimdi yok | Nasıl olabilir |
|---|---|---|
| Rakip satış tahmini, "ne satarım", arama sırası takibi | Trendyol sitesini kazımak gerekir; kurallara aykırı olabilir, engellenir | Ücretli veri sağlayıcı ya da resmî API |
| Chrome eklentisi (Trendyol sayfasında kâr gösterme) | Yapılabilir ama Chrome Web Store kaydı (tek seferlik 5 dolar) ve sayfa okuma gerekir | Ücreti onaylarsan sadece kendi mağaza verinle çalışan bir eklenti |
| Rakip reklam ve influencer takibi | Kazıma ve ücretli sosyal medya verisi | Ücretli veri |
| ChatGPT/Claude bağlantısı (MCP) | Teknik olarak ücretsiz yapılabilir ama güvenlik tasarımı (salt okuma, anahtar yönetimi) dikkat ister | Pilot sonrası, salt okuma olarak |
| Saatlik planlı kampanya fiyatı | Otomasyon her 5 dakikada çalışıyor; plan tablosu ve geri alma eklenmeli | Ücretsiz, sonraki adımda yapılabilir |
| Telegram uyarısı | Telegram botu ücretsiz | Sonraki adımda yapılabilir (anlık bildirim zaten var) |
| Geciken ödeme uyarısı | Hakediş tarihleri gerçek mağaza ekstresiyle doğrulanmadı | Pilottan sonra |
| Teslim sözü (kargoya verme süresi) önerisi | Trendyol'un süre değiştirme API'si yok, sadece öneri olabilir | Pilot verisiyle öneri olarak |
| Desi kontrolü | Kargo faturasındaki desi API'den gelmiyor | Kargo firması API'si ya da CSV yükleme |
| Yerel (App Store / Play) mobil uygulama | Geliştirici hesapları ücretli (Apple 99 dolar/yıl) | Şimdilik yüklenebilir web uygulaması var |
| Reklam (PPC) otomasyonu | Trendyol reklam API'si satıcıya açık değil | API açılırsa |
| E-fatura kesimi | Özel entegratör ücretli | Paraşüt, Logo vb. ile anlaşma |

---

## 6. Önerilen sıradaki adımlar

1. Gerçek mağazayla pilot (en önemlisi; birçok özellik gerçek veriyle doğrulanmalı).
2. Ücretsiz olan iki iş: Telegram uyarısı ve saatlik planlı kampanya fiyatı.
3. Pilot sonrası: geciken ödeme uyarısı, teslim sözü önerisi, salt okuma ChatGPT/Claude bağlantısı.
4. Hepsiburada bağlantısı (Melontik'in en büyük avantajı iki pazaryerini birlikte göstermesi).
