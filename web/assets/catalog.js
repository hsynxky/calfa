// Calfa'nın bütün ürünleri ve özellikleri: sitedeki ve paneldeki arama çubuğu bu listeyi kullanır.
// n: ad, v: panel ekranı (panel.html#v), p: tanıtım sayfası, g: grup, d: kısa açıklama, k: arama için ek kelimeler.
window.CALFA_CATALOG = [
  {n:'Müşteri Memnuniyeti',v:'memnuniyet',p:'memnuniyet.html',g:'İşletme yönetimi',d:'QR kodla geri bildirim topla, NPS puanını ve şikâyet konularını izle.',k:'anket nps müşteri memnuniyeti merkezi qr geri bildirim şikayet'},
  {n:'Abonelik Yönetimi',v:'abonelik',p:'abonelik-yonetimi.html',g:'İşletme yönetimi',d:'Düzenli ödemeleri, yenileme tarihlerini ve kullanılmayan abonelikleri izle.',k:'abonelik takip tekrarlayan gider düzenli ödeme yazılım tasarruf'},
  {n:'Şube Yönetimi',v:'subeag',p:'sube-yonetimi.html',g:'İşletme yönetimi',d:'Şube Performans Merkezi ile satış, gider, kâr, çalışan verimliliği ve stokları karşılaştır.',k:'şube performans merkezi karşılaştırma kâr mağaza zinciri kişi başı kâr kritik raf'},
  {n:'Demirbaş Yönetimi',v:'demirbas',p:'demirbas.html',g:'İşletme yönetimi',d:'Demirbaşları, zimmetleri, garanti sürelerini ve bakım maliyetlerini takip et.',k:'ekipman zimmet garanti envanter bakım maliyet'},
  {n:'Bayi Performansı',v:'bayiag',p:'bayi-performansi.html',g:'İşletme yönetimi',d:'Bölgesel satışları, bayi hedeflerini ve cari bakiyeleri takip et.',k:'bayi ağı bölgesel satış bayi hedefi cari hesap'},
  {n:'İnsan Kaynakları',v:'insan',p:'insan.html',g:'İşletme yönetimi',d:'Çalışan kartlarını, izinleri, işe alımı ve eğitimleri tek yerde takip et.',k:'ik personel işe alım eğitim aday izin çalışan maliyeti'},
  {n:'Proje Yönetimi',v:'proje',p:'proje.html',g:'İşletme yönetimi',d:'Görevleri ekibine dağıt, teslim tarihlerini ve proje bütçesini takip et.',k:'kanban proje görev ekip bütçe gecikme'},
  {n:'Sözleşme Merkezi',v:'sozlesme',p:'sozlesme.html',g:'İşletme yönetimi',d:'Sözleşmeleri hazırla, ödeme ve yenileme tarihlerini takip et.',k:'sözleşme kontrat yenileme yükümlülük PDF'},
  {n:'Lojistik Merkezi',v:'lojistik',p:'lojistik.html',g:'İşletme yönetimi',d:'Sevkiyatları sırala, yakıt maliyetini hesapla ve teslimatları takip et.',k:'araç sürücü sevkiyat teslimat lojistik durak yakıt rota'},
  {n:'Kalite Kontrol',v:'kalite',p:'kalite.html',g:'İşletme yönetimi',d:'Kusurlu ürünleri ayır, kontrol sonuçlarını ve hata maliyetlerini izle.',k:'kalite karantina kusur defolu hatalı ürün denetim'},
  {n:'Depo Yönetimi',v:'depo',p:'depo.html',g:'İşletme yönetimi',d:'Akıllı Stok Dağıtımı ile satış hızına göre depolar arası transfer planla.',k:'akıllı stok dağıtımı şube transferi stok dengeleme depo barkod qr sayım stok giriş çıkış malzeme'},
  {n:'Üretim Atölyesi',v:'atolye',p:'atolye.html',g:'Genel',d:'Reçete, maliyet, fire ve üretim emirlerini takip et.',k:'imalat hammadde atölye kapasite'},
  {n:'Personel ve Vardiya',v:'vardiya',p:'vardiya.html',g:'Genel',d:'Vardiya planla, izin ve görevleri izle.',k:'personel ekip mesai maliyet çalışma'},
  {n:'Müşteri Sadakat Merkezi',v:'sadakat',p:'sadakat.html',g:'Genel',d:'Müşterileri alışveriş sıklığı, son satış ve harcamaya göre grupla. Kayıp riskini ve 30 günlük geri kazanımı izle.',k:'müşteri segmentasyonu RFM müşteri kaybı analizi churn geri kazanım müşteri grupları CRM sadakat LTV müşteri geri kazanım kampanya'},
  {n:'Satış Tahmin Merkezi',v:'tahmin',p:'satis-tahmin.html',g:'İşletme yönetimi',d:'7, 30 ve 90 günlük satış adedi, potansiyel ciro ve ek stok ihtiyacını hesapla.',k:'satış tahmini satış tahmin merkezi talep planlama ciro gelecek ay tahmini stok ihtiyacı forecast'},
  {n:'Satın Alma Asistanı',v:'satinal',p:'satin-alma.html',g:'Temel araçlar',d:'Akıllı Satın Alma Planı ile stok tükenmeden sipariş gününü belirle, tedarikçi karnelerini ve bütçeyi karşılaştır.',k:'tedarik satın alma toplu indirim stok'},
  {n:'AI Genel Müdür',v:'mudur',p:'mudur.html',g:'Genel',d:'Günün işlerini önceliklendir.',k:'günlük plan alacak tedarik crm gider'},
  { n:'Gider Defteri', v:'gider', p:'gider.html', g:'Genel', d:'Giderleri kaydet, haftalık sonuçları karşılaştır.', k:'gider kira personel reklam masraf' },
  { n: 'Calfa CRM', v: 'crm', p: 'crm.html', g: 'Genel', d: 'Müşteri 360° ile geçmişi incele. Akıllı Satış Asistanı ile fırsatları sırala ve takip planla.', k: 'crm akıllı satış asistanı satış önerileri takip planı fırsat önceliği müşteri 360 müşteri profili ödeme geçmişi sipariş geçmişi satış hunisi müşteri ilişkileri randevu takip' },
  { n: 'Özet', v: 'ozet', p: null, g: 'Genel', d: 'Son 7 gün, mağaza sağlığı, uyarılar, aylık hedef, satışı duran ürünler.', k: 'dashboard pano ana sayfa sağlık puanı hedef tüm mağazalar çoklu mağaza en çok satan' },
  { n: 'Onay kutusu', v: 'onay', p: null, g: 'Genel', d: 'Calfa\'nın önerdiği işler tek listede; sağa kaydır onayla, sola kaydır ertele.', k: 'onayla öneri yapılacaklar görev kaydır swipe bekleyen işler' },
  { n: 'Kaçak Avcısı', v: 'kacak', p: 'hakedis-kontrolu.html', g: 'Genel', d: 'Mağazadan sızan parayı TL olarak bulur, hazır itiraz metni verir.', k: 'kayıp para sızıntı fazla kesinti komisyon itiraz zarar sermaye para bul' },
  { n: 'Soru-cevap AI\'ı', v: 'sorular', p: 'soru-cevap.html', g: 'Temel araçlar', d: 'Müşteri sorularına ilandan kaynaklı cevap taslağı, onayla gönder.', k: 'müşteri soruları cevap 12 saat yapay zeka taslak hazır cevap şablon' },
  { n: 'Onaylı SSS', v: 'sss', p: 'soru-cevap.html', g: 'Temel araçlar', d: 'Cevaplarda kullanılan mağaza bilgileri ve hazır cevap şablonları.', k: 'sık sorulan sorular bilgi bankası şablon kargo süresi iade koşulu' },
  { n: 'Soru doktoru', v: 'doktor', p: null, g: 'Temel araçlar', d: 'Tekrar tekrar sorulan bilgiyi ve iade nedenlerini bulur, ilana eklemeni önerir.', k: 'tekrar eden soru eksik bilgi beden tablosu ölçü ilan eksiği' },
  { n: 'Satışlar ve kâr', v: 'satislar', p: 'kar-hesabi.html', g: 'Temel araçlar', d: 'Ciro, net kâr, kategori ve marka kârlılığı, elle satış, muhasebe dosyası.', k: 'sipariş ciro kâr marj kategori marka instagram elle satış csv' },
  { n: 'Fotoğraftan yayına', v: 'yeni', p: 'studyo.html', g: 'Temel araçlar', d: 'Tek fotoğraf ve maliyetten başlık, açıklama, özellikler ve fiyat önerisi.', k: 'yeni ürün ekle ilan oluştur fotoğraf çek ürün yükle listeleme' },
  { n: 'Ürünler ve maliyet', v: 'urunler', p: 'kar-hesabi.html', g: 'Temel araçlar', d: 'Trendyol ürünlerin; maliyet, kargo ve alt sınır fiyatını gir.', k: 'ürün listesi maliyet gir barkod varyant alt fiyat min fiyat' },
  { n: 'Kâr hesabı', v: 'kar', p: 'kar-hesabi.html', g: 'Temel araçlar', d: 'Komisyon, kargo, hizmet bedeli ve KDV sonrası net kâr; stopaj notu.', k: 'kar hesaplama komisyon kdv kargo hizmet bedeli stopaj başabaş' },
  {n:'İçerik Takvimi',v:'icerik',p:'icerik-takvimi.html',g:'İşletme yönetimi',d:'Paylaşımlarını haftalık planla, metin hazırla ve kanal performansını izle.',k:'sosyal medya instagram tiktok youtube paylaşım kampanya planlama'},
  {n:'Garanti ve Satış Sonrası',v:'garanti',p:'garanti.html',g:'İşletme yönetimi',d:'Garanti belgesi oluştur, servis geçmişini ve maliyetleri takip et.',k:'garanti belgesi satış sonrası hizmetler servis maliyeti arıza takibi'},
  {n:'Fiyat Simülatörü',v:'simule',p:'fiyat-simulatoru.html',g:'İşletme yönetimi',d:'İndirim, reklam ve satış adedini değiştir. Üç senaryoda kârı karşılaştır.',k:'ya şöyle olursa fiyat senaryosu kargo komisyon indirim reklam bütçesi başabaş'},
  { n: 'Hakediş kontrolü', v: 'hakedis', p: 'hakedis-kontrolu.html', g: 'Temel araçlar', d: 'Trendyol ödemesini siparişlerle karşılaştırır, yaklaşan ödemeleri gösterir.', k: 'hakediş ödeme ekstre cari hesap kesinti fatura eksik ödeme' },
  { n: 'Stok tahmini', v: 'stok', p: 'stok-tahmini.html', g: 'Temel araçlar', d: 'Ne zaman biteceğini söyler, tedarikçiye hazır sipariş mesajı, yavaş dönen stok.', k: 'stok bitiyor sipariş ver tedarikçi whatsapp yavaş dönen sermaye' },
  { n: 'Tedarikçi siparişleri', v: 'teslimtakip', p: 'teslimtakip.html', g: 'Temel araçlar', d: 'Sipariş ve kısmi teslimat geçmişini izle.', k: 'tedarik alım geciken teslimat' },
  { n: 'Tahsilat takibi', v: 'tahsilat', p: 'tahsilat.html', g: 'Temel araçlar', d: 'Vadeli alacak ve kısmi tahsilatları izle.', k: 'müşteri ödeme alacak vade' },
  { n: 'Nakit Takvimi', v: 'nakit', p: 'nakit-takvimi.html', g: 'Temel araçlar', d: 'Finansal Senaryo Simülatörü ile satış, gider ve gecikmelerin 90 günlük kasa etkisini karşılaştır.', k: 'finansal senaryo simülatörü nakit senaryosu personel maliyeti ödeme gecikmesi nakit akışı kasa para sıkışması hakediş ödeme günü tedarikçi ödemesi kira maaş takvim' },
  { n: 'Desi Düşürücü', v: 'desi', p: 'desi-dusurucu.html', g: 'Temel araçlar', d: 'Ürün ölçüsüne en uygun koliyi bulur, kargo tasarrufunu hesaplar.', k: 'desi kargo ücreti koli kutu paket ölçü ağırlık kargo tasarrufu ambalaj' },
  { n: 'Ölü Stok Eritici', v: 'olustok', p: 'olu-stok.html', g: 'Temel araçlar', d: 'Satmayan ürünleri bulur; indirim, set ya da eritme yolunu önerir.', k: 'ölü stok satmayan ürün yavaş dönen stok eritme indirim set depo bağlı para tasfiye' },
  { n: 'Kargo ve iade', v: 'iade', p: 'kargo-iade.html', g: 'Temel araçlar', d: 'İade Önleme Merkezi ile ürün, kategori ve varyant bazında nedenleri ve maliyeti incele.', k: 'kargo gecikme iade nedeni müşteri mesajı teslimat iade önleme merkezi iade maliyeti varyant kategori' },
  { n: 'İade Kalkanı', v: 'kalkan', p: 'kargo-iade.html', g: 'Temel araçlar', d: 'Paketleme videosu kanıtı ve şüpheli iade için hazır itiraz metni.', k: 'boş kutu yanlış ürün kullanılmış iade dolandırıcılık paketleme video kanıt itiraz' },
  { n: 'Toplu düzenleme', v: 'toplu', p: 'toplu-duzenleme.html', g: 'Temel araçlar', d: 'Fiyat ve stoğu toplu değiştir, Excel/CSV ile yükle, geri al.', k: 'toplu fiyat stok güncelle excel csv yüzde zam' },
  { n: 'Muhasebe ve e-fatura', v: 'muhasebe', p: 'muhasebe-e-fatura.html', g: 'Temel araçlar', d: 'KDV özeti, komisyon ve kesinti listesi, muhasebeciye satış dosyası.', k: 'muhasebe kdv fatura e-arşiv muhasebeci excel' },
  { n: 'Haftalık İşletme Raporu', v: 'rapor-arsivi', p: 'rapor-arsivi.html', g: 'Temel araçlar', d: 'İşletme Sağlık Skoru, iyileştirme öncelikleri, satış, kargo, kâr, hakediş ve geçmiş haftalar.', k: 'işletme sağlık skoru işletme puanı mağaza sağlığı rapor arşivi haftalık mağaza kdv stopaj kargo net kâr' },
  { n: 'Haftalık rapor', v: 'rapor', p: 'haftalik-rapor.html', g: 'Temel araçlar', d: 'Haftanın özeti ve bu haftanın tek işi; e-posta ile pazartesi.', k: 'rapor özet e-posta mail pazartesi' },
  { n: 'Calfa\'ya sor', v: 'sor', p: 'calfaya-sor.html', g: 'Temel araçlar', d: 'Mağazan hakkında soru sor, verinden cevap alsın; sesle de sorabilirsin.', k: 'sohbet asistan soru sor yapay zeka sesli mikrofon' },
  { n: 'Fiyat ve buybox alarmı', v: 'fiyat', p: 'fiyat-alarmi.html', g: 'Satış araçları', d: 'Buybox kaybında uyarı, kârı koruyan fiyat önerisi, indirim kaydı.', k: 'buybox fiyat alarm rakip fiyat uyarı otomatik fiyat indirim kaydı 30 gün en düşük' },
  { n: 'Rakip takibi', v: 'rakip', p: 'rakip-takibi.html', g: 'Satış araçları', d: 'Ürünlerindeki en iyi rakip fiyatının ve buybox sıranın hareketi.', k: 'rakip fiyat geçmişi buybox sırası' },
  { n: 'Kampanya hesaplayıcı', v: 'kampanya', p: 'kampanya-hesaplayici.html', g: 'Satış araçları', d: 'Kampanyaya katılmadan önce kâr; avantajlı ürün ve flaş tarife analizi.', k: 'kampanya indirim kupon tarife avantajlı ürün flaş 2. ürüne' },
  { n: 'Set Önerici', v: 'setoner', p: 'set-onerici.html', g: 'Satış araçları', d: 'Akıllı Paket Oluşturucu ile ürün çiftlerini bul, indirim ve hedef marjı karşılaştır.', k: 'akıllı paket oluşturucu paket önerisi hedef marj set paket bundle birlikte alınan çapraz satış sepet ortalaması ikili ürün' },
  { n: 'Lansman Planı', v: 'lansman', p: 'lansman-plani.html', g: 'Satış araçları', d: 'Yeni ürünün ilk 30 günü için fiyat, reklam ve gün gün iş planı.', k: 'lansman yeni ürün ilk satış başlangıç fiyatı ilk 30 gün ürün açma plan' },
  { n: 'Fiyat Deneyi', v: 'fiyatdeney', p: 'fiyat-deneyi.html', g: 'Satış araçları', d: 'İki fiyatı dönüşümlü dener, hangisinin daha çok kâr bıraktığını ölçer.', k: 'fiyat deneyi a/b test fiyat testi hangi fiyat daha kârlı fiyat artırma' },
  { n: 'Pazar araştırması', v: 'arastirma', p: 'pazar-arastirmasi.html', g: 'Satış araçları', d: 'Rakip Fiyat Radarı ile fiyatları izle. Pazar Fırsat Analizi ile giriş maliyetini ve fırsat puanını hesapla.', k: 'pazar fırsat analizi fırsat puanı giriş maliyeti satış potansiyeli rakip fiyat radarı fiyat geçmişi fiyat düşüşü indirim takibi pazar fiyat araştırma rakip fiyatı ortanca pazaryeri araştırması rakip istihbaratı haftalık rekabet raporu rakip kampanyaları' },
  { n: 'İlan yazarı', v: 'ilan', p: 'ilan-yazari.html', g: 'Satış araçları', d: 'Kurallara uygun başlık, açıklama ve eksik bilgi listesi.', k: 'başlık açıklama seo ilan düzenle yapay zeka' },
  { n: 'Yapay zekâ vitrini', v: 'vitrin', p: 'ilan-yazari.html', g: 'Satış araçları', d: 'Her ilana 100 üzerinden okunabilirlik puanı ve ilk düzeltilecekler.', k: 'ilan puanı kalite chatgpt görünürlük eksik özellik' },
  { n: 'Anahtar kelime', v: 'kelime', p: 'anahtar-kelime.html', g: 'Satış araçları', d: 'Müşterinin aradığı ifadeleri bulur, ilanına taşır.', k: 'anahtar kelime arama ifadesi seo' },
  { n: 'Stüdyo', v: 'studyo', p: 'studyo.html', g: 'Satış araçları', d: 'Telefon fotoğrafından beyaz fon, stüdyo zemini, gölge, ölçü ve AI sahne.', k: 'fotoğraf görsel arka plan beyaz fon sahne ölçü görseli' },
  { n: 'Stüdyo video', v: 'video', p: 'studyo-video.html', g: 'Satış araçları', d: 'Ürün fotoğraflarından kısa video ve story.', k: 'video story reels tanıtım' },
  { n: 'Reklam yöneticisi', v: 'reklam', p: 'reklam-yoneticisi.html', g: 'Satış araçları', d: 'Reklam Bütçe Optimizasyonu ile dönüşümü, kârı ve günlük bütçe dağılımını incele.', k: 'reklam bütçe optimizasyonu reklam bütçesi roas günlük limit kampanya dönüşüm sponsorlu ürün' },
  { n: 'Mağaza puanı koçu', v: 'puan', p: 'magaza-puani.html', g: 'Büyüme ve ekip', d: 'Puanı düşüren ölçütler ve yapılacaklar; haftalık karşılaştırma.', k: 'mağaza puanı satıcı puanı kargoya veriş ceza' },
  { n: 'Yorum ve iade analizi', v: 'yorum', p: 'yorum-iade.html', g: 'Büyüme ve ekip', d: 'Yorumlardaki şikâyetleri temalara ayırır, düzeltme önerir.', k: 'yorum şikayet değerlendirme tema' },
  { n: 'Otomatik kurallar', v: 'kurallar', p: 'otomatik-kurallar.html', g: 'Büyüme ve ekip', d: 'Stok, buybox, zarar, iade, bekleyen soru ve reklam bütçesi kuralları.', k: 'kural otomasyon eğer uyar otomatik fiyat alt sınır' },
  { n: 'Bildirimler', v: 'bildirim', p: 'whatsapp-bildirim.html', g: 'Büyüme ve ekip', d: 'Anlık bildirim, hatırlatmalar, haftalık e-posta ayarı, WhatsApp özeti.', k: 'bildirim hatırlatma whatsapp telefon push e-posta' },
  { n: 'Sezon takvimi', v: 'takvim', p: 'sezon-takvimi.html', g: 'Büyüme ve ekip', d: 'Önemli satış dönemlerine haftalar önceden hazırlık.', k: 'sezon takvim özel gün yılbaşı sevgililer günü anneler günü' },
  { n: 'E-ihracat', v: 'ihracat', p: 'e-ihracat.html', g: 'Büyüme ve ekip', d: 'İlanı 6 dile çevirir, yurt dışı fiyatını hesaplar.', k: 'ihracat çeviri yurt dışı ingilizce almanca döviz' },
  { n: 'Ekip ve yetkiler', v: 'ekip', p: 'ekip-yetkiler.html', g: 'Büyüme ve ekip', d: 'Yönetici, müşteri hizmetleri, izleyici rolleri; kim ne yaptı; iki adımlı giriş.', k: 'ekip çalışan yetki rol muhasebeci iki adımlı giriş 2fa güvenlik' },
  { n: 'Telefona kur', v: 'mobil', p: 'mobil-uygulama.html', g: 'Büyüme ve ekip', d: 'Paneli telefonuna uygulama olarak kur, bildirimleri oradan al.', k: 'mobil uygulama telefon ana ekran' },
  { n: 'Calfa Teklif', v: 'teklif', p: 'calfa-teklif.html', g: 'İşletme araçları', d: 'Eksik bilgi soruları, üç seçenek, hedef marjla fiyat, sürüm farkı, müşteriye karekodlu bağlantı.', k: 'teklif proforma fiyat teklifi perde mobilya tadilat özel üretim seçenek marj sürüm' },
  { n: 'Üretim Onayı', v: 'teklif', p: 'uretim-onayi.html', g: 'İşletme araçları', d: 'Müşterinin onayladığı sürümden iş emri; çıktıdaki karekod güncel sürümü kontrol eder.', k: 'üretim iş emri onay imza sürüm atölye yanlış ölçü' },
  { n: 'İş Kârı', v: 'teklif', p: 'is-kari.html', g: 'İşletme araçları', d: 'Planlanan ve gerçekleşen maliyet, farkın nedeni, fiyat listesine kural.', k: 'iş kârı maliyet sapma fire gerçekleşen planlanan' },
  { n: 'Kaçan Satışlar', v: 'kacan', p: 'kacan-satislar.html', g: 'İşletme araçları', d: 'Takipsiz, açılmamış ya da karar bekleyen teklifler ve kaybetme nedenleri.', k: 'kaybedilen teklif takip dönüşüm neden kaybettim' },
  { n: 'Tedarikçi Fiyatları', v: 'tedarik', p: 'tedarikci-fiyatlari.html', g: 'İşletme araçları', d: 'Yeni tedarikçi listesini eskisiyle karşılaştırır, etkilenen teklifleri bulur.', k: 'tedarikçi zam fiyat listesi maliyet güncelle csv' },
  { n: 'Teslimat Provası', v: 'teslimat', p: 'teslimat-provasi.html', g: 'İşletme araçları', d: 'Paket ölçüsü ile kapı, asansör, merdiven: geçer, belirsiz, geçmez.', k: 'teslimat sığar mı kapı asansör merdiven koltuk dolap ölçü' },
  { n: 'Gelen talepler', v: 'talepler', p: 'calfa-site.html', g: 'İşletme araçları', d: 'Siteden, seçkiden ve bakım kartından gelen talepler; eksik bilgi mesajı, teklife çevir.', k: 'talep lead form müşteri adayı başvuru' },
  { n: 'Calfa Site', v: 'site', p: 'calfa-site.html', g: 'İşletme araçları', d: 'Sektör şablonlu tek sayfa site, fotoğraflı talep formu, öğrenen form.', k: 'site web sitesi landing sayfa form instagram bio link' },
  { n: 'Referans Sayfası', v: 'referans', p: 'referans-sayfasi.html', g: 'İşletme araçları', d: 'İzinli önce-sonra fotoğrafları ve hangi referansın satış getirdiği.', k: 'referans önce sonra portfolyo yapılan işler izin' },
  { n: 'Mağaza Seçkisi', v: 'secki', p: 'magaza-seckisi.html', g: 'İşletme araçları', d: 'Mağazada seçilen ürünler karekodla eve; müşteri çıkarır, numune ya da teklif ister.', k: 'seçki showroom katalog numune karekod mağaza danışman' },
  { n: 'Evimde Gör', v: 'secki', p: 'evimde-gor.html', g: 'İşletme araçları', d: 'Müşteri rengi ya da yüzeyi kendi odasının fotoğrafında dener.', k: 'evimde gör boya renk dene duvar zemin oda fotoğraf' },
  { n: 'Calfa Emlak', v: 'emlak', p: 'calfa-emlak.html', g: 'İşletme araçları', d: 'Rehberli oda çekimi, kaynaklı bilgiler, gösterim notları, mülk sahibine haftalık özet.', k: 'emlak portföy daire ilan çekim gösterim alıcı mülk sahibi eids' },
  { n: 'Calfa Oto', v: 'oto', p: 'calfa-oto.html', g: 'İşletme araçları', d: 'Araç çekim rehberi, plaka maskeleme, teslim çekimi karşılaştırması, kilometre uyarısı.', k: 'oto galeri araç araba çekim plaka teslim kilometre ekspertiz' },
  { n: 'Keşif Defteri', v: 'kesif', p: 'kesif-defteri.html', g: 'İşletme araçları', d: 'Mekân mekân fotoğraf, sesli not, kapsam ve iç not; keşiften teklife aktar.', k: 'keşif ölçü saha not tadilat mekan ses' },
  { n: 'Calfa Davet', v: 'ajanda', p: 'calfa-davet.html', g: 'İşletme araçları', d: 'Opsiyon süresi, hazırlık tamponlu çakışma, kişi başı paket karşılaştırma.', k: 'takvim rezervasyon opsiyon salon düğün kına davet nişan çakışma paket kişi başı' },
  { n: 'Calfa Kirala', v: 'ajanda', p: 'calfa-kirala.html', g: 'İşletme araçları', d: 'Set ve ekipmanın parça listesi, çıkış ve dönüş sayımı.', k: 'kiralama set ekipman parça çıkış dönüş eksik' },
  { n: 'Boş Saat', v: 'bossaat', p: 'bos-saat.html', g: 'İşletme araçları', d: 'İptal olan saati bekleme listesine teklif et, ilk alan alır.', k: 'boş saat iptal bekleme listesi randevu son dakika' },
  { n: 'Bakım Kartı', v: 'bakim', p: 'bakim-karti.html', g: 'İşletme araçları', d: 'Karekodlu bakım kartı, sıradaki bakım hatırlatması, parça talebi.', k: 'bakım servis kombi klima filtre karekod periyodik hatırlatma' },
  { n: 'Calfa Bayi', v: 'bayi', p: 'calfa-bayi.html', g: 'İşletme araçları', d: 'Bayiye özel fiyat bağlantısı, koli katı, tekrar sipariş, onaya düşen sipariş.', k: 'bayi toptan sipariş iskonto koli tekrar sipariş b2b' },
  { n: 'Mağaza ve bağlantı', v: 'magaza', p: null, g: 'Büyüme ve ekip', d: 'Trendyol API bilgisi, işletme türü, mağaza ayarları, cevap modu.', k: 'işletme türü menü api bağlantı ayar mağaza ekle trendyol satıcı id' },
  { n: 'Sipariş Okuyucu', v: 'siparis', p: 'siparis-okuyucu.html', g: 'Sipariş, sektör ve ekip', d: 'Dışarıdan gelen siparişi fiyat, koli ve stokla denetler.', k: 'sipariş okuyucu whatsapp e-posta pdf sipariş fiyat koli katı stok belirsiz satır bayi' },
  { n: 'Mesajdan İşe', v: 'mesaj', p: 'mesajdan-ise.html', g: 'Sipariş, sektör ve ekip', d: 'Müşteri mesajını teklif, servis ya da randevu kaydına çevirir.', k: 'mesaj whatsapp instagram teklif servis randevu talep eksik bilgi' },
  { n: 'Söz Takibi', v: 'soz', p: 'soz-takibi.html', g: 'Sipariş, sektör ve ekip', d: 'Verdiğin tarih sözlerini iş emri ve takvimle karşılaştırır.', k: 'söz teslim tarihi taahhüt geç kalma iş emri takvim' },
  { n: 'Tedarikçi Kıyas', v: 'kiyas', p: 'tedarikci-kiyas.html', g: 'Sipariş, sektör ve ekip', d: 'Teklifleri karşılaştır, teslimat, kalite ve fiyat geçmişini performans karnesinde gör.', k: 'tedarikçi performans karnesi tedarikçi puanı fiyat geçmişi gecikme kusur tedarikçi teklif kıyas kapıya maliyet nakliye döviz en az alım tedarikçi karşılaştırma merkezi kalite puanı ödeme vadesi' },
  { n: 'Üçlü Kontrol', v: 'uclu', p: 'uclu-kontrol.html', g: 'Sipariş, sektör ve ekip', d: 'Sipariş, teslim ve faturayı satır satır eşleştirir.', k: 'üçlü kontrol fatura irsaliye teslim eşleştirme muhasebe fark' },
  { n: 'Katalog Denetimi', v: 'katalog', p: 'katalog-denetimi.html', g: 'Sipariş, sektör ve ekip', d: 'Aynı ürünün farklı kanallardaki bilgisini karşılaştırır.', k: 'katalog ürün bilgisi kanal çelişki fiyat sertifika eksik' },
  { n: 'Şartname Asistanı', v: 'sartname', p: 'sartname-asistani.html', g: 'Sipariş, sektör ve ekip', d: 'Kurumsal teklif talebini madde, kanıt ve sorumluya ayırır.', k: 'şartname ihale rfp kurumsal teklif madde kanıt sorumlu' },
  { n: 'Menü Kârı', v: 'menu', p: 'menu-kari.html', g: 'Sipariş, sektör ve ekip', d: 'Reçete ve alış fiyatından porsiyon katkısını hesaplar.', k: 'menü reçete porsiyon restoran kafe food cost maliyet' },
  { n: 'Misafir Masası', v: 'misafir', p: 'misafir-masasi.html', g: 'Sipariş, sektör ve ekip', d: 'Misafir mesajına otel kurallarıyla cevap ve görev hazırlar.', k: 'otel misafir resepsiyon kural görev housekeeping' },
  { n: 'Servis Masası', v: 'servis', p: 'servis-masasi.html', g: 'Sipariş, sektör ve ekip', d: 'Servis talebini çözüme kadar sorumlusuyla izler.', k: 'servis arıza talep çözüm sorumlu sla' },
  { n: 'Reklamdan Kâra', v: 'reklamkar', p: 'reklamdan-kara.html', g: 'Sipariş, sektör ve ekip', d: 'Kampanya formlarını kazanılan işin katkısına bağlar.', k: 'reklam form lead kampanya kâr dönüşüm' },
  { n: 'Yenileme Takibi', v: 'yenileme', p: 'yenileme-takibi.html', g: 'Sipariş, sektör ve ekip', d: 'Üyelik bitişini kullanılmamış hak ve şikâyetle birlikte gösterir.', k: 'üyelik yenileme spor salonu hak bitiş abonelik' },
  { n: 'Ekip Rehberi', v: 'rehber', p: 'ekip-rehberi.html', g: 'Sipariş, sektör ve ekip', d: 'Çalışanın sorusuna onaylı belgeden, sürümüyle cevap verir.', k: 'ekip rehber prosedür belge sürüm çalışan soru' },
  { n: 'Şube Kontrolü', v: 'sube', p: 'sube-kontrolu.html', g: 'Sipariş, sektör ve ekip', d: 'Şubelerden fotoğraflı kontrol toplar, eksiği gösterir.', k: 'şube kontrol fotoğraf zincir denetim mağaza' },
  { n: 'Parti Takibi', v: 'parti', p: 'parti-takibi.html', g: 'Sipariş, sektör ve ekip', d: 'Bir lotun hangi alıcılara gittiğini saniyede bulur.', k: 'parti lot geri çağırma izlenebilirlik üretim alıcı' },
  { n: 'Tur Paketleyici', v: 'tur', p: 'tur-paketleyici.html', g: 'Sipariş, sektör ve ekip', d: 'Sezon fiyatlarından gün gün paket ve iki seçenek hazırlar.', k: 'tur paket otel transfer sezon fiyat acente' },
];

