/* Calfa yardım botu. Yapay zekâya bağlı değildir: bilgi tabanı bu dosyadadır, eşleştirme tarayıcıda yapılır.
   Yeni bilgi eklemek için KB listesine { k: [anahtar kelimeler], a: 'cevap', l: [[etiket, adres]] } ekle. */
(function () {
  if (window.__calfaHelp) return; window.__calfaHelp = 1;
  var D = document, W = window;

  // ---------- Metin araçları
  var TR = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  function norm(s) {
    return String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
      .replace(/[çğıöşüâîû]/g, function (c) { return TR[c]; })
      .replace(/[^a-z0-9%+\-*/.,x ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function words(s) { return norm(s).replace(/[%+\-*/.,]/g, ' ').split(' ').filter(function (w) { return w.length > 1; }); }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    var p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = p[0]; p[0] = i;
      for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
    }
    return p[b.length];
  }
  // Bir anahtar kelime metinde var mı? Kök eşleşmesi (kargo → kargom, kargoda) ve tek harf yazım hatası kabul edilir.
  function hit(ws, joined, key) {
    if (key.indexOf(' ') > 0) return joined.indexOf(' ' + key) >= 0 ? 2 : 0;
    var exact = key[0] === '='; if (exact) key = key.slice(1);
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (w === key) return 1.4;
      if (exact) continue;
      if (key.length >= 3 && w.indexOf(key) === 0) return 1.2;
      if (key.length >= 5 && lev(w, key) <= 1) return 0.9;
    }
    return 0;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- Bilgi tabanı
  var P = function (f) { return f; };
  var KB = [
    // Genel
    { id: 'nedir', k: ['calfa nedir', 'ne ise yarar', 'ne yapiyor', 'hakkinda', 'calfa ne', 'ne yapar', 'amac'], a: 'Calfa, Trendyol ve Hepsiburada satıcıları için bir asistan. Müşteri sorularına ilanından cevap taslağı hazırlar, gerçek kârını hesaplar, buybox ve stok için uyarır, ilanını yeniden yazar. Son söz her zaman sende: varsayılan ayarda hiçbir şey senin onayın olmadan pazaryerine gitmez.', l: [['Tüm ürünler', 'urunler.html'], ['Örnek paneli gez', 'dashboard.html#demo']] },
    { id: 'urunler', k: ['urunler', 'araclar', 'ozellikler', 'neler var', 'hangi arac', 'moduller', 'tum urun'], a: 'Calfa\'da 20\'den fazla araç var: soru-cevap, kâr hesabı, kampanya hesaplayıcı, fiyat ve buybox alarmı, toplu düzenleme, stok tahmini, ilan yazarı, iade analizi, otomatik kurallar, e-ihracat ve daha fazlası. Her birinin sayfasında panelde hazır mı yoksa yakında mı olduğu yazar.', l: [['Ürünler sayfası', 'urunler.html']] },
    { id: 'fiyat', k: ['=fiyat', 'fiyati ne', 'fiyati kac', 'ucret', 'paket', 'abonelik', 'kac para', 'kac tl', 'ne kadar tutar', 'fiyatlar', 'odeme', 'aylik', 'plan', 'pahali', 'ucuz'], a: 'Üç paket var, fiyatlara KDV dahil ve aylık ödersin:\n• Başlangıç 299 TL/ay: 1 mağaza, ayda 300 soru taslağı.\n• Pro 799 TL/ay: 2 mağaza, Trendyol + Hepsiburada, ayda 1.500 soru taslağı, fiyat ve buybox alarmı.\n• İşletme 1.999 TL/ay: 5 mağazaya kadar, ayda 5.000 soru taslağı, öncelikli destek.\nYıllık sözleşme ve kurulum ücreti yok.', l: [['Fiyatlar ve karşılaştırma', 'fiyatlar.html']] },
    { id: 'baslangic', k: ['baslangic paketi', 'baslangic', '299'], a: 'Başlangıç paketi 299 TL/ay: 1 mağaza ve 1 pazaryeri, ayda 300 soru taslağı, 20 Stüdyo görseli, 5 ürün araştırması, ilan yazarı ve kâr hesabı.', l: [['Başlangıç ile kaydol', 'kaydol.html#baslangic'], ['Paketleri karşılaştır', 'fiyatlar.html']] },
    { id: 'pro', k: ['pro paket', '=pro', '799'], a: 'Pro paketi 799 TL/ay: 2 mağaza (Trendyol + Hepsiburada), ayda 1.500 soru taslağı, 100 Stüdyo görseli, 30 ürün araştırması, fiyat ve buybox alarmı, mağaza puanı koçu, toplu düzenleme ve 10 otomatik kural.', l: [['Pro ile kaydol', 'kaydol.html#pro'], ['Paketleri karşılaştır', 'fiyatlar.html']] },
    { id: 'isletme', k: ['isletme paketi', 'isletme', '1999', 'kurumsal', 'buyuk magaza'], a: 'İşletme paketi 1.999 TL/ay: 5 mağazaya kadar, ayda 5.000 soru taslağı, 400 Stüdyo görseli, yorum ve iade analizi, sınırsız Calfa\'ya sor ve öncelikli destek.', l: [['İşletme ile kaydol', 'kaydol.html#isletme'], ['Paketleri karşılaştır', 'fiyatlar.html']] },
    { id: 'deneme', k: ['deneme', 'demo', 'ucretsiz', 'bedava', 'denemek', 'ornek panel', 'test etmek', 'gormek istiyorum'], a: 'Kayıt olmadan örnek mağazanın panelini gezebilirsin: sorulara cevap onaylayabilir, ürün ekleyebilir, kâr hesaplayabilirsin. Oradaki veriler örnektir, gerçek API anahtarını girme.', l: [['Örnek paneli aç', 'dashboard.html#demo']] },
    { id: 'pilot', k: ['pilot', 'basvuru', 'basvur', 'erken erisim', '99 tl', 'indirim', 'kampanya kodu'], a: 'Pilot programı ilk 15 satıcı için: 6-8 hafta boyunca aylık 99 TL, devam edersen ilk 3 ay %50 indirim. Günde en az 5 müşteri sorusu alan Trendyol satıcıları için uygun. Kurulumu seninle birlikte yapıyoruz.', l: [['Pilota başvur', 'pilot.html']] },
    { id: 'kayit', k: ['kayit', 'kaydol', 'uye ol', 'uyelik', 'hesap ac', 'hesap olustur', 'basla', 'nasil baslarim'], a: 'Kaydolmak için ad, e-posta, telefon, mağaza adı ve pazaryeri yeterli. Kayıttan sonra panelde Trendyol API bilgilerini girip mağazanı bağlarsın.', l: [['Kaydol', 'kaydol.html'], ['Önce pilota bak', 'pilot.html']] },
    { id: 'giris', k: ['giris', 'oturum ac', 'login', 'hesabima', 'panele gir', 'sifremi unuttum', 'sifre sifirla'], a: 'Hesabına giriş sayfasından girersin. Şifreni unuttuysan aynı sayfadaki e-posta bağlantısıyla yeni şifre alabilirsin.', l: [['Giriş yap', 'giris.html']] },
    { id: 'iptal', k: ['iptal', 'abonelik iptal', 'birakmak', 'cikmak', 'sozlesme', 'taahhut', 'uyelik sonlandir', 'hesap sil'], a: 'Taahhüt yok: aylık ödersin, istediğin ay bırakırsın. Üyeliğin bitince API bilgilerin ve verilerin silinir. Mağaza bağlantısını panelde Mağaza ve bağlantı ekranından istediğin an kaldırabilirsin.', l: [['Fiyatlar ve SSS', 'fiyatlar.html#sss'], ['Mağaza ve bağlantı', 'panel.html#magaza']] },
    { id: 'limit', k: ['=sinir', 'sinirlar', 'limit', 'kota', 'kredi', 'ek kredi', 'doldu', 'asarsam'], a: 'Aylık sınırlar yapay zekâ maliyetine göre belirlendi. Sınır dolarsa ek kredi alırsın ya da paketini yükseltirsin. Panelde AI araçları için günlük kullanım sınırı da var; dolarsa ertesi gün açılır.', l: [['Paket sınırları', 'fiyatlar.html']] },
    // Güvenlik ve bağlantı
    { id: 'guvenlik', k: ['guvenlik', 'guvenli', 'veri', 'verilerim', 'sifre veriyor', 'magaza sifre', 'calinir', 'hack', 'gizlilik', 'model egitimi'], a: 'Mağaza şifreni hiçbir zaman istemeyiz; pazaryerinin verdiği API anahtarıyla bağlanırız. Anahtarın şifreli saklanır, ekranda açık görünmez. Verilerin yapay zekâ eğitiminde kullanılmaz ve varsayılan ayarda hiçbir değişiklik onayın olmadan gitmez.', l: [['Veri güvenliği', 'guvenlik.html'], ['Gizlilik politikası', 'gizlilik.html']] },
    { id: 'kvkk', k: ['kvkk', 'aydinlatma', 'kisisel veri', 'kullanim sartlari', 'sartlar', 'sozlesme metni', 'yasal'], a: 'Yasal metinler sitenin altındaki bağlantılarda. Not: şu an taslak hâlindeler ve hukuk incelemesinden sonra son hâlini alacaklar.', l: [['KVKK aydınlatma metni', 'kvkk.html'], ['Gizlilik politikası', 'gizlilik.html'], ['Kullanım şartları', 'kullanim-sartlari.html']] },
    { id: 'api', k: ['api', 'api anahtari', 'api key', 'entegrasyon bilgileri', 'satici id', 'secret', 'anahtar nereden', 'magazami bagla', 'baglanti', 'bagla', 'trendyol bagla'], a: 'Mağazanı bağlamak için Trendyol satıcı panelinde hesap ayarlarındaki "Entegrasyon Bilgileri" bölümünden Satıcı ID, API Key ve API Secret bilgilerini alırsın. Sonra Calfa panelinde Mağaza ve bağlantı ekranına girersin. Bu bilgileri bu sohbete yazma; buradaki bot bir şey kaydetmez ama anahtarlar yalnızca panelde girilmeli.', l: [['Mağaza ve bağlantı', 'panel.html#magaza'], ['Veri güvenliği', 'guvenlik.html']] },
    { id: 'pazaryeri', k: ['hepsiburada', 'n11', 'amazon', 'ciceksepeti', 'pazaryeri', 'pazaryerleri', 'hangi pazaryeri', 'trendyol'], a: 'Şu an panelde Trendyol bağlantısı çalışıyor. Hepsiburada bağlantısı yakında geliyor. Başka pazaryerleri için henüz bir tarih yok.', l: [['Ürünler', 'urunler.html']] },
    { id: 'ortak', k: ['ortaklik', 'resmi', 'trendyol un mu', 'trendyol ortagi', 'bagimsiz'], a: 'Calfa bağımsız bir yazılımdır, pazaryerleriyle ortaklığı yoktur. Pazaryerlerinin satıcılara sunduğu resmî API\'leri kullanır.', l: [['Veri güvenliği', 'guvenlik.html']] },
    { id: 'onay', k: ['onay', 'otomatik cevap', 'kendi kendine', 'onaysiz', 'yanlis cevap', 'hata yaparsa', 'otomatik mod'], a: 'Varsayılan modda Calfa sadece taslak hazırlar, sen onaylarsın. Bilgi ilanında ya da onaylı SSS\'inde yoksa cevabı sana bırakır. Otomatik modu açarsan yalnızca emin olduğu cevapları gönderir; fiyat değişiklikleri ise her zaman senin onayını ister.', l: [['Soru-cevap AI\'ı', 'soru-cevap.html']] },
    // Ürün sayfaları
    { id: 'soru', k: ['soru cevap', 'musteri sorusu', 'sorulara cevap', '=soru', 'sorular', 'sorusu', 'cevap taslagi', '9 saat', 'sss'], a: 'Soru-cevap AI\'ı, gelen müşteri sorusuna ilanındaki bilgiyle ve onayladığın SSS\'lerle cevap taslağı hazırlar. Sen okursun, düzeltirsin, onaylarsın. Panelde gerçek verinle çalışıyor.', l: [['Soru-cevap AI\'ı', 'soru-cevap.html'], ['Panelde sorular', 'panel.html#sorular']] },
    { id: 'kar', k: ['kar hesabi', '=kar', 'karim', 'kari', 'karli', 'karlilik', 'net kar', 'kazanc', 'ne kazaniyorum', 'komisyon', 'maliyet', 'kdv', 'zarar', 'basabas'], a: 'Kâr hesabı her satıştan komisyon, kargo, KDV ve maliyet sonrası gerçekte ne kaldığını gösterir; başabaş fiyatını ve hedef marj için gereken fiyatı da verir. Panelde ürünlerine maliyet girersen bütün ürünlerin kârını görürsün.', l: [['Kâr hesabı', 'kar-hesabi.html'], ['Panelde kâr hesabı', 'panel.html#kar'], ['Ürünler ve maliyet', 'panel.html#urunler']] },
    { id: 'kampanya', k: ['kampanya hesaplayici', 'kampanya', 'indirim daveti', 'kampanyaya katil', 'efsane cuma', 'kasim indirim'], a: 'Kampanya hesaplayıcı, bir kampanya davetine katılmadan önce indirimli fiyatta ve komisyonla kârının ne olacağını gösterir.', l: [['Kampanya hesaplayıcı', 'kampanya-hesaplayici.html'], ['Panelde aç', 'panel.html#kampanya']] },
    { id: 'buybox', k: ['buybox', 'fiyat alarmi', 'alarm', 'rakip fiyat', 'buy box', 'kutuyu kaybettim'], a: 'Fiyat ve buybox alarmı, satıştaki ürünlerinde buybox sıranı ve buybox fiyatını takip eder, kaybettiğinde uyarır. Taban fiyatını belirlersin; Calfa o fiyatın altına hiçbir zaman öneri göndermez ve fiyat değişikliği senin onayınla gider.', l: [['Fiyat alarmı', 'fiyat-alarmi.html'], ['Panelde aç', 'panel.html#fiyat']] },
    { id: 'toplu', k: ['toplu duzenleme', 'toplu', 'toplu fiyat', 'toplu stok', 'hepsini degistir', 'yuzlerce ilan'], a: 'Toplu düzenleme ile seçtiğin ürünlerin fiyatını yüzdeyle ya da tutarla değiştirir, stoğu topluca güncellersin. Göndermeden önce yeni kârı önizlersin; tek seferde %50\'den büyük değişiklik ve taban fiyat altı kabul edilmez.', l: [['Toplu düzenleme', 'toplu-duzenleme.html'], ['Panelde aç', 'panel.html#toplu']] },
    { id: 'stok', k: ['stok tahmini', 'stok', 'tukenme', 'bitecek', 'siparis ver', 'tedarik', 'envanter'], a: 'Stok tahmini son satışlarına bakarak her ürünün kaç gün yeteceğini hesaplar. Tedarik süreni girersen ne zaman ve kaç adet sipariş vermen gerektiğini söyler, sipariş listesini CSV olarak indirirsin.', l: [['Stok tahmini', 'stok-tahmini.html'], ['Panelde aç', 'panel.html#stok']] },
    { id: 'rapor', k: ['haftalik rapor', 'rapor', 'ozet', 'pdf', 'yazdir'], a: 'Haftalık rapor mağazanın satış, kâr, iade ve soru özetini tek sayfada verir; panelden yazdırabilir ya da PDF olarak kaydedebilirsin. Pazartesi e-postası olarak gönderilmesi yakında.', l: [['Haftalık rapor', 'haftalik-rapor.html'], ['Panelde aç', 'panel.html#rapor']] },
    { id: 'satis', k: ['satislar', 'satis', 'ciro', 'siparisler', 'gelir', 'muhasebe dosyasi', 'csv', 'excel'], a: 'Panelde Satışlar ve kâr ekranı son 7, 14 ve 30 günün cirosunu, siparişlerini ve gerçek kârını gösterir. Muhasebecin için CSV dosyası (Excel\'de açılır) indirebilirsin.', l: [['Satışlar ve kâr', 'panel.html#satislar'], ['Muhasebe ve e-fatura', 'muhasebe-e-fatura.html']] },
    { id: 'efatura', k: ['e fatura', 'efatura', 'fatura', 'muhasebe', 'e arsiv', 'muhasebeci'], a: 'Muhasebe dosyası (CSV) panelde hazır. E-fatura kesimi ise bir e-fatura entegratörü bağlantısıyla gelecek, henüz yok.', l: [['Muhasebe ve e-fatura', 'muhasebe-e-fatura.html'], ['Satışlar ve kâr', 'panel.html#satislar']] },
    { id: 'iade', k: ['iade', 'kargo', 'iade nedeni', 'geciken', 'kargo iade', 'iade orani', 'claim'], a: 'Kargo ve iade ekranı son 30 günün iadelerini, nedenlerini ve ürün bazında iade oranını gösterir. Tek tıkla yapay zekâ analizi iadelerin ortak nedenini bulur ve ilanında neyi düzeltmen gerektiğini söyler.', l: [['Kargo ve iade', 'kargo-iade.html'], ['Panelde aç', 'panel.html#iade']] },
    { id: 'yorum', k: ['yorum', 'yorum analizi', 'kotu yorum', 'degerlendirme', 'puan yorum'], a: 'İade nedenleri ve yapay zekâ analizi panelde var. Ürün yorumları Trendyol API\'sinde paylaşılmadığı için yorum analizi henüz yok.', l: [['Yorum ve iade analizi', 'yorum-iade.html'], ['Kargo ve iade', 'panel.html#iade']] },
    { id: 'ilan', k: ['ilan yazari', 'ilan', 'baslik', 'aciklama', 'urun aciklamasi', 'seo', 'listeleme'], a: 'İlan yazarı mevcut ilanını okur, arama yapan müşterinin göreceği daha iyi bir başlık ve açıklama yazar. İlanda olmayan bilgiyi uydurmaz; eksikleri ayrıca listeler.', l: [['İlan yazarı', 'ilan-yazari.html'], ['Panelde aç', 'panel.html#ilan']] },
    { id: 'kelime', k: ['anahtar kelime', 'kelime', 'arama ifadesi', 'arama hacmi', 'etiket'], a: 'Arama ifadesi önerileri İlan yazarının içinde. Arama hacmi verisi henüz yok.', l: [['Anahtar kelime bulucu', 'anahtar-kelime.html'], ['İlan yazarı', 'panel.html#ilan']] },
    { id: 'ihracat', k: ['e ihracat', 'ihracat', 'ceviri', 'yurt disi', 'ingilizce', 'almanca', 'arapca', 'rusca', 'tercume'], a: 'E-ihracat aracı ilanını İngilizce, Almanca, Arapça, Azerbaycan Türkçesi, Rusça ve Rumence\'ye çevirir; hedef pazarda dikkat etmen gerekenleri not eder.', l: [['E-ihracat', 'e-ihracat.html'], ['Panelde aç', 'panel.html#ihracat']] },
    { id: 'takvim', k: ['sezon takvimi', 'sezon', 'takvim', 'ozel gun', 'anneler gunu', 'black friday', 'okula donus', 'bayram', 'yilbasi'], a: 'Sezon takvimi önemli satış dönemlerini (yılbaşı, sevgililer günü, anneler günü, okula dönüş, Kasım indirimleri gibi) gösterir ve haftalar önceden hazırlanman için hatırlatır.', l: [['Sezon takvimi', 'sezon-takvimi.html'], ['Panelde aç', 'panel.html#takvim']] },
    { id: 'kural', k: ['otomatik kurallar', 'kural', 'kurallar', 'uyari', 'bildirim kur', 'otomasyon'], a: 'Otomatik kurallar düşük stok, buybox kaybı, zararına satış, iade artışı ve uzun bekleyen soru için uyarı üretir. Kurallar şimdilik sadece haber verir; fiyat ya da stoğu kendiliğinden değiştirmez.', l: [['Otomatik kurallar', 'otomatik-kurallar.html'], ['Panelde aç', 'panel.html#kurallar']] },
    { id: 'saglik', k: ['magaza puani', 'magaza sagligi', 'puan', 'saglik puani', 'performans'], a: 'Panelin Özet ekranında Calfa\'nın kendi mağaza sağlığı puanı var: soru cevaplama, iade, stok, buybox ve kâr görünürlüğüne bakar. Trendyol\'un resmî mağaza puanı API\'de paylaşılmıyor.', l: [['Mağaza puanı koçu', 'magaza-puani.html'], ['Özet', 'panel.html#ozet']] },
    { id: 'rakip', k: ['rakip takibi', 'rakip', 'rakipler', 'rakip magaza'], a: 'Buybox fiyatı ve sıran Fiyat alarmında görünür. Belirli rakip mağazaları izleme Trendyol API\'sinde olmadığı için henüz yok.', l: [['Rakip takibi', 'rakip-takibi.html'], ['Fiyat alarmı', 'panel.html#fiyat']] },
    { id: 'sor', k: ['calfaya sor', 'calfa ya sor', 'asistana sor', 'magazam hakkinda soru'], a: 'Calfa\'ya sor ekranında mağazan hakkında soru yazarsın ("en çok zarar eden ürünüm hangisi?" gibi); cevap senin ürün ve kâr verinden gelir.', l: [['Calfa\'ya sor', 'calfaya-sor.html'], ['Panelde aç', 'panel.html#sor']] },
    { id: 'mobil', k: ['mobil', 'uygulama', 'telefon', 'android', 'ios', 'iphone', '=app', 'ana ekrana ekle'], a: 'Ayrı bir uygulama indirmen gerekmiyor: paneli telefonunda açıp tarayıcı menüsünden "Ana ekrana ekle" dersen uygulama gibi tam ekran çalışır.', l: [['Mobil uygulama', 'mobil-uygulama.html'], ['Paneli aç', 'panel.html#ozet']] },
    { id: 'whatsapp', k: ['whatsapp', 'telegram', 'sms', 'bildirim', 'e posta bildirimi'], a: 'WhatsApp bildirimleri yakında. Şimdilik uyarılar panelin Özet ekranında toplanıyor.', l: [['WhatsApp bildirimleri', 'whatsapp-bildirim.html'], ['Özet', 'panel.html#ozet']] },
    { id: 'studyo', k: ['studyo', 'gorsel', 'fotograf', 'resim', 'arka plan', 'video', 'story'], a: 'Stüdyo (telefon fotoğrafından pazaryerine hazır görsel) ve Stüdyo video yakında geliyor. Nasıl çalışacağını örnek panelde görebilirsin.', l: [['Stüdyo', 'studyo.html'], ['Stüdyo video', 'studyo-video.html']] },
    { id: 'reklam', k: ['reklam', 'reklam yoneticisi', 'reklam butcesi', 'acos', 'roas'], a: 'Reklam yöneticisi yakında. Trendyol reklam verisi şu an API\'de paylaşılmadığı için panelde henüz yok.', l: [['Reklam yöneticisi', 'reklam-yoneticisi.html']] },
    { id: 'pazar', k: ['pazar arastirmasi', 'arastirma', 'ne satsam', 'urun bulma', 'trend urun', 'nis'], a: 'Pazar araştırması yakında. Örnek panelde nasıl çalışacağını görebilirsin.', l: [['Pazar araştırması', 'pazar-arastirmasi.html'], ['Örnek panel', 'dashboard.html#demo']] },
    { id: 'ekip', k: ['=ekip', 'calisan', 'yetki', 'kullanici ekle', 'personel', 'birden fazla kisi'], a: 'Ekip ve yetkiler (çalışan ekleyip kimin neyi onaylayacağını belirleme) yakında geliyor.', l: [['Ekip ve yetkiler', 'ekip-yetkiler.html']] },
    // Panel nasıl yapılır
    { id: 'guncelle', k: ['trendyoldan guncelle', 'trendyol dan guncelle', 'guncelle', 'calismiyor', 'hata aliyorum', 'senkron', 'veriler gelmiyor', 'urunlerim gorunmuyor', 'yenile', 'veri yok'], a: 'Panelde Özet ekranındaki "Trendyol\'dan güncelle" düğmesi ürünleri, son 30 günün siparişlerini, iadeleri ve buybox durumunu çeker. Ayrıca her birkaç dakikada otomatik güncellenir. Hiç veri yoksa önce Mağaza ve bağlantı ekranında API bilgilerini kontrol et.', l: [['Özet', 'panel.html#ozet'], ['Mağaza ve bağlantı', 'panel.html#magaza']] },
    { id: 'maliyetgir', k: ['maliyet gir', 'maliyet nasil', 'alis fiyati', 'kargo ucreti gir', 'urun maliyeti'], a: 'Panelde Ürünler ve maliyet ekranında her ürünün alış maliyetini, kargo ve diğer giderini yazarsın. Bu bilgiler sadece sende kalır ve kâr hesaplarının tamamı bunlara göre yapılır.', l: [['Ürünler ve maliyet', 'panel.html#urunler']] },
    { id: 'fiyatdegis', k: ['fiyatimi', 'fiyatlarimi', 'degistir', 'fiyat degistir', 'fiyat guncelle', 'fiyat gonder', 'stok guncelle', 'fiyati dusur'], a: 'Fiyatı tek tek Fiyat alarmı ekranından, topluca Toplu düzenleme ekranından değiştirirsin. Her değişiklik önce önizlenir, onaylarsan Trendyol\'a gönderilir ve sonucu ekranda görünür. Aynı değişikliği 15 dakika içinde tekrar göndermek Trendyol tarafından engellenir.', l: [['Fiyat alarmı', 'panel.html#fiyat'], ['Toplu düzenleme', 'panel.html#toplu']] },
    { id: 'panel', k: ['panel', 'dashboard', 'yonetim paneli', 'kontrol paneli'], a: 'Gerçek mağaza verinle çalışan panel giriş yaptıktan sonra açılır. Kayıt olmadan bakmak istersen örnek panel var.', l: [['Panele git', 'panel.html'], ['Örnek panel', 'dashboard.html#demo']] },
    { id: 'iletisim', k: ['iletisim', 'destek', 'yardim', 'musteri hizmetleri', 'telefon numarasi', '=mail', 'ulasmak', 'canli destek', 'insan', 'sorun', 'problem', 'sikayet'], a: 'Ben site içi yardım botuyum. Bir insanla konuşmak istersen pilot başvuru formunu doldurabilirsin, ekip seninle iletişime geçer. Destek kanalları pakete göre değişir: Başlangıç e-posta, Pro e-posta ve WhatsApp, İşletme öncelikli destek.', l: [['Pilot başvurusu', 'pilot.html'], ['Paketler', 'fiyatlar.html']] },
    { id: 'kim', k: ['kimsin', 'sen kimsin', 'adin ne', 'bot musun', 'yapay zeka misin', 'robot musun', 'insan misin'], a: 'Ben Calfa\'nın site içi yardım botuyum. Yapay zekâya bağlı değilim; site hakkında öğretilen bilgilerle cevap veriyorum. Bilmediğim bir şey sorarsan seni doğru sayfaya yönlendirmeye çalışırım.' },
    // Gündelik
    { id: 'selam', k: ['merhaba', 'selam', 'slm', 'mrb', '=sa', 'selamun aleykum', '=hey', 'iyi gunler', 'gunaydin', 'iyi aksamlar', '=hi', 'hello'], a: '@greet' },
    { id: 'nasil', k: ['nasilsin', 'naber', 'ne haber', 'iyi misin', 'nasil gidiyor', 'keyifler'], a: 'İyiyim, teşekkür ederim. Sen nasılsın? Calfa ya da mağazanla ilgili ne sormak istersin?' },
    { id: 'iyiyim', k: ['iyiyim', 'ben de iyiyim', 'fena degil', 'super', 'harika'], a: 'Sevindim! Nasıl yardımcı olabilirim?' },
    { id: 'tesekkur', k: ['tesekkur', 'tesekkurler', 'sag ol', 'sagol', 'eyvallah', 'tsk', 'thanks', 'cok iyi', 'yardimci oldun'], a: 'Rica ederim! Başka bir sorun olursa buradayım.' },
    { id: 'hosca', k: ['gorusuruz', 'hoscakal', 'bye', 'iyi geceler', 'kapat', 'tamamdir'], a: 'Görüşmek üzere! Satışların bol olsun.' },
    { id: 'saat', k: ['saat kac', '=saat', 'su an saat'], a: '@time' },
    { id: 'tarih', k: ['bugun ne', '=tarih', 'gunlerden ne', 'hangi gun', 'bugunun tarihi', 'ayin kaci', 'bugun gunlerden'], a: '@date' },
    { id: 'yilbasi', k: ['yilbasina kac gun', 'yilbasina ne kadar', 'yeni yila'], a: '@newyear' },
    { id: 'saka', k: ['saka', 'espri', 'fikra', 'guldur', 'komik'], a: '@joke' },
    { id: 'hava', k: ['hava durumu', 'hava nasil', 'yagmur', 'kar yagacak mi'], a: 'Hava durumuna bakamıyorum, çünkü internete bağlı değilim. Ama kargo gecikmeleri için Kargo ve iade ekranına bakabilirim diyebilirim. 🙂', l: [['Kargo ve iade', 'panel.html#iade']] },
    { id: 'motivasyon', k: ['motivasyon', 'satis yapamiyorum', 'satis artir', 'nasil daha cok satarim', 'tavsiye', 'ipucu', 'daha cok sat'], a: 'Satışı artırmak için en hızlı üç adım: soruları hızlı cevapla (Trendyol cevap süresini önemser), ilan başlığını müşterinin aradığı kelimelerle yaz ve zararına satan ürünlerini bul. Calfa\'da üçü için de araç var.', l: [['Soru-cevap', 'soru-cevap.html'], ['İlan yazarı', 'ilan-yazari.html'], ['Kâr hesabı', 'kar-hesabi.html']] },
    { id: 'kufur', k: ['aptal', 'salak', 'gerizekali', 'berbat', 'rezalet', 'ise yaramaz'], a: 'Üzgünüm, aradığını bulamadıysam yeniden deneyelim. Sorunu bir iki kelimeyle yazarsan (örneğin "fiyat", "iade", "mağaza bağlama") doğru sayfayı göstereyim.' }
  ];

  var JOKES = [
    'Kargocu kapıyı çaldı, kutu boştu. Meğer ürün "stokta yok" yazıyormuş. 📦',
    'Satıcı rüyasında buybox\'ı kazanmış. Uyanınca fiyatı 1 kuruş düşürmüş, rakip de 2 kuruş. 😄',
    'Müşteri sordu: "Bu tişört beden beden mi?" Satıcı cevapladı: "Hayır, tek tek." 👕',
    'Excel\'e "seni seviyorum" yazdım, #DEĞER! hatası verdi.'
  ];
  var CHIPS = [['Calfa nedir?', 'Calfa nedir'], ['Fiyatlar', 'Fiyatlar ne kadar'], ['Mağazamı nasıl bağlarım?', 'Mağazamı nasıl bağlarım'], ['Kâr hesabı', 'Kâr hesabı'], ['Örnek panel', 'Demo'], ['Güvenlik', 'Verilerim güvende mi']];

  // ---------- Gündelik hesaplar
  var DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function special(a) {
    var d = new Date();
    if (a === '@time') return 'Şu an saat ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' (cihazının saatine göre).';
    if (a === '@date') return 'Bugün ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + DAYS[d.getDay()] + '.';
    if (a === '@newyear') { var n = Math.ceil((new Date(d.getFullYear() + 1, 0, 1) - d) / 864e5); return 'Yılbaşına ' + n + ' gün kaldı. Yılbaşı satışlarına hazırlık için Sezon takvimine göz atabilirsin.'; }
    if (a === '@joke') return JOKES[Math.floor(Math.random() * JOKES.length)];
    if (a === '@greet') { var h = d.getHours(); return (h < 11 ? 'Günaydın' : h < 18 ? 'Merhaba' : 'İyi akşamlar') + '! Ben Calfa\'nın yardım botuyum. Ürünler, fiyatlar, mağaza bağlama ya da panel hakkında sorabilirsin.'; }
    return a;
  }
  var fmt = function (n) { return (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 }); };
  function numOf(s) { s = s.replace(/\s/g, ''); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ''); return parseFloat(s.replace(',', '.')); }
  // "1500'ün %20'si", "%20 1500", "1200 + %20 kdv", "250*4", "1000 tl kdv hariç"
  function calc(raw) {
    var s = String(raw).toLowerCase().replace(/[’']/g, ' ').replace(/×/g, '*').replace(/÷/g, '/');
    var NUM = /\d[\d.,]*/g, pm = s.match(/%\s*(\d[\d.,]*)|(\d[\d.,]*)\s*%/);
    if (pm) {
      var pct = numOf(pm[1] || pm[2]), rest = s.replace(pm[0], ' ').match(NUM), base = rest ? numOf(rest[0]) : NaN;
      if (isFinite(base) && isFinite(pct)) {
        if (/kdv/.test(s) && /har[iı][cç]|kdvsiz|ekle/.test(s)) return fmt(base) + ' TL + %' + fmt(pct) + ' KDV = ' + fmt(base * (1 + pct / 100)) + ' TL (KDV ' + fmt(base * pct / 100) + ' TL).';
        if (/kdv/.test(s)) return fmt(base) + ' TL KDV dahil ise KDV hariç tutar ' + fmt(base / (1 + pct / 100)) + ' TL, içindeki KDV ' + fmt(base - base / (1 + pct / 100)) + ' TL.';
        if (/ekle|\+|fazla|art|zam/.test(s)) return fmt(base) + ' + %' + fmt(pct) + ' = ' + fmt(base * (1 + pct / 100));
        if (/[cç][iı]kar|d[uü][sş]|indirim|eksi|-/.test(s)) return fmt(base) + ' - %' + fmt(pct) + ' = ' + fmt(base * (1 - pct / 100));
        return fmt(base) + ' sayısının %' + fmt(pct) + '\'si ' + fmt(base * pct / 100) + '.';
      }
    }
    var e = s.replace(/kac eder|kaç eder|kaçtır|kactir|nedir|eder|=|\?/g, '').replace(/\bx\b/g, '*').trim();
    if (/^[\d\s.,+\-*/()]+$/.test(e) && /\d\s*[+\-*/]\s*[\d(]/.test(e)) {
      var t = e.replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2').replace(/,/g, '.');
      try { var v = parse(t); if (isFinite(v)) return e.replace(/\s+/g, ' ') + ' = ' + fmt(v); } catch (_) { }
    }
    return null;
  }
  // Küçük, güvenli aritmetik ayrıştırıcı (eval kullanmaz).
  function parse(str) {
    var i = 0;
    function sp() { while (str[i] === ' ') i++; }
    function num() { sp(); var j = i; while (/[\d.]/.test(str[i] || '')) i++; if (j === i) throw 0; return parseFloat(str.slice(j, i)); }
    function fac() { sp(); if (str[i] === '-') { i++; return -fac(); } if (str[i] === '(') { i++; var v = ex(); sp(); if (str[i++] !== ')') throw 0; return v; } return num(); }
    function term() { var v = fac(); for (;;) { sp(); var c = str[i]; if (c === '*' || c === '/') { i++; var r = fac(); v = c === '*' ? v * r : v / r; } else return v; } }
    function ex() { var v = term(); for (;;) { sp(); var c = str[i]; if (c === '+' || c === '-') { i++; var r = term(); v = c === '+' ? v + r : v - r; } else return v; } }
    var v = ex(); sp(); if (i < str.length) throw 0; return v;
  }

  // ---------- Eşleştirme
  function match(q) {
    var ws = words(q), joined = ' ' + ws.join(' ') + ' ', out = [];
    if (!ws.length) return out;
    KB.forEach(function (it) {
      var sc = 0, n = 0;
      it.k.forEach(function (key) { var h = hit(ws, joined, key[0] === '=' ? '=' + norm(key.slice(1)) : norm(key)); if (h) { sc += h * (key.length > 6 ? 1.3 : 1); n++; } });
      if (sc) out.push({ it: it, sc: sc + n * 0.2 });
    });
    out.sort(function (a, b) { return b.sc - a.sc; });
    return out;
  }
  function answer(q) {
    var c = calc(q);
    if (c) return { a: c + (/kdv|%/.test(q.toLowerCase()) ? '\nÜrün bazında komisyon ve KDV ile net kâr için Kâr hesabını kullanabilirsin.' : ''), l: /kdv|%/.test(q.toLowerCase()) ? [['Kâr hesabı', 'kar-hesabi.html']] : null };
    var r = match(q);
    if (!r.length || r[0].sc < 1) {
      return { a: 'Bunu tam anlayamadım. Bir iki kelimeyle tekrar yazar mısın? Örneğin "fiyatlar", "iade", "mağaza bağlama" ya da "kâr hesabı". Aşağıdan da seçebilirsin.', chips: true };
    }
    var top = r[0].it, rel = r.slice(1, 4).filter(function (x) { return x.sc >= r[0].sc * 0.6 && x.it.id !== top.id && x.it.l; });
    return { a: special(top.a), l: top.l, rel: rel.map(function (x) { return x.it; }) };
  }

  // ---------- Arayüz
  var LOGO = '<svg viewBox="0 0 100 108" aria-hidden="true"><path d="M18 0h64a18 18 0 0 1 18 18v52a18 18 0 0 1-18 18H34L12 104l4-16A18 18 0 0 1 0 70V18A18 18 0 0 1 18 0z" fill="#14532d"/><path d="M66 30A22 22 0 1 0 66 62" stroke="#fff" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="76" cy="20" r="7" fill="#f6b81a"/></svg>';
  var CSS = '#hb-btn{position:fixed;right:20px;bottom:20px;z-index:2147483000;width:62px;height:62px;border:0;padding:0;background:none;cursor:pointer;filter:drop-shadow(0 8px 18px rgba(20,83,45,.35));transition:transform .2s ease}' +
    '#hb-btn:hover{transform:translateY(-2px) scale(1.04)}#hb-btn:focus-visible{outline:3px solid #f6b81a;outline-offset:4px;border-radius:16px}#hb-btn svg{width:100%;height:100%;display:block}' +
    '#hb-btn .hb-dot{position:absolute;top:-4px;left:-6px;background:#f6b81a;color:#13201a;font:700 11px/1 Figtree,system-ui,sans-serif;padding:5px 7px;border-radius:999px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,.15);transform:translateX(-100%);pointer-events:none}' +
    '#hb-btn.open .hb-dot{display:none}' +
    '#hb{position:fixed;right:20px;bottom:94px;z-index:2147483000;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 120px));display:flex;flex-direction:column;background:#fbfaf6;color:#13201a;border:1px solid rgba(20,83,45,.14);border-radius:18px;box-shadow:0 24px 60px rgba(10,30,18,.28);overflow:hidden;font:400 14.5px/1.5 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;opacity:0;transform:translateY(12px) scale(.98);transform-origin:bottom right;pointer-events:none;visibility:hidden;transition:opacity .18s ease,transform .18s ease,visibility 0s linear .18s}' +
    '#hb.on{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition:opacity .18s ease,transform .18s ease}' +
    '#hb header{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#14532d;color:#fff}#hb header svg{width:30px;height:32px;flex:none}#hb header svg path:first-child{fill:#fff}#hb header svg path:nth-child(2){stroke:#14532d}' +
    '#hb header b{display:block;font-size:15px}#hb header small{display:block;opacity:.8;font-size:12px}#hb header .hb-x{margin-left:auto;background:rgba(255,255,255,.12);border:0;color:#fff;width:32px;height:32px;border-radius:10px;font-size:20px;line-height:1;cursor:pointer}#hb header .hb-x:hover{background:rgba(255,255,255,.22)}' +
    '#hb-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}' +
    '.hb-m{max-width:88%;padding:9px 12px;border-radius:14px;white-space:pre-line;word-wrap:break-word}.hb-bot{align-self:flex-start;background:#fff;border:1px solid rgba(20,83,45,.12);border-bottom-left-radius:4px}.hb-me{align-self:flex-end;background:#14532d;color:#fff;border-bottom-right-radius:4px}' +
    '.hb-ls{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.hb-ls a{display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:999px;background:#eaf3ec;color:#14532d;font-weight:600;font-size:13px;text-decoration:none}.hb-ls a:hover{background:#d5eadb}.hb-ls a::after{content:"→";font-weight:700}' +
    '.hb-rel{margin-top:8px;font-size:12.5px;color:#55635b}.hb-rel button{background:none;border:0;padding:0 6px 0 0;color:#14532d;font:inherit;font-weight:600;text-decoration:underline;cursor:pointer}' +
    '.hb-chips{display:flex;flex-wrap:wrap;gap:6px}.hb-chips button{border:1px solid rgba(20,83,45,.25);background:#fff;color:#14532d;border-radius:999px;padding:6px 11px;font:600 13px/1.2 inherit;font-family:inherit;cursor:pointer}.hb-chips button:hover{background:#eaf3ec}' +
    '#hb form{display:flex;gap:8px;padding:10px;border-top:1px solid rgba(20,83,45,.1);background:#fff}#hb input{flex:1;min-width:0;border:1px solid rgba(20,83,45,.2);border-radius:12px;padding:10px 12px;font:inherit;color:inherit;background:#fbfaf6}#hb input:focus{outline:2px solid #14532d;outline-offset:0}' +
    '#hb form button{border:0;background:#14532d;color:#fff;border-radius:12px;padding:0 14px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}#hb form button:hover{background:#0f4024}' +
    '#hb .hb-ft{padding:0 12px 8px;background:#fff;font-size:11px;color:#7a857f;text-align:center}' +
    '.hb-typing{display:inline-flex;gap:4px}.hb-typing i{width:6px;height:6px;border-radius:50%;background:#14532d;opacity:.35;animation:hbt 1s infinite}.hb-typing i:nth-child(2){animation-delay:.15s}.hb-typing i:nth-child(3){animation-delay:.3s}@keyframes hbt{50%{opacity:1}}' +
    'body.hb-on .toast{right:96px}' +
    '@media (max-width:520px){#hb{right:12px;bottom:86px;height:calc(100vh - 110px)}#hb-btn{right:14px;bottom:14px;width:56px;height:56px}#hb-btn .hb-dot{display:none}}' +
    '@media (prefers-reduced-motion:reduce){#hb,#hb-btn{transition:none}.hb-typing i{animation:none}}' +
    '@media print{#hb,#hb-btn{display:none!important}}';

  function el(t, a, h) { var e = D.createElement(t); if (a) for (var k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; }
  function init() {
    D.head.appendChild(el('style', { id: 'hb-css' }, CSS));
    D.body.classList.add('hb-on');
    var btn = el('button', { id: 'hb-btn', type: 'button', 'aria-label': 'Yardım botunu aç', 'aria-expanded': 'false', 'aria-controls': 'hb', title: 'Yardım' }, LOGO + '<span class="hb-dot">Yardım?</span>');
    var box = el('section', { id: 'hb', role: 'dialog', 'aria-label': 'Calfa yardım', 'aria-hidden': 'true' },
      '<header>' + LOGO + '<div><b>Calfa yardım</b><small>Site ve panel hakkında sor</small></div><button class="hb-x" type="button" aria-label="Kapat">×</button></header>' +
      '<div id="hb-log" aria-live="polite"></div>' +
      '<form autocomplete="off"><input id="hb-in" maxlength="300" placeholder="Bir şey sor, örneğin: fiyatlar" aria-label="Sorunu yaz"><button type="submit">Gönder</button></form>' +
      '<div class="hb-ft">Otomatik yardım botu. Şifre ya da API anahtarı yazma.</div>');
    D.body.appendChild(box); D.body.appendChild(btn);
    var log = box.querySelector('#hb-log'), inp = box.querySelector('#hb-in'), store = W.sessionStorage, hist = [];
    try { hist = JSON.parse(store.getItem('calfa-help') || '[]'); } catch (_) { hist = []; }
    var save = function () { try { store.setItem('calfa-help', JSON.stringify(hist.slice(-40))); } catch (_) { } };
    var bottom = function () { log.scrollTop = log.scrollHeight; };

    function render(m) {
      var d = el('div', { class: 'hb-m ' + (m.me ? 'hb-me' : 'hb-bot') });
      d.textContent = m.t;
      if (m.l && m.l.length) {
        var ls = el('div', { class: 'hb-ls' });
        m.l.forEach(function (x) { if (!/^[a-z0-9\-]+\.html(#[a-z0-9\-]*)?$/i.test(x[1])) return; var a = el('a', { href: x[1] }); a.textContent = x[0]; ls.appendChild(a); });
        d.appendChild(ls);
      }
      if (m.rel && m.rel.length) {
        var r = el('div', { class: 'hb-rel' }); r.appendChild(D.createTextNode('İlgili: '));
        m.rel.forEach(function (x) { var b = el('button', { type: 'button' }); b.textContent = x[0]; b.onclick = function () { ask(x[1]); }; r.appendChild(b); });
        d.appendChild(r);
      }
      log.appendChild(d);
      if (m.chips) log.appendChild(chips());
    }
    function chips() {
      var c = el('div', { class: 'hb-chips' });
      CHIPS.forEach(function (x) { var b = el('button', { type: 'button' }); b.textContent = x[0]; b.onclick = function () { c.remove(); ask(x[1]); }; c.appendChild(b); });
      return c;
    }
    function push(m) { hist.push(m); save(); render(m); bottom(); }
    function ask(q) {
      q = String(q || '').trim(); if (!q) return;
      if (/\b(sk|sb)_(live|test|secret|publishable)_|[A-Za-z0-9]{28,}/.test(q)) {
        push({ me: 1, t: '••• (gizlendi)' });
        push({ t: 'Bu bir anahtar ya da şifre gibi görünüyor, o yüzden göstermedim ve kaydetmedim. Anahtarlarını yalnızca panelde Mağaza ve bağlantı ekranına gir.', l: [['Mağaza ve bağlantı', 'panel.html#magaza']] });
        return;
      }
      push({ me: 1, t: q });
      var ty = el('div', { class: 'hb-m hb-bot' }, '<span class="hb-typing"><i></i><i></i><i></i></span>'); log.appendChild(ty); bottom();
      setTimeout(function () {
        ty.remove();
        var r = answer(q);
        push({ t: r.a, l: r.l || null, chips: !!r.chips, rel: (r.rel || []).map(function (x) { return [x.l[0][0], x.k[0].replace(/^=/, '')]; }) });
      }, 260 + Math.min(500, q.length * 8));
    }
    function open(v) {
      box.classList.toggle('on', v); btn.classList.toggle('open', v);
      btn.setAttribute('aria-expanded', v); box.setAttribute('aria-hidden', !v);
      btn.setAttribute('aria-label', v ? 'Yardım botunu kapat' : 'Yardım botunu aç');
      if (v) {
        if (!log.childNodes.length) {
          if (hist.length) hist.forEach(render);
          else push({ t: special('@greet'), chips: true });
        }
        bottom(); setTimeout(function () { inp.focus(); }, 60);
      }
      try { store.setItem('calfa-help-open', v ? '1' : ''); } catch (_) { }
    }
    btn.onclick = function () { open(!box.classList.contains('on')); };
    box.querySelector('.hb-x').onclick = function () { open(false); btn.focus(); };
    box.querySelector('form').onsubmit = function (e) { e.preventDefault(); var v = inp.value; inp.value = ''; ask(v); };
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) { open(false); btn.focus(); } });
    try { if (store.getItem('calfa-help-open')) open(true); } catch (_) { }
    W.calfaHelp = { open: function () { open(true); }, ask: function (q) { open(true); ask(q); }, answer: answer };
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