// Ortak arama ve yardım kartları
(()=>{
  const routes={ozet:'genel',iade:'kargo',sor:'asistan',kurallar:'kural',takvim:'sezon',magaza:'kurulum'};
  const separate={'uretim-onayi.html':'uretim','is-kari.html':'iskari','evimde-gor.html':'evimde','calfa-davet.html':'davet','calfa-kirala.html':'kirala'};
  const onlyPanel='onay kacak sss doktor satislar yeni hakedis kalkan vitrin talepler'.split(' ');
  const aliases={
    icerik:'içerik takvimi|sosyal medya planlama|paylaşım takvimi',
    garanti:'garanti belgesi|garanti ve satış sonrası|satış sonrası hizmetler|servis maliyeti',
    simule:'fiyat simülatörü|ya şöyle olursa|fiyat simülasyonu|senaryo karşılaştırma',
    memnuniyet:'müşteri memnuniyeti|nps|qr anket|geri bildirim',
    abonelik:'abonelik yönetimi|abonelik takibi|düzenli ödeme|tekrarlayan gider',
    subeag:'şube yönetimi|şube karşılaştırma|şube performansı|şube performans merkezi|şube kârlılığı',
    demirbas:'demirbaş yönetimi|zimmet|ekipman takibi|garanti süresi|demirbaş envanteri',
    bayiag:'bayi performansı|bayi ağı|bayi yönetimi|bölgesel satış|bayi hedefi',
    insan:'insan kaynakları|işe alım|aday takibi|çalışan kartı|eğitim takibi|izin onayı',
    proje:'proje yönetimi|kanban|görev panosu|proje bütçesi|gecikme analizi',
    sozlesme:'sözleşme merkezi|sözleşme|kontrat|yenileme tarihi|yükümlülük',
    lojistik:'lojistik|sevkiyat|yakıt maliyeti|teslimat sırası|araç planı',
    kalite:'kalite kontrolü|kalite|kusurlu ürün|karantina|hata maliyeti|defolu ürün',
    depo:'akıllı stok dağıtımı|stok dengeleme|depo transferi|depo|stok sayımı|raf takibi|stok transferi|depolar arası transfer|barkod okuyucu',
    atolye:'üretim emri|malzeme reçetesi|ham madde|fire hesabı',vardiya:'vardiya|personel planı|mesai takibi|izin takibi',sadakat:'müşteri segmentasyonu|rfm|müşteri grupları|sadakat|müşteri kaybı analizi|geri kazanım|churn|müşteri kaybı|vip müşteriler|ltv',tahmin:'satış tahmini|satış tahmin merkezi|talep planlama|ciro tahmini|forecast',satinal:'ortak alım bütçesi|bütçeyi dağıt|alım planı csv|akıllı satın alma|sipariş takvimi|son sipariş günü|satın alma|toplu alım|sipariş miktarı',mudur:'genel müdür|günlük plan|bugün ne yapmalıyım',gider:'giderler|masraf|gider ekle',crm:'crm|akıllı satış asistanı|satış önerileri|müşteri 360|müşteri profili|tahsilat geçmişi|müşteri takibi|satış hunisi',teslimtakip:'tedarikçi siparişi|tedarikçi sipariş|kısmi teslimat',tahsilat:'tahsilat|alacak takibi|vadesi geçen', 'rapor-arsivi':'işletme sağlık skoru|sağlık puanı|mağaza sağlığı|rapor arşivi|detaylı rapor|geçmiş raporlar|haftalık işletme raporu',siparis:'excel|xlsx|sipariş aktarımı',sorular:'soru cevap',onay:'onay kutusu'
  };
  const samples={
    icerik:'3 içerik|2.400 görüntülenme|%6 etkileşim|36 tıklama',
    garanti:'G-104 · Klima|25 gün kaldı|İncelemede|550 TL servis',
    memnuniyet:'8 yanıt|NPS +25|4 destekçi|2 teslimat şikâyeti',
    abonelik:'3 abonelik|1.500 TL / ay|18.000 TL / yıl|4.800 TL olası tasarruf',
    subeag:'3 şube|740.000 TL satış|12 çalışan|125.000 TL kâr',
    demirbas:'DM-001|Dizüstü bilgisayar|Ece · Merkez|43.200 TL maliyet',
    bayiag:'Marmara|75.000 TL satış|%75 hedef|25.000 TL alacak',
    insan:'3 çalışan|135.000 TL / ay|1 izin talebi|1 eğitim gecikti',
    proje:'Yaz koleksiyonu|3 görev|1 gecikme|32.000 TL kaldı',
    sozlesme:'Aylık bakım|18.000 TL|4 gün kaldı|Yenileme yarın',
    lojistik:'Panelvan 01|3 durak · 100 km|600 TL maliyet|600 TL katkı',
    kalite:'Kraft kutu · S-26|40 kontrol|2 kusurlu · %5|120 TL hata maliyeti',
    depo:'Çam levha · Merkez A1|50 adet|15 minimum stok|7.500 TL stok değeri',
    atolye:'Çam levha|42 gerekli|30 stokta|12 eksik',vardiya:'Cumartesi akşamı|3 gerekli|2 görevli|1 açık',sadakat:'Kuzey Tasarım|VIP|83 gündür satış yok|Geri bildirim iste',tahmin:'Kraft kutu · 30 gün|90 adet|9.000 TL ciro|50 adet eksik',satinal:'Kraft kutu|38 adet|85 TL / adet|3.230 TL',mudur:'Bugünün öncelikleri|09.00 Tahsilat|10.00 Teslimat|11.00 Giderler',gider:'Haftalık gider|4.000 TL ödendi|1.250 TL bekliyor|5.250 TL toplam',crm:'Satış süreci|12 talep|7 teklif|3 kazanıldı',teslimtakip:'Kraft kutu|500 sipariş|320 teslim|180 bekliyor',tahsilat:'Fatura F-41|18.500 TL|8.000 TL ödendi|10.500 TL bakiye','rapor-arsivi':'Haftalık sonuç|80 sipariş|48.000 TL satış|9.600 TL tahmini kâr',
    ozet:'Bugün|24 sipariş|3 açık soru',onay:'Bekleyenler|2 cevap|1 fiyat önerisi',kacak:'Kontrol listesi|3 kesinti|420 TL fark',sorular:'Müşteri sorusu|Ürün kaç cm?|Yanıt taslağı hazır',sss:'Kargo süresi|2 iş günü|Onaylı yanıt',doktor:'Beden soruları|14 tekrar|İlanda eksik',satislar:'Satış özeti|30 sipariş|12.500 TL ciro',yeni:'Keten gömlek|Başlık taslağı|Özellik kontrolü',urunler:'Seramik kupa|90 TL maliyet|180 TL satış',kar:'Birim hesap|300 TL satış|60 TL kâr',simule:'3 senaryo|%10 indirim|Reklam ve kâr',hakedis:'Ekstre kontrolü|4.500 TL beklenen|100 TL fark',stok:'Lacivert havlu|24 adet|6 gün kaldı',nakit:'Haftalık kasa|12.000 TL giriş|8.000 TL çıkış',desi:'Kargo kutusu|5 desi|3 desi alternatif',olustok:'Yavaş stok|48 adet|60 gündür satış yok',iade:'İade Önleme Merkezi|8 kabul|90 TL / iade|720 TL maliyet',kalkan:'Paket kaydı|Sipariş 104|Video kanıtı',toplu:'Seçili ürünler|24 kayıt|Fiyat önizlemesi',muhasebe:'Aylık özet|Satış KDV|CSV dökümü',rapor:'Bu hafta|42 sipariş|18.000 TL satış',sor:'Mağazana sor|Stok ne zaman biter?|Ürün bazında özet',fiyat:'Fiyat alarmı|399 TL fiyat|385 TL rakip',rakip:'Buybox geçmişi|7 günlük izleme|4 fiyat değişimi',kampanya:'Kampanya|%10 indirim|270 TL satış',setoner:'Birlikte alınanlar|Kupa ve tabak|16 ortak sipariş',lansman:'İlk hafta|İlanı hazırla|Sonuçları izle',fiyatdeney:'İki seçenek|A · 290 TL|B · 315 TL',arastirma:'Rakip Fiyat Radarı|500 ml termos|300 TL → 285 TL|%5 düşüş',ilan:'Başlık önerisi|Pamuklu havlu|50 × 90 cm',vitrin:'İlan kontrolü|82 / 100|Ölçü bilgisi eksik',kelime:'Arama ifadeleri|keten çanta|yıkanabilir çanta',studyo:'Ürün çekimi|Arka plan temizliği|Kare çıktı',video:'Ürün videosu|4 görsel|12 saniye',reklam:'Bütçe dağılımı|500 TL harcama|2.000 TL satış',puan:'Mağaza puanı|9,3 / 10|Kargo süresini incele',yorum:'Yorum temaları|12 kalite|4 paketleme',kurallar:'Stok uyarısı|10 adedin altında|Bildirim oluştur',bildirim:'Yeni uyarı|3 açık soru|1 kritik stok',takvim:'Sezon hazırlığı|14 gün kaldı|Stok kontrolü',ihracat:'İhracat hazırlığı|İngilizce ilan|Kur hesabı',ekip:'Mağaza ekibi|1 yönetici|2 izleyici',mobil:'Telefon kurulumu|Ana ekrana ekle|Paneli aç',
    teklif:'Teklif T-21|3 seçenek|Onay bekliyor',uretim:'Ölçü kontrolü|120 × 80 cm|Onay bekliyor',iskari:'İş sonucu|8.000 TL gelir|2.000 TL kâr',kacan:'Kaybedilen fırsatlar|3 fiyat|2 teslim süresi',tedarik:'Fiyat listesi|8 değişiklik|2 etkilenen teklif',teslimat:'Teslimat öncesi|Kapı 90 cm|Paket 84 cm',talepler:'Yeni talep|Özel ölçü|Teklif bekliyor',site:'İşletme sayfası|Ürünler|İletişim formu',referans:'Tamamlanan işler|6 proje|Önizleme',secki:'Müşteri seçkisi|5 ürün|2 favori',evimde:'Oda seçimi|Salon fotoğrafı|Ürün notu',emlak:'Portföy|2+1 daire|Gösterim planı',oto:'Araç kartı|2023 model|Fotoğraf listesi',kesif:'Yerinde keşif|3 ölçü|2 fotoğraf',davet:'Randevu|Salı 14.00|Onay bekliyor',kirala:'Kiralama|2 gün|Uygunluk kontrolü',bossaat:'Boş randevu|15.30|2 kişi bekliyor',bakim:'Bakım kartı|Son servis 12 Mayıs|Kontrol zamanı',bayi:'Bayi talebi|12 koli|Sipariş özeti',magaza:'Mağaza ayarı|İşletme türü|Bağlantılar',siparis:'Excel aktarımı|24 satır|2 satırı kontrol et',mesaj:'Gelen mesaj|10 adet raf|Cuma teslim',soz:'Teslim sözü|Cuma 16.00|Takip bekliyor',kiyas:'100 adet|A · 7 gün · 95 puan|B · 10 gün · 85 puan',uclu:'Satın alma|20 sipariş|18 teslim',katalog:'Katalog kontrolü|3 eksik ölçü|2 eksik görsel',sartname:'İş koşulları|4 gereksinim|1 eksik belge',menu:'Menü maliyeti|65 TL maliyet|150 TL satış',misafir:'Konaklama|2 gece|Özel talep',servis:'Servis kaydı|Cihaz teslim alındı|Kontrol bekliyor',reklamkar:'Kampanya sonucu|3.000 TL gelir|620 TL kâr',yenileme:'Sözleşme|12 gün kaldı|Teklif hazırla',rehber:'Ekip notu|Açılış adımları|Kontrol listesi',sube:'Şube kontrolü|8 adım|6 tamamlandı',parti:'Parti P-42|120 adet|Tarih kontrolü',tur:'Tur programı|3 gün|12 katılımcı'
  };
  for(const x of window.CALFA_CATALOG){
    x.demo=separate[x.p]||routes[x.v]||x.v;
    x.hasDemo=!onlyPanel.includes(x.v);
    x.sample=samples[x.demo]||samples[x.v];
    x.aliases=(aliases[x.v]||'').split('|').filter(Boolean);
    x.k=[x.k,...x.aliases].join(' ');
  }
})();

if(typeof document!=='undefined'){
  const menu=document.querySelector('#mega .mg2');
  if(menu&&!menu.querySelector('#mgp-7')){
    const group=window.CALFA_CATALOG.filter(x=>'icerik garanti simule memnuniyet abonelik subeag demirbas bayiag insan proje sozlesme lojistik kalite depo atolye vardiya sadakat tahmin satinal mudur gider crm teslimtakip tahsilat rapor-arsivi'.split(' ').includes(x.v));
    const button=menu.querySelector('.mg-tab').cloneNode(true);
    button.classList.remove('on');button.dataset.p='7';button.setAttribute('aria-controls','mgp-7');button.setAttribute('aria-expanded','false');
    button.innerHTML='<span><b>İşletme yönetimi</b><small>Depo, üretim, CRM ve ekip</small></span><i>'+group.length+'</i>';
    const pane=document.createElement('div');
    pane.className='mg-pane';pane.id='mgp-7';pane.dataset.p='7';
    pane.innerHTML='<div class="mg-ph"><b>İşletme yönetimi</b><a class="link" href="urunler.html#g-7">Bu grubun sayfası</a></div><div class="mg-grid"></div>';
    const glyphs={
      icerik:'M2 4h16v14H2zM2 8h16M6 2v4M14 2v4M8 10l5 3-5 3z',
      garanti:'M10 2l7 3v5q0 5-7 8-7-3-7-8V5zM6 10l3 3 5-6',
      simule:'M2 5h16M2 10h16M2 15h16M6 3v4M13 8v4M8 13v4',
      memnuniyet:'M2 3h16v12H9l-5 3v-3H2zM6 7h1M13 7h1M6 10q4 5 8 0',
      abonelik:'M3 8a7 7 0 0 1 13-2M16 2v5h-5M17 12a7 7 0 0 1-13 2M4 18v-5h5',
      subeag:'M6 2h8v5H6zM10 7v4M4 14v-3h12v3M1 14h6v4H1zM13 14h6v4h-6z',
      demirbas:'M2 3h16v11H2zM7 17h6M10 14v3M5 6h4v3H5z',
      bayiag:'M2 17h16M4 14v-4h3v4M10 14V7h3v7M2 7l5-4 4 1 6-3M14 1h3v3',
      insan:'M7 3a3 3 0 1 0 .01 0M2 17v-2a5 5 0 0 1 10 0v2M13 4a3 3 0 0 1 0 6M14 12q4 0 4 5',
      proje:'M2 3h16v14H2zM7 3v14M13 3v14M4 6h1M9 9h2M15 12h1',
      sozlesme:'M4 2h8l4 4v12H4zM12 2v5h4M7 10h6M7 15l2-2 2 2 2-1',
      lojistik:'M2 5h10v9H2zM12 8h3l3 3v3h-6M3 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
      kalite:'M6 4H3v14h14V4h-3M7 2h6v4H7zM6 11l3 3 5-6',
      depo:'M2 17V7l8-5 8 5v10zM6 17V9h8v8M6 12h8',
      atolye:'M2 17V8l5 3V8l5 3 1-8h3l2 14zM5 14h1m3 0h1',
      vardiya:'M3 4h14v13H3zM3 8h14M7 2v4m6-4v4M7 12l2 2 4-4',
      sadakat:'M10 17 3 10C-1 4 6 0 10 5c4-5 11-1 7 5Z',
      tahmin:'M2 2v16h16M4 14l4-6 4 3 6-8M13 3h5v5',satinal:'M2 3h2l3 10h9l2-7H6M8 16v1m7-1v1M9 8l2 2 4-6',
      mudur:'M3 3v14h14M6 13l4-5 3 2 4-6M13 4h4v4',
      gider:'M4 2h12v16l-3-2-3 2-3-2-3 2ZM7 6h6m-6 4h4',
      crm:'M2 17v-1a5 5 0 0 1 10 0v1M10 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M13 3a3 3 0 0 1 0 6m1 3q4 1 4 5',
      teslimtakip:'M2 5h10v9H2zM12 8h3l3 3v3h-6M7 15a2 2 0 1 1-4 0 2 2 0 1 1 4 0m10 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
      tahsilat:'M2 6h16v11H2zM3 6l11-4v4M18 10h-6v4h6',
      'rapor-arsivi':'M2 3h16v4H2zM4 7v10h12V7M7 14v-2m3 2v-4m3 4v-3'
    };
    const captions={
      icerik:'Paylaşımları planla, etkisini ölç',
      garanti:'Garanti belgesi ve servis geçmişi',
      simule:'Üç fiyat senaryosunu karşılaştır',
      memnuniyet:'QR anketi ve NPS takibi',
      abonelik:'Ödemeleri ve yenilemeleri izle',
      subeag:'Şubeleri 9 ölçüte göre karşılaştır',
      demirbas:'Zimmet, garanti ve bakım takibi',
      bayiag:'Bölge satışları ve bayi hedefleri',
      insan:'İzinleri, adayları ve eğitimleri izle',
      proje:'Görevleri dağıt, bütçeyi izle',
      sozlesme:'Sözleşme ve yenilemeleri takip et',
      lojistik:'Sevkiyatları ve yol maliyetini izle',kalite:'Kusuru kaydet, ürünleri ayır',depo:'Raf, sayım ve transferleri yönet',atolye:'Reçeteden üretim emri oluştur',vardiya:'İzinlere göre vardiya planla',sadakat:'Kayıp riskini ve geri dönüşleri izle',tahmin:'Satış, ciro ve stok ihtiyacını öngör',satinal:'Tedarikçi tekliflerini karşılaştır',mudur:'Günün işlerini önceliklendir',gider:'Ödenen ve bekleyen giderleri izle',crm:'Müşteri 360° ve Akıllı Satış Asistanı',teslimtakip:'Kısmi teslimatları takip et',tahsilat:'Vadeleri ve kalan alacakları gör','rapor-arsivi':'Sağlık skorunu ve haftaları incele'
    };
    function preview(x){
      const [title,...lines]=x.sample.split('|');

      const drawings={
        icerik:'M9 8h62v41H9zM9 19h62M23 3v10M56 3v10M33 25l15 9-15 9z',
        garanti:'M20 4h40v45H20zM28 12h24M28 19h17M40 23l11 4v6q0 7-11 11-11-4-11-11v-6zM35 33l4 4 7-8',
        simule:'M6 11h15m10 0h42M6 27h43m10 0h14M6 43h22m10 0h35M21 6h10v10H21zM49 22h10v10H49zM28 38h10v10H28z',
        memnuniyet:'M9 4h62v35H37L22 50V39H9zM25 15h5M50 15h5M26 23q14 17 28 0',
        abonelik:'M15 24A25 21 0 0 1 63 17M63 6v12H50M65 30A25 21 0 0 1 17 37M17 48V36h13M37 17v20h10M33 25l12-5M33 30l12-5',
        subeag:'M28 3h24v14H28zM40 17v10M15 35v-8h50v8M4 35h22v15H4zM54 35h22v15H54zM10 41h8M60 41h8',
        demirbas:'M9 6h62v33H9zM5 44h70l-5 5H10zM16 13h21v15H16zM20 17v7M24 17v7M30 17v7M45 21l6 6 12-12',
        bayiag:'M6 48h68M12 44V32h10v12M34 44V24h10v20M56 44V16h10v28M10 23l20-10 12 3L65 4M54 4h11v9',
        insan:'M28 6a9 9 0 1 0 .1 0M9 47a19 17 0 0 1 38 0M49 10a8 8 0 1 1 0 16M51 31q19 0 19 16',
        proje:'M4 5h72v44H4zM28 5v44M52 5v44M10 12h12v9H10zM34 21h12v9H34zM58 30h12v9H58z',
        sozlesme:'M18 3h31l13 13v34H18zM49 3v14h13M26 15h14M26 23h27M26 30h20M26 43q12-19 10-4t11-1l6 3',
        lojistik:'M5 48H52Q66 48 66 36T52 24H23Q10 24 10 13T23 3H76',
        kalite:'M9 15l4 4 8-10m-12 21 4 4 8-10m-12 20 10-10m-10 0 10 10M30 14h40M30 29h40M30 42h28',
        depo:'M6 5v44M74 5v44M6 25h68M6 45h68M14 25V10h22v15m6 0V8h24v17M14 45V30h32v15m6 0V33h14v12',
        atolye:'M5 40h70v9H5zM14 40V23h15v17M48 40V23h15v17M21 16V5h34v11M16 11l5 5 5-5M50 11l5 5 5-5',
        vardiya:'M7 9h66v38H7zM7 19h66M23 4v10M57 4v10M16 27h16m8 0h22M16 37h32m8 0h6',
        sadakat:'M40 47 13 24C-2 3 28-4 40 13 52-4 82 3 67 24ZM22 24h11l5-7 6 15 5-8h9',
        tahmin:'M6 5v40h68M12 35l14-18 15 9 24-19M52 7h13v12M16 41v-4m14 4V27m14 14v-8m14 8V23',satinal:'M7 6h27v40H7zm39 0h27v40H46zM13 16h15m-15 8h10m29-8h15m-15 8h8M51 34l5 5 11-11',
        mudur:'M6 4v43h68M12 36l19-19 14 11L70 5M55 5h15v15',
        gider:'M17 4h46v44l-8-5-8 5-8-5-8 5-8-5-6 5ZM25 13h30M25 22h11m11 0h8M25 32h30',
        crm:'M5 5h70L58 18H22ZM23 24h34L46 35H34ZM35 40h10v8H35Z',
        teslimtakip:'M4 13h37v27H4zM41 22h15l11 10v8H41M14 41a5 5 0 1 0 10 0 5 5 0 1 0-10 0M48 41a5 5 0 1 0 10 0 5 5 0 1 0-10 0M50 9l6 6L70 2',
        tahsilat:'M7 9h64v36H7zM7 9l46-6v6M71 21H47v14h24M54 28h4',
        'rapor-arsivi':'M6 45h68M14 40V25h10v15M34 40V14h10v26M54 40V6h10v34'
      };
      const box=document.createElement('span');box.className='mg-pop';box.setAttribute('aria-hidden','true');
      box.innerHTML='<span class="mg-pi"><span class="mprev"><span style="display:flex;align-items:center;gap:12px;width:81%;font-size:11px;line-height:1.55;color:var(--ink)"><svg viewBox="0 0 80 54" width="66" style="flex:none" fill="none" stroke="var(--green)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><rect width="80" height="54" rx="9" fill="#99bfa126" stroke="none"/><path d="'+drawings[x.v]+'"/><circle cx="71" cy="8" r="5" fill="#f6b81a" stroke="none"/></svg><span><b>'+title+'</b><br>'+lines.join('<br>')+'</span></span></span></span>';
      return box;
    }
    for(const x of group){
      const row=document.createElement('div');row.className='mg-cx';
      row.innerHTML='<a class="mg-row" href="'+x.p+'"><span class="ic"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[x.v]+'"/></svg></span><span class="mg-t"><b>'+x.n+'</b><small>'+x.d+'</small></span></a>';
      row.querySelector('small').textContent=captions[x.v]||x.d;
      row.firstElementChild.append(preview(x));
      pane.lastElementChild.append(row);
    }
    menu.append(button,pane);
    const count=new Set([...menu.querySelectorAll('a.mg-row[href]')].map(a=>a.pathname)).size;
    const counter=document.querySelector('.mega-foot span');
    if(counter)counter.textContent=count+' ürün';
    const css=document.createElement('style');css.textContent='@media(min-width:901px){.mg2:has(#mgp-7){grid-template-rows:repeat(8,auto) 1fr}}';document.head.append(css);
  }
}

// Reklam yöneticisi ve demo için ortak günlük bütçe senaryosu.
(()=>{
  const tl=c=>(c/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function plan(rows,limit){
    const desired=rows.reduce((sum,r)=>sum+r.target,0);
    const scale=desired>limit?limit/desired:1;
    const allocated=rows.map(r=>Math.floor(r.target*scale));
    const used=allocated.reduce((a,b)=>a+b,0);
    return '<p><b>Planlanan '+tl(used)+' / gün</b> · Ayrılmayan '+tl(limit-used)+(desired>limit?' · Öneriler sınıra göre orantılı azaltıldı.':'')+'</p>'+
      '<div style="overflow:auto"><table style="width:100%;text-align:left;white-space:nowrap;border-spacing:14px 9px"><thead><tr>'+
      ['Kampanya / ürün','Dönüşüm','Sipariş maliyeti','Günlük harcama','Günlük öneri','Fark','Gerekçe'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map((r,i)=>'<tr><td>'+esc(r.name)+'</td><td>'+r.rate+'</td><td>'+r.cpa+'</td><td>'+tl(r.base)+'</td><td><b>'+tl(allocated[i])+'</b></td><td>'+(allocated[i]>r.base?'+':'')+tl(allocated[i]-r.base)+'</td><td>'+r.reason+'</td></tr>').join('')+'</tbody></table></div>';
  }
  window.calfaAdPlan=(inputs,limit,period)=>{
    if(!inputs.length)return '<section class="pn-card"><h2>Reklam Bütçe Optimizasyonu</h2><p>Plan için geçerli tarih ve harcama içeren bir rapor ekle.</p></section>';
    const rows=inputs.map(x=>{
      const base=Math.round(x.spend*100/x.days);
      const valid=x.clicks>0&&x.orders>=0&&x.orders<=x.clicks;
      const rate=valid?(100*x.orders/x.clicks).toLocaleString('tr-TR',{maximumFractionDigits:2})+'%':'—';
      const cpa=x.orders>0?tl(Math.round(100*x.spend/x.orders)):'—';
      let factor=1,reason='Koru · artış için sınırlı getiri';
      if(!Number.isFinite(x.net))reason='Maliyet eksik · kontrol et';
      else if(!valid||x.clicks<100||(!x.orders&&x.revenue>0))reason='Dönüşüm verisi yetersiz';
      else if(x.net<0){factor=.7;reason='Reklam sonrası zarar · %30 azalt';}
      else if(x.orders>=5&&x.net>=x.spend*.4){factor=1.2;reason='Kârlı · %20 artış dene';}
      else if(x.orders<5)reason='5 siparişten az · izle';
      return {base,target:Math.round(base*factor),reason,rate,cpa,name:x.name};
    });
    const cap=limit==null?rows.reduce((s,r)=>s+r.base,0):Math.max(0,Math.round(limit*100));
    return '<section class="pn-card box" style="padding:20px;margin:16px 0"><h2>Reklam Bütçe Optimizasyonu</h2><p>'+esc(period)+' · Günlük tutarlar gerçekleşen harcama ortalamasına dayanır.</p>'+
      '<label>Deneme limiti (TL/gün) <input style="max-width:145px;padding:8px;border:1px solid var(--line);border-radius:8px;background:transparent;color:inherit" type="number" min="0" max="100000000" step="0.01" required value="'+cap/100+'" data-ad-limit></label>'+
      '<div data-ad-output aria-live="polite">'+plan(rows,cap)+'</div>'+
      '<details><summary style="cursor:pointer">Öneriler nasıl hesaplanıyor?</summary><p>Dönüşüm, sipariş sayısının tıklamalara oranıdır. Sipariş maliyeti yalnızca reklam harcamasını içerir. En az 100 tıklamada zarar varsa %30 azaltma, en az 5 siparişte reklam sonrası kâr harcamanın en az %40’ıysa %20 artış denenir. Diğer satırlarda ortalama korunur. Bunlar deneme eşikleridir.</p><p>Gerekçe sütunu limit öncesi öneriyi gösterir. Limit düşükse tüm tutarlar orantılı azalır. Fazla bütçe dağıtılmaz. Bu deneme kayıtlı sınırı ve reklam hesabını değiştirmez.</p></details>'+
      '<template data-ad-plan>'+esc(JSON.stringify(rows))+'</template></section>';
  };
  document.addEventListener('input',e=>{
    const input=e.target;
    if(!input.matches('[data-ad-limit]'))return;
    const box=input.closest('section');
    const rows=JSON.parse(box.querySelector('template[data-ad-plan]').content.textContent);
    box.querySelector('[data-ad-output]').innerHTML=input.validity.valid?plan(rows,Math.round(input.valueAsNumber*100)):'0 ile 100 milyon TL arasında geçerli bir tutar gir.';
  });
})();

// Dashboard ilk görünümü katalog yüklenmeden oluşturabilir.
if(window.CALFA_DASH && document.getElementById('ad-cap') && !document.querySelector('[data-ad-limit]')) window.CALFA_DASH.reV();

// Kargo ve iade · son 30 günlük kayıtlar
(()=>{
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const tl=c=>(c/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  function action(reason){
    const s=reason.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g,'').replaceAll('ı','i');
    if(/beden|numara|kalip|dar geldi|buyuk|kucuk|olcu/.test(s))return 'Varyantı ölç. Beden tablosuna gerçek ölçüleri ve kalıp bilgisini ekle.';
    if(/renk|gorsel|fotograf|aciklama/.test(s))return 'Varyant fotoğrafını ürünle karşılaştır. Doğal ışıkta detay görseli ekle.';
    if(/yanlis|eksik|farkli urun/.test(s))return 'Paketlemede barkod ve adet kontrolü yap. Kutu içeriğini ilanda listele.';
    if(/kargo|gec geldi|gecik/.test(s))return 'Sevk ve teslim sürelerini ayrı incele. Gecikmenin başladığı adımı düzelt.';
    if(/kirik|hasar|ezik|sizinti/.test(s))return 'Ambalajın zayıf noktalarını incele. Köşe koruması ve iç dolgu dene.';
    if(/kusur|ariza|bozuk|calismiyor|defolu/.test(s))return 'Aynı partideki ürünleri kontrol et. Sevkten önce işlev testi uygula.';
    return 'Müşteri açıklamalarını incele. Nedeni doğrulamadan ilanı değiştirme.';
  }
  window.calfaReturns=(rows,demo=false)=>{
    const accepted=rows.filter(r=>r.accepted).length;
    const views=['Ürün','Kategori','Varyant','İade nedeni'];
    const tables=['product','category','variant','reason'].map((key,i)=>{
      const map=new Map();
      for(const row of rows){
        const label=row[key]||'Eşleşmedi';
        const group=map.get(label)||{label,n:0,a:0,reasons:new Map()};
        group.n++;if(row.accepted)group.a++;
        const reason=row.reason||'Belirtilmedi';
        group.reasons.set(reason,(group.reasons.get(reason)||0)+1);map.set(label,group);
      }
      return '<div class="scroll" data-return-table '+(i?'hidden':'')+' style="overflow:auto"><table style="width:100%;text-align:left"><thead><tr><th>'+views[i]+'</th><th>Talep</th><th>Kabul</th><th>Tahmini maliyet</th><th>Öncelikli neden ve öneri</th></tr></thead><tbody>'+
        [...map.values()].sort((a,b)=>b.a-a.a||b.n-a.n).map(g=>{
          const [reason,n]=[...g.reasons].sort((a,b)=>b[1]-a[1])[0];
          return '<tr><td>'+esc(g.label)+'</td><td>'+g.n+'</td><td>'+g.a+'</td><td data-accepted="'+g.a+'">—</td><td style="white-space:normal;min-width:210px"><b>'+esc(reason)+' · '+n+'</b><br>'+action(reason)+'</td></tr>';
        }).join('')+'</tbody></table></div>';
    });
    if(!rows.length)return '<section class="pn-card box"><h2>İade Önleme Merkezi</h2><p>Son 30 günde analiz edilecek talep bulunamadı.</p></section>';
    const html='<section class="crm" data-return-plan><section><h2>İade Önleme Merkezi</h2><p>'+(demo?'Örnek veriler · ':'')+'Son 30 gün · '+rows.length+' talep · '+accepted+' kabul. İptal ve retler hariç. Nedenler tüm bu taleplere, maliyet yalnızca kabul edilen kayıtlara dayanır.</p>'+
      '<div class="grid">'+['Dönüş kargosu','Kontrol ve paketleme','Diğer kayıp'].map((label,i)=>'<label>'+label+' (TL/iade)<input type="number" min="0" max="1000000" step="0.01" required data-return-cost value="'+(demo?[65,15,10][i]:i===0?'':0)+'"></label>').join('')+'</div>'+
      '<p>İade başına ortalama giderleri gir. Aynı tutarı iki kez ekleme. Senaryo kaydedilmez.</p><p aria-live="polite"><b>Tahmini toplam maliyet · <span data-accepted="'+accepted+'">—</span></b></p>'+
      '<div class="row">'+views.map((label,i)=>'<button style="cursor:pointer" type="button" data-return-tab="'+i+'" aria-pressed="'+(!i)+'" class="'+(i?'':'primary')+'">'+label+'</button>').join('')+'</div>'+tables.join('')+'</section></section>';
    queueMicrotask(()=>document.querySelectorAll('[data-return-plan]').forEach(update));
    return html;
  };
  function update(root){
    const fields=[...root.querySelectorAll('[data-return-cost]')];
    const cents=fields.reduce((s,f)=>s+Math.round(f.valueAsNumber*100),0);
    const valid=fields.every(f=>f.validity.valid);
    root.querySelectorAll('[data-accepted]').forEach(el=>el.textContent=valid?tl(cents*Number(el.dataset.accepted)):'Giderleri kontrol et');
  }
  document.addEventListener('input',e=>{if(e.target.matches('[data-return-cost]'))update(e.target.closest('[data-return-plan]'))});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-return-tab]');if(!b)return;
    const root=b.closest('[data-return-plan]');
    root.querySelectorAll('[data-return-tab]').forEach(x=>{x.classList.toggle('primary',x===b);x.setAttribute('aria-pressed',String(x===b))});
    root.querySelectorAll('[data-return-table]').forEach((t,i)=>{t.hidden=i!==Number(b.dataset.returnTab);t.style.display=t.hidden?'none':'block'});
  });
  if(window.CALFA_DASH&&document.querySelector('[data-return-pending]'))window.CALFA_DASH.reV();
})();
