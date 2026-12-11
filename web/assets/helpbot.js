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
  function swap(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length - 1; i++) if (a[i] !== b[i]) return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); return false; }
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
      if (key.length >= 5 && (lev(w, key) <= 1 || swap(w, key))) return key.length >= 6 ? 0.9 : 0.6;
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
    { id: 'kayit', k: ['kayit', 'kaydol', 'uye ol', 'uyelik', 'hesap ac', 'hesap olustur', 'basla', 'nasil baslarim'], a: 'Kaydolmak için ad, e-posta, telefon, mağaza adı ve pazaryeri yeterli. Kayıttan sonra panelde Trendyol API bilgilerini girip mağazanı bağlarsın.', l: [['Kaydol', 'kaydol.html'], ['Önce demoya bak', 'dashboard.html#demo']] },
    { id: 'kurulum', k: ['kurulum', 'kurmak', 'ne kadar surer', 'kac dakika', 'zor mu', 'teknik bilgi', 'nasil calisir', 'nasil isliyor'], a: 'Kurulum yaklaşık 5 dakika sürer ve teknik bilgi gerektirmez: hesabını açarsın, Trendyol satıcı panelinden API bilgilerini kopyalayıp Calfa\'ya yapıştırırsın. Calfa ürünlerini ve sorularını okur, taslak hazırlar; sen onaylarsın.', l: [['Kaydol', 'kaydol.html'], ['Önce demoya bak', 'dashboard.html#demo']] },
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
    { id: 'studyo', k: ['studyo', 'gorsel', 'fotograf', 'resim', 'arka plan', 'beyaz fon', 'urun fotografi', 'cekim'], a: 'Stüdyo, telefonla çektiğin ürün fotoğrafından pazaryerine hazır görseller üretir: beyaz fon, stüdyo ışığı, yaşam alanı, ölçü görseli ve renk varyantı. Aşağıdan modları deneyebilirsin. Stüdyo yakında panele geliyor.', l: [['Stüdyo', 'studyo.html'], ['Stüdyo video', 'studyo-video.html']] },
    { id: 'studyovideo', k: ['studyo video', '=video', 'videosu', 'story', 'reels', 'kisa video'], a: 'Stüdyo video, ürün fotoğrafından 9:16 story ve kısa ürün videosu üretir. Yakında geliyor.', l: [['Stüdyo video', 'studyo-video.html'], ['Stüdyo', 'studyo.html']] },
    { id: 'reklam', k: ['reklam', 'reklam yoneticisi', 'reklam butcesi', 'acos', 'roas'], a: 'Reklam yöneticisi yakında. Trendyol reklam verisi şu an API\'de paylaşılmadığı için panelde henüz yok.', l: [['Reklam yöneticisi', 'reklam-yoneticisi.html']] },
    { id: 'pazar', k: ['pazar arastirmasi', 'arastirma', 'ne satsam', 'urun bulma', 'trend urun', 'nis'], a: 'Pazar araştırması yakında. Örnek panelde nasıl çalışacağını görebilirsin.', l: [['Pazar araştırması', 'pazar-arastirmasi.html'], ['Örnek panel', 'dashboard.html#demo']] },
    { id: 'ekip', k: ['=ekip', 'calisan', 'yetki', 'kullanici ekle', 'personel', 'birden fazla kisi'], a: 'Ekip ve yetkiler (çalışan ekleyip kimin neyi onaylayacağını belirleme) yakında geliyor.', l: [['Ekip ve yetkiler', 'ekip-yetkiler.html']] },
    // Panel nasıl yapılır
    { id: 'guncelle', k: ['trendyoldan guncelle', 'trendyol dan guncelle', 'guncelle', 'calismiyor', 'hata aliyorum', 'senkron', 'veriler gelmiyor', 'urunlerim gorunmuyor', 'yenile', 'veri yok'], a: 'Panelde Özet ekranındaki "Trendyol\'dan güncelle" düğmesi ürünleri, son 30 günün siparişlerini, iadeleri ve buybox durumunu çeker. Ayrıca her birkaç dakikada otomatik güncellenir. Hiç veri yoksa önce Mağaza ve bağlantı ekranında API bilgilerini kontrol et.', l: [['Özet', 'panel.html#ozet'], ['Mağaza ve bağlantı', 'panel.html#magaza']] },
    { id: 'maliyetgir', k: ['maliyet gir', 'maliyet nasil', 'alis fiyati', 'kargo ucreti gir', 'urun maliyeti'], a: 'Panelde Ürünler ve maliyet ekranında her ürünün alış maliyetini, kargo ve diğer giderini yazarsın. Bu bilgiler sadece sende kalır ve kâr hesaplarının tamamı bunlara göre yapılır.', l: [['Ürünler ve maliyet', 'panel.html#urunler']] },
    { id: 'fiyatdegis', k: ['fiyatimi', 'fiyatlarimi', 'degistir', 'fiyat degistir', 'fiyat guncelle', 'fiyat gonder', 'stok guncelle', 'fiyati dusur'], a: 'Fiyatı tek tek Fiyat alarmı ekranından, topluca Toplu düzenleme ekranından değiştirirsin. Her değişiklik önce önizlenir, onaylarsan Trendyol\'a gönderilir ve sonucu ekranda görünür. Aynı değişikliği 15 dakika içinde tekrar göndermek Trendyol tarafından engellenir.', l: [['Fiyat alarmı', 'panel.html#fiyat'], ['Toplu düzenleme', 'panel.html#toplu']] },
    { id: 'panel', k: ['panel', 'dashboard', 'yonetim paneli', 'kontrol paneli'], a: 'Gerçek mağaza verinle çalışan panel giriş yaptıktan sonra açılır. Kayıt olmadan bakmak istersen örnek panel var.', l: [['Panele git', 'panel.html'], ['Örnek panel', 'dashboard.html#demo']] },
    { id: 'iletisim', k: ['iletisim', 'destek', 'yardim', 'musteri hizmetleri', 'telefon numarasi', '=mail', 'ulasmak', 'canli destek', 'insan', 'sorun', 'problem', 'sikayet'], a: 'Ben Calfa Yardım Asistanı, otomatik bir yardımcıyım. Bir insanla konuşmak istersen pilot başvuru formunu doldurabilirsin, ekip seninle iletişime geçer. Destek kanalları pakete göre değişir: Başlangıç e-posta, Pro e-posta ve WhatsApp, İşletme öncelikli destek.', l: [['Pilot başvurusu', 'pilot.html'], ['Paketler', 'fiyatlar.html']] },
    { id: 'kim', k: ['kimsin', 'sen kimsin', 'adin ne', 'bot musun', 'yapay zeka misin', 'robot musun', 'insan misin'], a: 'Ben Calfa Yardım Asistanı. Bir yapay zekâ değilim; Calfa\'nın sitesi, ürünleri ve paneli hakkında bana öğretilen bilgilerle cevap veriyorum. Bilmediğim bir şey sorarsan seni doğru sayfaya yönlendirmeye çalışırım.' },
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
  var CHIPS = [['Calfa nedir?', 'Calfa nedir'], ['Fiyatlar', 'Fiyatlar ne kadar'], ['Mağazamı nasıl bağlarım?', 'Mağazamı nasıl bağlarım'], ['Kâr hesabı', 'Kâr hesabı'], ['Stüdyo', 'Stüdyo'], ['Örnek panel', 'Demo'], ['Güvenlik', 'Verilerim güvende mi']];

  // ---------- Gündelik hesaplar
  var DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function special(a) {
    var d = new Date();
    if (a === '@time') return 'Şu an saat ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' (cihazının saatine göre).';
    if (a === '@date') return 'Bugün ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + DAYS[d.getDay()] + '.';
    if (a === '@newyear') { var n = Math.ceil((new Date(d.getFullYear() + 1, 0, 1) - d) / 864e5); return 'Yılbaşına ' + n + ' gün kaldı. Yılbaşı satışlarına hazırlık için Sezon takvimine göz atabilirsin.'; }
    if (a === '@joke') return JOKES[Math.floor(Math.random() * JOKES.length)];
    if (a === '@greet') { var h = d.getHours(); return (h < 11 ? 'Günaydın' : h < 18 ? 'Merhaba' : 'İyi akşamlar') + ', ben Calfa Yardım Asistanı. Ürünler, paketler, mağaza bağlama ve panel kullanımı hakkında sorularını yanıtlayabilirim. Ne öğrenmek istersin?'; }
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
      var near = r.filter(function (x) { return x.it.l; }).slice(0, 3).map(function (x) { return x.it; });
      return { a: FALLBACK[fbi++ % FALLBACK.length], chips: !near.length, rel: near, relLabel: 'Bunu mu demek istedin? ' };
    }
    var top = r[0].it, rel = r.slice(1, 4).filter(function (x) { return x.sc >= r[0].sc * 0.6 && x.it.id !== top.id && x.it.l; });
    return { a: special(top.a), l: top.l, pv: PV[top.id] ? top.id : null, rel: rel.map(function (x) { return x.it; }) };
  }
  var fbi = 0, FALLBACK = [
    'Üzgünüm, bunu tam olarak anlayamadım. Ben bir yapay zekâ değil, Calfa\'nın site içi yardım asistanıyım; ürünler, paketler, mağaza bağlama ve panel kullanımı konularında yardımcı olabilirim. Sorunu birkaç kelimeyle yeniden yazabilir ya da aşağıdan bir konu seçebilirsin.',
    'Kusura bakma, bu soruyu karşılayacak bir bilgim yok. Ben Calfa\'nın site içi yardım asistanıyım ve yalnızca bana öğretilen konularda cevap verebiliyorum. Örneğin "fiyatlar", "Stüdyo", "iade" ya da "mağazamı nasıl bağlarım" diye sorabilirsin.',
    'Bunu anlayamadım, özür dilerim. Yapay zekâ kullanmayan, Calfa\'ya özel bir yardım asistanıyım. Yardıma ihtiyacın varsa buradayım: aşağıdaki konulardan biriyle devam edebiliriz.'
  ];

  // ---------- Önizleme kartları (sabit, örnek veri). Konu kimliğine göre cevabın altında gösterilir.
  var S = 'assets/studio/fil/';
  var tl = function (n) { return (Math.round(n * 100) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'; };
  var TAG = '<span class="pv-tag">Örnek</span>';
  function plans(hi) {
    var P3 = [['baslangic', 'Başlangıç', '299', '1 mağaza · 300 soru'], ['pro', 'Pro', '799', '2 mağaza · 1.500 soru'], ['isletme', 'İşletme', '1.999', '5 mağaza · 5.000 soru']];
    return '<div class="pv-h">Paketler <small>aylık, KDV dahil</small></div><div class="pv-plans">' + P3.map(function (p) {
      return '<a href="kaydol.html#' + p[0] + '" class="pv-plan' + (p[0] === hi ? ' on' : '') + '">' + (p[0] === 'pro' ? '<i>Önerilen</i>' : '') + '<b>' + p[1] + '</b><span class="pv-big">' + p[2] + '<small> TL</small></span><span>' + p[3] + '</span></a>';
    }).join('') + '</div>';
  }
  function bars(rows, unit) {
    var mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }));
    return rows.map(function (r) { return '<div class="pv-bar"><span>' + r[0] + '</span><i style="--w:' + Math.round(r[1] / mx * 100) + '%' + (r[2] ? ';--c:' + r[2] : '') + '"></i><b>' + r[1] + (unit || '') + '</b></div>'; }).join('');
  }
  function seasons() {
    var L = [[1, 1, 'Yılbaşı'], [2, 14, 'Sevgililer Günü'], [3, 8, 'Kadınlar Günü'], [5, 10, 'Anneler Günü'], [6, 21, 'Babalar Günü'], [9, 1, 'Okula dönüş'], [11, 11, '11.11 indirimleri'], [11, 27, 'Kasım indirimleri']];
    var now = new Date(), out = [];
    for (var y = now.getFullYear(); y <= now.getFullYear() + 1 && out.length < 3; y++) L.forEach(function (s) {
      var d = new Date(y, s[0] - 1, s[1]); if (d > now && out.length < 3) out.push([d, s[2]]);
    });
    out.sort(function (a, b) { return a[0] - b[0]; });
    return out.map(function (x) { var g = Math.ceil((x[0] - now) / 864e5); return '<div class="pv-sz"><b>' + x[0].getDate() + '<small>' + MONTHS[x[0].getMonth()].slice(0, 3) + '</small></b><span>' + x[1] + '<small>' + g + ' gün kaldı' + (g <= 28 ? ' · hazırlık zamanı' : '') + '</small></span></div>'; }).join('');
  }
  var PV = {
    nedir: function () { return '<div class="pv-h">En çok kullanılan araçlar</div><div class="pv-grid">' + [['💬', 'Soru-cevap', 'soru-cevap.html'], ['₺', 'Kâr hesabı', 'kar-hesabi.html'], ['🔔', 'Buybox alarmı', 'fiyat-alarmi.html'], ['✍️', 'İlan yazarı', 'ilan-yazari.html'], ['📦', 'Stok tahmini', 'stok-tahmini.html'], ['↩️', 'İade analizi', 'kargo-iade.html']].map(function (x) { return '<a href="' + x[2] + '"><span>' + x[0] + '</span>' + x[1] + '</a>'; }).join('') + '</div>'; },
    fiyat: function () { return plans('pro'); }, baslangic: function () { return plans('baslangic'); }, pro: function () { return plans('pro'); }, isletme: function () { return plans('isletme'); },
    pilot: function () { return '<div class="pv-pilot"><span class="pv-tag y">İlk 15 satıcı</span><span class="pv-big">99<small> TL/ay</small></span><span>6-8 hafta pilot · sonra ilk 3 ay %50 indirim · birebir kurulum</span><a class="pv-cta" href="pilot.html">Pilota başvur</a></div>'; },
    deneme: function () { return '<a class="pv-dash" href="dashboard.html#demo"><div class="pv-dbar"><i></i><i></i><i></i><span>Örnek mağaza paneli</span></div><div class="pv-kpis"><div><small>Ciro, 30 gün</small><b>312.480 TL</b></div><div><small>Net kâr</small><b class="g">48.536 TL</b></div><div><small>Bekleyen soru</small><b>4</b></div></div><span class="pv-cta">Kayıt olmadan gez</span></a>'; },
    studyo: function () { return '<div class="pv-h">Stüdyo ' + TAG + '</div><div class="pv-studio"><figure><img src="' + S + 'referans.jpg" alt="Telefonla çekilmiş ürün fotoğrafı" loading="lazy"><figcaption>Senin fotoğrafın</figcaption></figure><span class="pv-arr">→</span><figure><img data-st src="' + S + 'beyaz-fon.jpg" alt="Stüdyo çıktısı" loading="lazy"><figcaption data-cap>Beyaz fon</figcaption></figure></div><div class="pv-seg">' + [['beyaz-fon', 'Beyaz fon'], ['studyo-isigi', 'Stüdyo ışığı'], ['yasam-alani', 'Yaşam alanı'], ['olcu', 'Ölçü görseli'], ['renk-ceviz', 'Renk varyantı']].map(function (m, i) { return '<button type="button" data-m="' + m[0] + '"' + (i ? '' : ' class="on"') + '>' + m[1] + '</button>'; }).join('') + '</div>'; },
    studyovideo: function () { return '<div class="pv-h">Stüdyo video ' + TAG + '</div><div class="pv-video"><img src="' + S + 'story.jpg" alt="Story formatında ürün videosu karesi" loading="lazy"><span class="pv-play">▶</span><small>9:16 story · 8 sn</small></div>'; },
    kar: function () { return '<div class="pv-h">Hızlı kâr hesabı <small>KDV %20 varsayıldı</small></div><div class="pv-form" data-calc="kar"><label>Satış fiyatı<input inputmode="decimal" data-f="p" value="549"></label><label>Maliyet<input inputmode="decimal" data-f="c" value="210"></label><label>Komisyon %<input inputmode="decimal" data-f="k" value="21"></label><label>Kargo<input inputmode="decimal" data-f="g" value="45"></label></div><div class="pv-out" data-out></div>'; },
    kampanya: function () { return '<div class="pv-h">Kampanyaya girersem? <small>KDV %20 varsayıldı</small></div><div class="pv-form" data-calc="kamp"><label>Şu anki fiyat<input inputmode="decimal" data-f="p" value="549"></label><label>İndirim %<input inputmode="decimal" data-f="d" value="15"></label><label>Maliyet<input inputmode="decimal" data-f="c" value="210"></label><label>Komisyon %<input inputmode="decimal" data-f="k" value="21"></label></div><div class="pv-out" data-out></div>'; },
    soru: function () { return '<div class="pv-h">Soru-cevap ' + TAG + '</div><div class="pv-chat"><div class="q"><small>Müşteri · 3 dk önce</small>1.78 boyum 75 kilo, hangi bedeni almalıyım?</div><div class="a"><small>Calfa taslağı · Kaynak: ilan, beden tablosu</small>Merhaba! Beden tablomuza göre boyunuz ve kilonuz için L beden öneriyoruz. İyi alışverişler dileriz.</div><div class="pv-acts"><button type="button" data-ok>Onayla ve gönder</button><button type="button" class="o">Düzenle</button></div></div>'; },
    buybox: function () { return '<div class="pv-h">Fiyat alarmı ' + TAG + '</div><div class="pv-alert"><span class="pv-tag r">Buybox kaybedildi</span><b>Keten gömlek, bej, M</b><div class="pv-row"><span>Senin fiyatın<b>389,90 TL</b></span><span>Buybox fiyatı<b class="r">374,90 TL</b></span><span>Sıran<b>2.</b></span></div><div class="pv-row"><span>Taban fiyatın<b>360,00 TL</b></span><span>374,80 TL\'de kârın<b class="g">61,20 TL</b></span></div><button type="button" class="pv-cta" data-ok>374,80 TL yap</button></div>'; },
    toplu: function () { return '<div class="pv-h">Toplu düzenleme: fiyatlara %-10 ' + TAG + '</div><table class="pv-tb"><tr><th>Ürün</th><th>Şimdi</th><th>Yeni</th><th>Kâr</th></tr><tr><td>Keten gömlek</td><td>549,00</td><td><b>494,10</b></td><td class="g">+118</td></tr><tr><td>Pamuk tişört</td><td>249,00</td><td><b>224,10</b></td><td class="g">+41</td></tr><tr><td>Kanvas çanta</td><td>199,00</td><td><b>179,10</b></td><td class="r">-6</td></tr></table><div class="pv-note">Zarara düşen ürün gönderilmeden önce işaretlenir.</div>'; },
    stok: function () { return '<div class="pv-h">Stok tahmini ' + TAG + '</div>' + [['Keten gömlek, M', 4, 30, 'r', '120 adet sipariş ver'], ['Pamuk tişört, L', 11, 30, 'y', '14 gün tedarik süresi'], ['Kanvas çanta', 26, 30, 'g', 'Yeterli']].map(function (r) { return '<div class="pv-stk"><span>' + r[0] + '<small>' + r[4] + '</small></span><i class="' + r[3] + '" style="--w:' + Math.round(r[1] / r[2] * 100) + '%"></i><b>' + r[1] + ' gün</b></div>'; }).join(''); },
    iade: function () { return '<div class="pv-h">İade nedenleri, son 30 gün ' + TAG + '</div>' + bars([['Beden uymadı', 18, '#14532d'], ['Renk farklı', 9, '#2f7a4c'], ['Kusurlu ürün', 4, '#7fb08f'], ['Vazgeçtim', 3, '#b8d6c1']]) + '<div class="pv-note">Öneri: ilana cm cinsinden beden tablosu ekle.</div>'; },
    rapor: function () { return PV.satis(); },
    satis: function () { return '<div class="pv-h">Son 30 gün ' + TAG + '</div><div class="pv-kpis"><div><small>Ciro</small><b>312.480 TL</b><em class="g">+12%</em></div><div><small>Net kâr</small><b class="g">48.536 TL</b><em class="g">+8%</em></div><div><small>İade oranı</small><b>%4,1</b><em class="r">+0,6</em></div></div><svg class="pv-spark" viewBox="0 0 300 50" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40 L25 36 L50 38 L75 30 L100 32 L125 24 L150 27 L175 20 L200 22 L225 14 L250 17 L275 9 L300 11" fill="none" stroke="#14532d" stroke-width="2.5"/><path d="M0 40 L25 36 L50 38 L75 30 L100 32 L125 24 L150 27 L175 20 L200 22 L225 14 L250 17 L275 9 L300 11 V50 H0Z" fill="#14532d" opacity=".08"/></svg>'; },
    efatura: function () { return '<div class="pv-file"><span>CSV</span><div><b>calfa-satislar-30gun.csv</b><small>Sipariş no · tarih · ürün · tutar · komisyon · KDV · net</small></div></div><div class="pv-note">Excel ve muhasebe programlarında açılır.</div>'; },
    ilan: function () { return '<div class="pv-h">İlan yazarı ' + TAG + '</div><div class="pv-ba"><div><small>Önce</small>GÖMLEK KETEN YAZLIK ÇOK ŞIK EN UCUZ</div><div class="on"><small>Sonra</small>Erkek Keten Gömlek, Uzun Kollu, Regular Fit, Bej</div></div><div class="pv-chips2"><span>keten gömlek erkek</span><span>yazlık gömlek</span><span>bej gömlek</span></div>'; },
    kelime: function () { return PV.ilan(); },
    ihracat: function () { return '<div class="pv-h">E-ihracat çevirisi ' + TAG + '</div>' + [['TR', 'Erkek Keten Gömlek, Uzun Kollu, Bej'], ['EN', 'Men\'s Linen Shirt, Long Sleeve, Beige'], ['DE', 'Herren Leinenhemd, Langarm, Beige'], ['AR', 'قميص كتان رجالي بأكمام طويلة، بيج']].map(function (r) { return '<div class="pv-lang"><b>' + r[0] + '</b><span' + (r[0] === 'AR' ? ' dir="rtl"' : '') + '>' + r[1] + '</span></div>'; }).join(''); },
    takvim: function () { return '<div class="pv-h">Yaklaşan satış dönemleri</div>' + seasons(); },
    yilbasi: function () { return PV.takvim(); },
    kural: function () { return '<div class="pv-h">Otomatik kurallar ' + TAG + '</div>' + [['Stok 5\'in altına düşerse', 1], ['Buybox kaybedilirse', 1], ['Ürün zararına satılıyorsa', 1], ['Soru 12 saattir bekliyorsa', 0]].map(function (r) { return '<label class="pv-tg"><span>' + r[0] + '</span><input type="checkbox"' + (r[1] ? ' checked' : '') + '><i></i></label>'; }).join('') + '<div class="pv-note">Kurallar uyarır, fiyata ya da stoğa kendiliğinden dokunmaz.</div>'; },
    saglik: function () { return '<div class="pv-health"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" fill="none" stroke="#e4ece6" stroke-width="4"/><circle cx="18" cy="18" r="15.5" fill="none" stroke="#14532d" stroke-width="4" stroke-dasharray="80 100" stroke-linecap="round" transform="rotate(-90 18 18)"/><text x="18" y="22" text-anchor="middle" font-size="10" font-weight="700" fill="#13201a">82</text></svg><div>' + bars([['Soru', 95], ['İade', 78], ['Stok', 70], ['Buybox', 84]]) + '</div></div><div class="pv-note">Örnek mağaza sağlığı puanı. En zayıf alan: stok.</div>'; },
    mobil: function () { return '<div class="pv-phone"><div class="scr"><div class="pv-dbar"><span>Calfa</span></div><div class="pv-mini"><small>Bugün</small><b>14 sipariş</b></div><div class="pv-mini"><small>Bekleyen soru</small><b>3</b></div><div class="pv-mini r"><small>Uyarı</small><b>Buybox kaybı</b></div></div></div><div class="pv-note">Panel → tarayıcı menüsü → "Ana ekrana ekle".</div>'; },
    guvenlik: function () { return '<div class="pv-flow">' + [['🔑', 'Sen', 'API anahtarı'], ['✍️', 'Calfa', 'Taslak'], ['✅', 'Sen', 'Onay'], ['🛒', 'Pazaryeri', 'Yayın']].map(function (x, i) { return (i ? '<span class="pv-arr">→</span>' : '') + '<div><span>' + x[0] + '</span><b>' + x[1] + '</b><small>' + x[2] + '</small></div>'; }).join('') + '</div><div class="pv-note">Şifren istenmez, anahtarın şifreli saklanır.</div>'; },
    onay: function () { return PV.guvenlik(); },
    api: function () { return '<ol class="pv-steps"><li><b>Trendyol satıcı paneli</b><span>Hesap ayarları → Entegrasyon Bilgileri</span></li><li><b>Üç bilgiyi kopyala</b><span>Satıcı ID, API Key, API Secret</span></li><li><b>Calfa paneli</b><span>Mağaza ve bağlantı ekranına yapıştır</span></li></ol>'; },
    guncelle: function () { return '<div class="pv-sync"><button type="button" class="pv-cta" data-sync>↻ Trendyol\'dan güncelle</button><div data-out class="pv-note">Ürünler, siparişler, iadeler ve buybox birlikte güncellenir.</div></div>'; },
    yorum: function () { return PV.iade(); },
    rakip: function () { return PV.buybox(); },
    whatsapp: function () { return '<div class="pv-wa"><div><small>Calfa · şimdi</small>⚠️ Keten gömlek (M) buybox\'ı kaybetti. Buybox fiyatı 374,90 TL.</div><span class="pv-tag y">Yakında</span></div>'; },
    reklam: function () { return '<div class="pv-soon">📣<b>Reklam yöneticisi</b><span>Trendyol reklam verisi API\'de açıldığında gelecek.</span></div>'; },
    pazar: function () { return '<div class="pv-soon">🔎<b>Pazar araştırması</b><span>Yakında. Nasıl çalışacağını örnek panelde görebilirsin.</span><a class="pv-cta" href="dashboard.html#demo">Örnek paneli aç</a></div>'; },
    ekip: function () { return '<div class="pv-soon">👥<b>Ekip ve yetkiler</b><span>Yakında: çalışan ekle, kimin neyi onaylayacağını belirle.</span></div>'; },
    maliyetgir: function () { return '<table class="pv-tb"><tr><th>Ürün</th><th>Maliyet</th><th>Kargo</th><th>Kâr</th></tr><tr><td>Keten gömlek</td><td><input value="210" aria-label="Maliyet"></td><td>45</td><td class="g">174,61</td></tr><tr><td>Pamuk tişört</td><td><input placeholder="Gir" aria-label="Maliyet"></td><td>35</td><td>?</td></tr></table><div class="pv-note">Maliyetini girdiğin her ürünün kârı hemen hesaplanır.</div>'; },
    fiyatdegis: function () { return PV.toplu(); },
    sor: function () { return '<div class="pv-chat"><div class="q me">En çok zarar eden ürünüm hangisi?</div><div class="a"><small>Calfa\'ya sor · senin verinden</small>Kanvas çanta: 199 TL\'ye satılıyor, birim kârı -6,20 TL. Başabaş fiyatı 207,40 TL.</div></div>'; },
    panel: function () { return PV.deneme(); },
    kayit: function () { return '<ol class="pv-steps"><li><b>Hesabını aç</b><span>Ad, e-posta, telefon, mağaza adı</span></li><li><b>Mağazanı bağla</b><span>Trendyol API bilgilerini yapıştır</span></li><li><b>Panel hazır</b><span>Ürünler, sorular ve kâr birkaç dakikada gelir</span></li></ol><a class="pv-cta" href="dashboard.html#demo">Önce demoya bak</a>'; },
    kurulum: function () { return PV.kayit(); }
  };
  PV.studyo_video = PV.studyovideo;
  // Etkileşimli kartlar
  function bindPv(box) {
    var seg = box.querySelector('.pv-seg');
    if (seg) seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-m]'); if (!b) return;
      seg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      box.querySelector('[data-st]').src = S + b.dataset.m + '.jpg'; box.querySelector('[data-cap]').textContent = b.textContent;
    });
    var f = box.querySelector('[data-calc]');
    if (f) {
      var out = box.querySelector('[data-out]'), kind = f.dataset.calc;
      var v = function (k) { var x = f.querySelector('[data-f="' + k + '"]'); return x ? numOf(x.value || '0') || 0 : 0; };
      var pf = function (price, cost, k, cargo) { var kom = price * k / 100, vat = price * 20 / 120 - (cost * 20 / 120 + (kom + cargo) * 20 / 120); return price - cost - kom - cargo - vat; };
      var upd = function () {
        if (kind === 'kar') {
          var p = v('p'), n = pf(p, v('c'), v('k'), v('g'));
          out.innerHTML = '<span>Net kâr<b class="' + (n < 0 ? 'r' : 'g') + '">' + tl(n) + '</b></span><span>Marj<b>' + (p ? (n / p * 100).toFixed(1).replace('.', ',') : '0') + '%</b></span>';
        } else {
          var p0 = v('p'), p1 = p0 * (1 - v('d') / 100), a = pf(p0, v('c'), v('k'), 45), b = pf(p1, v('c'), v('k'), 45);
          out.innerHTML = '<span>Şimdi<b>' + tl(a) + '</b></span><span>' + tl(p1) + '\'de<b class="' + (b < 0 ? 'r' : 'g') + '">' + tl(b) + '</b></span><span>' + (b < 0 ? '<b class="r">Zarar ettirir</b>' : b < a * 0.5 ? '<b class="y">Kârın yarıdan fazla düşer</b>' : '<b class="g">Katılabilirsin</b>') + '</span>';
        }
      };
      f.addEventListener('input', upd); upd();
    }
    box.querySelectorAll('[data-ok]').forEach(function (b) { b.addEventListener('click', function () { b.textContent = '✓ Örnekte onaylandı'; b.disabled = true; }); });
    var sy = box.querySelector('[data-sync]');
    if (sy) sy.addEventListener('click', function () { sy.disabled = true; sy.textContent = '↻ Güncelleniyor…'; setTimeout(function () { sy.textContent = '✓ Güncellendi (örnek)'; box.querySelector('[data-out]').textContent = '248 ürün, 612 sipariş satırı, 31 iade, 186 buybox kontrolü.'; }, 1100); });
  }

  // ---------- Arayüz
  var LOGO = '<svg viewBox="0 0 100 108" aria-hidden="true"><path d="M18 0h64a18 18 0 0 1 18 18v52a18 18 0 0 1-18 18H34L12 104l4-16A18 18 0 0 1 0 70V18A18 18 0 0 1 18 0z" fill="#14532d"/><path d="M66 30A22 22 0 1 0 66 62" stroke="#fff" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="76" cy="20" r="7" fill="#f6b81a"/></svg>';
  var CSS = '#hb-btn{position:fixed;right:20px;bottom:20px;z-index:2147483000;width:62px;height:62px;border:0;padding:0;background:none;cursor:pointer;filter:drop-shadow(0 8px 18px rgba(20,83,45,.35));transition:transform .2s ease}' +
    '#hb-btn:hover{transform:translateY(-2px) scale(1.04)}#hb-btn:focus-visible{outline:3px solid #f6b81a;outline-offset:4px;border-radius:16px}#hb-btn svg{width:100%;height:100%;display:block}' +
    '#hb-btn .hb-dot{position:absolute;top:-4px;left:-6px;background:#f6b81a;color:#13201a;font:700 11px/1 Figtree,system-ui,sans-serif;padding:5px 7px;border-radius:999px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,.15);transform:translateX(-100%);pointer-events:none}' +
    '#hb-btn.open .hb-dot{display:none}' +
    '#hb{position:fixed;right:20px;bottom:94px;z-index:2147483000;width:min(400px,calc(100vw - 24px));height:min(620px,calc(100vh - 120px));display:flex;flex-direction:column;background:#fbfaf6;color:#13201a;border:1px solid rgba(20,83,45,.14);border-radius:18px;box-shadow:0 24px 60px rgba(10,30,18,.28);overflow:hidden;font:400 14.5px/1.5 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;opacity:0;transform:translateY(12px) scale(.98);transform-origin:bottom right;pointer-events:none;visibility:hidden;transition:opacity .18s ease,transform .18s ease,visibility 0s linear .18s}' +
    '#hb.on{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition:opacity .18s ease,transform .18s ease}' +
    '#hb header{position:absolute;top:10px;left:10px;right:10px;z-index:2;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 12px;background:rgba(20,83,45,.96);color:#fff;backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);border-radius:16px;box-shadow:0 1px 2px rgba(19,32,26,.08),0 14px 30px -16px rgba(20,83,45,.6)}' +
    '#hb header>svg{width:28px;height:30px;flex:none}#hb header>svg path:first-child{fill:#fff}#hb header>svg path:nth-child(2){stroke:#14532d}#hb header .hb-ti{min-width:0;flex:1}#hb header b{display:block;font-size:14.5px;letter-spacing:-.01em}#hb header small{display:block;color:rgba(255,255,255,.78);font-size:11px;line-height:1.35}' +
    '#hb-log{flex:1;overflow-y:auto;padding:94px 16px 12px;display:flex;flex-direction:column;gap:12px;overscroll-behavior:contain}' +
    '.hb-m{white-space:pre-line;word-wrap:break-word}.hb-bot{align-self:stretch;padding:2px 2px 0;color:#13201a}.hb-me{align-self:flex-end;max-width:82%;padding:9px 14px;border-radius:18px;background:#14532d;color:#fff;animation:hbme .28s cubic-bezier(.2,.8,.2,1)}@keyframes hbme{from{opacity:0;transform:translateY(8px) scale(.96)}}' +
    '.hb-w{display:inline;animation:hbw .42s ease both}@keyframes hbw{from{opacity:0;filter:blur(3px)}}.hb-line{display:block;animation:hbl .45s cubic-bezier(.2,.8,.2,1) both}@keyframes hbl{from{opacity:0;transform:translateY(-6px)}}' +
    '.hb-ls a.hb-in{animation:hbpop .38s cubic-bezier(.2,1.4,.4,1) both}@keyframes hbpop{from{opacity:0;transform:translateY(6px) scale(.9)}}.hb-rel.hb-in{animation:hbfade .4s ease both}@keyframes hbfade{from{opacity:0}}' +
    '.hb-pv.hb-in{animation:hbcard .5s cubic-bezier(.2,.8,.2,1) both}@keyframes hbcard{from{opacity:0;transform:translateY(14px) scale(.98);filter:blur(4px)}}.hb-pv.hb-in>*{animation:hbrise .45s cubic-bezier(.2,.8,.2,1) both}.hb-pv.hb-in>*:nth-child(2){animation-delay:.08s}.hb-pv.hb-in>*:nth-child(3){animation-delay:.16s}.hb-pv.hb-in>*:nth-child(4){animation-delay:.24s}.hb-pv.hb-in>*:nth-child(5){animation-delay:.32s}.hb-pv.hb-in>*:nth-child(n+6){animation-delay:.4s}@keyframes hbrise{from{opacity:0;transform:translateY(8px)}}' +
    '.hb-pv.hb-in .pv-bar i::after,.hb-pv.hb-in .pv-stk i::after{animation:hbgrow .9s cubic-bezier(.2,.8,.2,1) .25s both}@keyframes hbgrow{from{width:0}}.hb-pv.hb-in .pv-plan{animation:hbpop .45s cubic-bezier(.2,1.4,.4,1) both}.hb-pv.hb-in .pv-plan:nth-child(2){animation-delay:.08s}.hb-pv.hb-in .pv-plan:nth-child(3){animation-delay:.16s}' +
    '.hb-pv.hb-in .pv-grid a,.hb-pv.hb-in .pv-seg button,.hb-pv.hb-in .pv-chips2 span{animation:hbpop .4s cubic-bezier(.2,1.4,.4,1) both}.hb-pv.hb-in .pv-grid a:nth-child(2n),.hb-pv.hb-in .pv-seg button:nth-child(2n){animation-delay:.07s}.hb-pv.hb-in .pv-grid a:nth-child(3n),.hb-pv.hb-in .pv-seg button:nth-child(3n){animation-delay:.14s}' +
    '.hb-pv.hb-in .pv-spark path:first-child{stroke-dasharray:400;animation:hbdraw 1.2s ease .2s both}@keyframes hbdraw{from{stroke-dashoffset:400}}.hb-pv.hb-in .pv-health circle+circle{animation:hbring 1s cubic-bezier(.2,.8,.2,1) .2s both}@keyframes hbring{from{stroke-dasharray:0 100}}' +
    '.hb-chips.hb-in button{animation:hbpop .38s cubic-bezier(.2,1.4,.4,1) both}' +
    '.hb-ls{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.hb-ls a{display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:999px;background:#eaf3ec;color:#14532d;font-weight:600;font-size:13px;text-decoration:none}.hb-ls a:hover{background:#d5eadb}.hb-ls a::after{content:"→";font-weight:700}' +
    '.hb-rel{margin-top:8px;font-size:12.5px;color:#55635b}.hb-rel button{background:none;border:0;padding:0 6px 0 0;color:#14532d;font:inherit;font-weight:600;text-decoration:underline;cursor:pointer}' +
    '.hb-chips{display:flex;flex-wrap:wrap;gap:6px}.hb-chips button{border:1px solid rgba(20,83,45,.25);background:#fff;color:#14532d;border-radius:999px;padding:6px 11px;font:600 13px/1.2 inherit;font-family:inherit;cursor:pointer}.hb-chips button:hover{background:#eaf3ec}' +
    '#hb form{display:flex;align-items:center;gap:6px;margin:0 10px 10px;padding:6px 6px 6px 14px;border:1px solid rgba(20,83,45,.16);border-radius:16px;background:#fff;box-shadow:0 1px 2px rgba(19,32,26,.06),0 12px 28px -18px rgba(19,32,26,.45);transition:border-color .15s,box-shadow .15s}#hb form:focus-within{border-color:#14532d;box-shadow:0 0 0 3px rgba(20,83,45,.12)}' +
    '#hb form input{flex:1;min-width:0;border:0;outline:0;padding:8px 0;font:inherit;color:inherit;background:none}' +
    '#hb form button{flex:none;position:relative;display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:50%;background:#14532d;color:#fff;cursor:pointer;transition:transform .15s,background .15s,box-shadow .15s}#hb form button:hover{background:#0f4024;transform:translateY(-1px)}#hb form button svg{width:18px;height:18px}' +
    '#hb form .hb-go[data-m=mic]{background:#f1f4f2;color:#14532d}#hb form .hb-go[data-m=mic]:hover{background:#e4ebe6}#hb form .hb-go[data-m=stop]{background:#d92d20;box-shadow:0 0 0 calc(3px + var(--lv,0) * 9px) rgba(217,45,32,.18)}#hb form .hb-go[data-m=wait]{background:#cfd9d2;cursor:progress}#hb form .hb-go[data-m=wait] svg{animation:hbspin .9s linear infinite}@keyframes hbspin{to{transform:rotate(360deg)}}#hb form.listening input::placeholder{color:#d92d20}' +
    '#hb form .hb-vc{background:#13201a}#hb form .hb-vc:hover{background:#000}#hb form .hb-vc i{display:block;width:2.5px;margin:0 1.25px;border-radius:2px;background:#fff;height:6px}#hb form .hb-vc span{display:flex;align-items:center;height:18px}#hb form .hb-vc i:nth-child(2){height:12px}#hb form .hb-vc i:nth-child(3){height:16px}#hb form .hb-vc i:nth-child(4){height:9px}#hb form .hb-vc:hover i{animation:hbbar .9s ease-in-out infinite}#hb form .hb-vc:hover i:nth-child(2){animation-delay:.12s}#hb form .hb-vc:hover i:nth-child(3){animation-delay:.24s}#hb form .hb-vc:hover i:nth-child(4){animation-delay:.36s}@keyframes hbbar{50%{transform:scaleY(.45)}}' +
    '#hb.voice form,#hb.voice #hb-log{visibility:hidden}.hb-vo{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:96px 24px 24px;background:radial-gradient(120% 70% at 50% 42%,#f3f7f1 0,#fbfaf6 60%);animation:hbfade .3s ease both;text-align:center}' +
    '.hb-orb{position:relative;width:132px;height:132px;cursor:pointer;margin-bottom:6px}.hb-orb i{position:absolute;inset:0;border-radius:50%}.hb-orb i:nth-child(1){background:radial-gradient(circle at 35% 30%,#3a9a62,#14532d 62%,#0c3a20);box-shadow:0 18px 40px -12px rgba(20,83,45,.55);transform:scale(calc(1 + var(--lv,0) * .22));transition:transform .08s linear}.hb-orb i:nth-child(2){inset:-10px;border:2px solid rgba(20,83,45,.18);transform:scale(calc(1 + var(--lv,0) * .35))}.hb-orb i:nth-child(3){inset:-22px;border:2px solid rgba(246,184,26,0);transition:border-color .3s}' +
    '.hb-vo[data-s=listening] .hb-orb i:nth-child(2){animation:hbbreath 2.4s ease-in-out infinite}@keyframes hbbreath{50%{inset:-16px;border-color:rgba(20,83,45,.3)}}.hb-vo[data-s=thinking] .hb-orb i:nth-child(3),.hb-vo[data-s=loading] .hb-orb i:nth-child(3){border-color:rgba(246,184,26,.95) transparent transparent transparent;animation:hbspin 1s linear infinite}.hb-vo[data-s=speaking] .hb-orb i:nth-child(1){background:radial-gradient(circle at 35% 30%,#ffd76a,#f6b81a 45%,#14532d 100%)}' +
    '.hb-vs{font-weight:700;font-size:15px;color:#14532d}.hb-vt{max-width:320px;min-height:42px;max-height:120px;overflow:auto;font-size:13.5px;line-height:1.45;color:#55635b;white-space:pre-line}.hb-vp{width:200px;height:6px;border-radius:99px;background:#e4ebe6;overflow:hidden}.hb-vp i{display:block;height:100%;width:0;background:#14532d;transition:width .3s}' +
    '.hb-vx{border:0;border-radius:999px;padding:10px 18px;background:#13201a;color:#fff;font:600 13.5px/1 inherit;font-family:inherit;cursor:pointer}.hb-vx:hover{background:#000}' +
    '.hb-sheet{position:absolute;left:10px;right:10px;bottom:10px;z-index:3;background:#fff;border:1px solid rgba(20,83,45,.16);border-radius:16px;padding:14px;box-shadow:0 18px 40px -14px rgba(19,32,26,.45);animation:hbcard .35s cubic-bezier(.2,.8,.2,1) both;font-size:13.5px}.hb-sheet p{margin:6px 0 12px;color:#3d4a43;line-height:1.45}.hb-sheet div{display:flex;gap:8px}.hb-sheet button{border:0;border-radius:999px;padding:9px 14px;font:600 13px/1 inherit;font-family:inherit;cursor:pointer}.hb-sy{background:#14532d;color:#fff}.hb-sn{background:#f1f4f2;color:#14532d}' +

    '.hb-typing{display:inline-flex;gap:4px;padding:6px 2px}.hb-typing i{width:6px;height:6px;border-radius:50%;background:#14532d;opacity:.35;animation:hbt 1s infinite}.hb-typing i:nth-child(2){animation-delay:.15s}.hb-typing i:nth-child(3){animation-delay:.3s}@keyframes hbt{50%{opacity:1}}' +
    '.hb-pv{align-self:stretch;margin:-2px 0 2px;background:#fff;border:1px solid rgba(20,83,45,.12);border-radius:14px;padding:12px;font-size:13px;line-height:1.4;animation:hbin .25s ease}@keyframes hbin{from{opacity:0;transform:translateY(6px)}}' +
    '.hb-pv .g{color:#15803d}.hb-pv .r{color:#b42318}.hb-pv .y{color:#a16207}.pv-h{font-weight:700;font-size:13px;margin-bottom:8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.pv-h small{font-weight:500;color:#6b7770}' +
    '.pv-tag{display:inline-block;font:700 10.5px/1 Figtree,system-ui,sans-serif;padding:4px 7px;border-radius:999px;background:#eef2ef;color:#55635b;letter-spacing:.02em}.pv-tag.y{background:#fdf0c8;color:#7a5600}.pv-tag.r{background:#fde4e1;color:#b42318}' +
    '.pv-note{margin-top:8px;font-size:12px;color:#55635b}.pv-big{font-size:22px;font-weight:800;letter-spacing:-.02em}.pv-big small{font-size:12px;font-weight:600}' +
    '.pv-cta{display:inline-flex;align-items:center;justify-content:center;margin-top:10px;padding:8px 12px;border-radius:10px;border:0;background:#14532d;color:#fff!important;font:600 13px/1 inherit;font-family:inherit;text-decoration:none;cursor:pointer}.pv-cta:disabled{background:#2f7a4c;cursor:default}' +
    '.pv-plans{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pv-plan{position:relative;display:flex;flex-direction:column;gap:3px;padding:10px 8px;border:1px solid rgba(20,83,45,.15);border-radius:12px;color:#13201a;text-decoration:none;font-size:11.5px;color:#55635b}.pv-plan b{color:#13201a;font-size:13px}.pv-plan .pv-big{color:#13201a;font-size:19px}.pv-plan.on{border-color:#14532d;background:#f2f8f3;box-shadow:inset 0 0 0 1px #14532d}.pv-plan i{position:absolute;top:-8px;right:6px;font:700 9.5px/1 Figtree,sans-serif;font-style:normal;background:#f6b81a;color:#13201a;padding:3px 6px;border-radius:999px}' +
    '.pv-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pv-grid a{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;border-radius:12px;background:#f5f8f5;color:#13201a;text-decoration:none;font-weight:600;font-size:12px;text-align:center}.pv-grid a:hover{background:#eaf3ec}.pv-grid span{font-size:20px}' +
    '.pv-studio{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px}.pv-studio figure{margin:0}.pv-studio img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block;background:#eef2ef}.pv-studio figcaption{font-size:11.5px;color:#55635b;margin-top:4px;text-align:center}.pv-arr{color:#14532d;font-weight:800}' +
    '.pv-seg{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.pv-seg button{border:1px solid rgba(20,83,45,.2);background:#fff;color:#14532d;border-radius:999px;padding:5px 9px;font:600 11.5px/1 inherit;font-family:inherit;cursor:pointer}.pv-seg button.on{background:#14532d;color:#fff;border-color:#14532d}' +
    '.pv-video{position:relative;width:120px;margin:0 auto}.pv-video img{width:120px;aspect-ratio:9/16;object-fit:cover;border-radius:12px;display:block}.pv-play{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:28px;text-shadow:0 2px 10px rgba(0,0,0,.4)}.pv-video small{display:block;text-align:center;color:#55635b;margin-top:4px}' +
    '.pv-form{display:grid;grid-template-columns:1fr 1fr;gap:6px}.pv-form label{display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:#55635b}.pv-form input,.pv-tb input{width:100%;box-sizing:border-box;border:1px solid rgba(20,83,45,.2);border-radius:8px;padding:6px 8px;font:600 13px/1.2 inherit;font-family:inherit;color:#13201a;background:#fbfaf6}' +
    '.pv-out{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}.pv-out span,.pv-row span{flex:1;min-width:84px;display:flex;flex-direction:column;gap:2px;padding:8px;border-radius:10px;background:#f5f8f5;font-size:11.5px;color:#55635b}.pv-out b,.pv-row b{font-size:14px;color:#13201a}' +
    '.pv-chat{display:flex;flex-direction:column;gap:6px}.pv-chat .q,.pv-chat .a{padding:8px 10px;border-radius:12px;background:#f5f8f5}.pv-chat .a{background:#eaf3ec;border-left:3px solid #14532d}.pv-chat .me{align-self:flex-end;background:#14532d;color:#fff}.pv-chat small{display:block;font-size:11px;color:#55635b;margin-bottom:2px}.pv-acts{display:flex;gap:6px}.pv-acts button{flex:1;border:0;border-radius:10px;padding:8px;background:#14532d;color:#fff;font:600 12.5px/1 inherit;font-family:inherit;cursor:pointer}.pv-acts .o{background:#fff;color:#14532d;border:1px solid rgba(20,83,45,.25)}' +
    '.pv-alert b{display:block;margin:6px 0}.pv-row{display:flex;gap:6px;margin-top:6px}' +
    '.pv-tb{width:100%;border-collapse:collapse;font-size:12px}.pv-tb th{text-align:left;font-weight:600;color:#55635b;padding:4px;border-bottom:1px solid #e4ece6}.pv-tb td{padding:6px 4px;border-bottom:1px solid #f0f3f1}.pv-tb input{width:64px;padding:4px 6px}' +
    '.pv-stk{display:grid;grid-template-columns:1fr 70px 44px;align-items:center;gap:8px;margin-bottom:8px}.pv-stk span{font-weight:600;font-size:12.5px}.pv-stk small{display:block;font-weight:500;color:#55635b;font-size:11px}.pv-stk i{height:7px;border-radius:9px;background:#eef2ef;position:relative;overflow:hidden}.pv-stk i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--w);background:#15803d;border-radius:9px}.pv-stk i.r::after{background:#d92d20}.pv-stk i.y::after{background:#e0a800}.pv-stk b{text-align:right;font-size:12px}' +
    '.pv-bar{display:grid;grid-template-columns:92px 1fr 30px;align-items:center;gap:8px;margin-bottom:6px;font-size:12px}.pv-bar i{height:8px;border-radius:9px;background:#eef2ef;position:relative}.pv-bar i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--w);background:var(--c,#14532d);border-radius:9px}.pv-bar b{text-align:right}' +
    '.pv-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pv-kpis div{padding:8px;border-radius:10px;background:#f5f8f5;display:flex;flex-direction:column;gap:2px}.pv-kpis small{font-size:10.5px;color:#55635b}.pv-kpis b{font-size:13px}.pv-kpis em{font-style:normal;font-size:11px;font-weight:700}.pv-spark{width:100%;height:44px;margin-top:8px;display:block}' +
    '.pv-dash{display:block;color:#13201a;text-decoration:none}.pv-dbar{display:flex;align-items:center;gap:4px;margin-bottom:8px;font-size:11.5px;font-weight:600;color:#55635b}.pv-dbar i{width:7px;height:7px;border-radius:50%;background:#d5dcd7}.pv-dbar span{margin-left:6px}' +
    '.pv-pilot{display:flex;flex-direction:column;gap:4px;align-items:flex-start;color:#55635b}.pv-pilot .pv-big{color:#13201a}' +
    '.pv-file{display:flex;gap:10px;align-items:center}.pv-file>span{width:40px;height:48px;border-radius:8px;background:#14532d;color:#fff;font:800 11px/48px Figtree,sans-serif;text-align:center;flex:none}.pv-file small{display:block;color:#55635b;font-size:11.5px}' +
    '.pv-ba{display:grid;gap:6px}.pv-ba div{padding:8px 10px;border-radius:10px;background:#f5f8f5;color:#7a857f;text-decoration:line-through}.pv-ba .on{background:#eaf3ec;color:#13201a;text-decoration:none;font-weight:600}.pv-ba small{display:block;font-size:10.5px;color:#55635b;text-decoration:none;font-weight:600}.pv-chips2{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.pv-chips2 span{font-size:11px;padding:4px 8px;border-radius:999px;background:#fdf0c8;color:#6b4c00}' +
    '.pv-lang{display:grid;grid-template-columns:30px 1fr;gap:8px;padding:6px 0;border-bottom:1px solid #f0f3f1;font-size:12.5px}.pv-lang b{font-size:11px;color:#14532d;background:#eaf3ec;border-radius:6px;text-align:center;padding:2px 0;align-self:start}' +
    '.pv-sz{display:flex;gap:10px;align-items:center;margin-bottom:8px}.pv-sz>b{width:42px;flex:none;text-align:center;background:#14532d;color:#fff;border-radius:10px;padding:5px 0;font-size:16px;line-height:1}.pv-sz>b small{display:block;font-size:10px;font-weight:600;opacity:.85;margin-top:2px}.pv-sz span{font-weight:600}.pv-sz span small{display:block;font-weight:500;color:#55635b;font-size:11.5px}' +
    '.pv-tg{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #f0f3f1;font-size:12.5px;cursor:pointer}.pv-tg input{position:absolute;opacity:0;pointer-events:none}.pv-tg i{width:34px;height:20px;border-radius:20px;background:#d5dcd7;position:relative;flex:none;transition:background .15s}.pv-tg i::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s;box-shadow:0 1px 2px rgba(0,0,0,.2)}.pv-tg input:checked+i{background:#14532d}.pv-tg input:checked+i::after{transform:translateX(14px)}.pv-tg input:focus-visible+i{outline:2px solid #f6b81a;outline-offset:2px}' +
    '.pv-health{display:grid;grid-template-columns:76px 1fr;gap:10px;align-items:center}.pv-health svg{width:76px;height:76px}.pv-health .pv-bar{grid-template-columns:48px 1fr 26px;margin-bottom:4px}' +
    '.pv-phone{width:128px;margin:0 auto;border:6px solid #13201a;border-radius:22px;padding:8px 6px;background:#fbfaf6}.pv-phone .scr{display:flex;flex-direction:column;gap:5px}.pv-mini{padding:6px;border-radius:8px;background:#fff;border:1px solid #e4ece6;font-size:11px}.pv-mini small{display:block;color:#55635b;font-size:9.5px}.pv-mini.r b{color:#b42318}' +
    '.pv-flow{display:flex;align-items:center;justify-content:space-between;gap:2px}.pv-flow div{display:flex;flex-direction:column;align-items:center;text-align:center;font-size:11px;min-width:0}.pv-flow div span{font-size:18px}.pv-flow small{color:#55635b;font-size:10.5px}' +
    '.pv-steps{margin:0;padding:0;list-style:none;counter-reset:s}.pv-steps li{counter-increment:s;display:grid;grid-template-columns:24px 1fr;gap:2px 8px;margin-bottom:8px}.pv-steps li::before{content:counter(s);grid-row:span 2;width:22px;height:22px;border-radius:50%;background:#14532d;color:#fff;font:700 12px/22px Figtree,sans-serif;text-align:center}.pv-steps span{color:#55635b;font-size:12px}' +
    '.pv-wa{display:flex;flex-direction:column;gap:6px;align-items:flex-start}.pv-wa div{background:#dcf8c6;border-radius:10px 10px 10px 2px;padding:8px 10px;font-size:12.5px}.pv-wa small{display:block;font-size:10.5px;color:#55635b}' +
    '.pv-soon{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;font-size:24px}.pv-soon b{font-size:14px}.pv-soon span{font-size:12px;color:#55635b}' +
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
      '<header>' + LOGO + '<div class="hb-ti"><b>Calfa Yardım Asistanı</b><small>Otomatik yardım asistanı. Şifre ya da API anahtarı yazma.</small></div></header>' +
      '<div id="hb-log" aria-live="polite"></div>' +
      '<form autocomplete="off"><input id="hb-in" maxlength="300" placeholder="Calfa hakkında bir şey sor" aria-label="Sorunu yaz">' +
      '<button class="hb-vc" type="button" aria-label="Sesli sohbet" title="Sesli sohbet"><span aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>' +
      '<button class="hb-go" type="button"></button></form>');
    D.body.appendChild(box); D.body.appendChild(btn);
    var log = box.querySelector('#hb-log'), inp = box.querySelector('#hb-in'), store = W.sessionStorage, hist = [];
    try { hist = JSON.parse(store.getItem('calfa-help') || '[]'); } catch (_) { hist = []; }
    var save = function () { try { store.setItem('calfa-help', JSON.stringify(hist.slice(-40))); } catch (_) { } };
    var bottom = function () { log.scrollTop = log.scrollHeight; };

    var RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function links(m) {
      var ls = el('div', { class: 'hb-ls' });
      (m.l || []).forEach(function (x) { if (!/^[a-z0-9\-]+\.html(#[a-z0-9\-]*)?$/i.test(x[1])) return; var a = el('a', { href: x[1] }); a.textContent = x[0]; ls.appendChild(a); });
      return ls.childNodes.length ? ls : null;
    }
    function relEl(m) {
      if (!m.rel || !m.rel.length) return null;
      var r = el('div', { class: 'hb-rel' }); r.appendChild(D.createTextNode(m.relLabel || 'İlgili: '));
      m.rel.forEach(function (x) { var b = el('button', { type: 'button' }); b.textContent = x[0]; b.onclick = function () { ask(x[1]); }; r.appendChild(b); });
      return r;
    }
    // Eklentiler (bağlantılar, önizleme, seçenekler) sırayla ve her biri kendi animasyonuyla gelir.
    function extras(m, d, anim) {
      var steps = [], t = 0;
      var ls = links(m); if (ls) steps.push(function () { if (anim) [].forEach.call(ls.children, function (a, i) { a.classList.add('hb-in'); a.style.animationDelay = i * 70 + 'ms'; }); d.appendChild(ls); });
      var r = relEl(m); if (r) steps.push(function () { if (anim) r.classList.add('hb-in'); d.appendChild(r); });
      if (m.pv && PV[m.pv]) steps.push(function () { var pv = el('div', { class: 'hb-pv' + (anim ? ' hb-in' : '') }, PV[m.pv]()); log.appendChild(pv); bindPv(pv); });
      if (m.chips) steps.push(function () { var c = chips(); if (anim) { c.classList.add('hb-in'); [].forEach.call(c.children, function (b, i) { b.style.animationDelay = i * 55 + 'ms'; }); } log.appendChild(c); });
      steps.forEach(function (f) { if (anim) { setTimeout(function () { f(); follow(); }, t); t += 160; } else f(); });
    }
    var following = true;
    log.addEventListener('scroll', function () { following = log.scrollHeight - log.scrollTop - log.clientHeight < 60; });
    function follow() { if (following) log.scrollTop = log.scrollHeight; }
    function render(m, anim) {
      var d = el('div', { class: 'hb-m ' + (m.me ? 'hb-me' : 'hb-bot') });
      if (m.me || !anim || RM) { d.textContent = m.t; log.appendChild(d); if (!m.me) extras(m, d, false); return; }
      // Cevap satır satır, satır içinde kelime kelime yukarıdan aşağı akar.
      log.appendChild(d); following = true;
      var lines = String(m.t).split('\n'), li = 0, wi = 0, cur = null, toks = [];
      var tick = function () {
        if (!cur) {
          if (li >= lines.length) { extras(m, d, true); return; }
          cur = el('span', { class: 'hb-line' }); d.appendChild(cur); toks = lines[li].split(/(\s+)/); wi = 0;
          if (!lines[li]) cur.innerHTML = '&nbsp;';
        }
        for (var n = 0; n < 3 && wi < toks.length; n++, wi++) { var w = el('span', { class: 'hb-w' }); w.textContent = toks[wi]; cur.appendChild(w); }
        if (wi >= toks.length) { cur = null; li++; }
        follow(); setTimeout(tick, cur ? 28 : 70);
      };
      tick();
    }
    function chips() {
      var c = el('div', { class: 'hb-chips' });
      CHIPS.forEach(function (x) { var b = el('button', { type: 'button' }); b.textContent = x[0]; b.onclick = function () { c.remove(); ask(x[1]); }; c.appendChild(b); });
      return c;
    }
    function push(m, anim) { hist.push(m); save(); render(m, anim); follow(); }
    function ask(q) {
      q = String(q || '').trim(); if (!q) return;
      if (/\b(sk|sb)_(live|test|secret|publishable)_|[A-Za-z0-9]{28,}/.test(q)) {
        push({ me: 1, t: '••• (gizlendi)' });
        push({ t: 'Bu bir anahtar ya da şifre gibi görünüyor, o yüzden göstermedim ve kaydetmedim. Anahtarlarını yalnızca panelde Mağaza ve bağlantı ekranına gir.', l: [['Mağaza ve bağlantı', 'panel.html#magaza']] });
        return;
      }
      push({ me: 1, t: q });
      following = true; var ty = el('div', { class: 'hb-m hb-bot' }, '<span class="hb-typing"><i></i><i></i><i></i></span>'); log.appendChild(ty); follow();
      setTimeout(function () {
        ty.remove();
        push(botMsg(answer(q)), true);
      }, 260 + Math.min(500, q.length * 8));
    }
    function botMsg(r) { return { t: r.a, l: r.l || null, pv: r.pv || null, relLabel: r.relLabel || null, chips: !!r.chips, rel: (r.rel || []).map(function (x) { return [x.l[0][0], x.k[0].replace(/^=/, '')]; }) }; }
    // Sesli sohbette soru ve cevap beklemeden sohbet geçmişine yazılır.
    function reply(q) { push({ me: 1, t: q }); var r = answer(q); push(botMsg(r), true); return r; }
    function open(v) {
      box.classList.toggle('on', v); btn.classList.toggle('open', v);
      btn.setAttribute('aria-expanded', v); box.setAttribute('aria-hidden', !v);
      btn.setAttribute('aria-label', v ? 'Yardım botunu kapat' : 'Yardım botunu aç');
      if (v) {
        if (!log.childNodes.length) {
          if (hist.length) hist.forEach(function (m) { render(m, false); });
          else push({ t: special('@greet'), chips: true }, true);
        }
        log.scrollTop = log.scrollHeight; setTimeout(function () { inp.focus(); }, 60);
      } else { dictStop(true); convEnd(); }
    }
    // Açık kalma durumu saklanmaz: bir bağlantıya tıklayınca yalnızca o sayfa açılır, bot kapalı gelir.
    try { store.removeItem('calfa-help-open'); store.removeItem('calfa-help-speak'); } catch (_) { }
    btn.onclick = function () { open(!box.classList.contains('on')); };
    // Pencere dışında herhangi bir yere dokununca kapanır.
    D.addEventListener('pointerdown', function (e) {
      if (!box.classList.contains('on')) return;
      if (box.contains(e.target) || btn.contains(e.target)) return;
      open(false);
    }, true);
    box.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a && !e.defaultPrevented) open(false); });
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) { open(false); btn.focus(); } });

    // ---------- Ses: tanıma (Whisper, MIT) ve seslendirme (Kokoro-82M, Apache-2.0) cihazın kendisinde çalışır.
    // Tarayıcının yerleşik konuşma özellikleri kullanılmaz; ses hiçbir sunucuya gönderilmez.
    var form = box.querySelector('form'), go = box.querySelector('.hb-go'), vc = box.querySelector('.hb-vc');
    var IC = {
      mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
      send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5.5 11.5 12 5l6.5 6.5"/></svg>',
      stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor"/></svg>',
      wait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9"/></svg>'
    };
    var LBL = { mic: 'Sesle yaz', send: 'Gönder', stop: 'Dinlemeyi bitir', wait: 'Yazıya çevriliyor' };
    var dict = 0, PH = inp.placeholder;
    function setGo() {
      var m = dict === 1 ? 'stop' : dict === 2 ? 'wait' : (inp.value.trim() ? 'send' : 'mic');
      if (go.getAttribute('data-m') === m) return;
      go.setAttribute('data-m', m); go.innerHTML = IC[m]; go.setAttribute('aria-label', LBL[m]); go.title = LBL[m];
    }
    setGo();
    inp.addEventListener('input', setGo);
    form.onsubmit = function (e) { e.preventDefault(); var v = inp.value.trim(); if (!v || dict) return; inp.value = ''; setGo(); ask(v); };
    go.onclick = function () {
      var m = go.getAttribute('data-m');
      if (m === 'send') form.requestSubmit ? form.requestSubmit() : form.onsubmit({ preventDefault: function () { } });
      else if (m === 'mic') dictStart();
      else if (m === 'stop') dictStop();
    };
    vc.onclick = function () { convStart(); };

    var SCRIPT = (D.querySelector('script[src*="helpbot.js"]') || {}).src || (location.origin + '/assets/helpbot.js');
    var CAN = !!(W.Worker && W.WebAssembly && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (W.AudioContext || W.webkitAudioContext));
    var SIZE = { stt: 80, tts: W.navigator.gpu ? 330 : 95 };
    var VE = (function () {
      var wk = null, seq = 0, cb = {}, ready = {}, loading = {}, prog = {}, onProg = null;
      function worker() {
        if (wk) return wk;
        wk = new Worker(new URL('voice/worker.js', SCRIPT), { type: 'module' });
        wk.onmessage = function (e) {
          var m = e.data || {};
          if (m.t === 'progress') {
            var p = prog[m.part] || (prog[m.part] = {}); p[m.file] = [m.loaded, m.total || m.loaded];
            if (onProg) onProg(pct());
          } else if (m.t === 'ready') { m.parts.forEach(function (x) { ready[x] = 1; }); (loading.cbs || []).forEach(function (f) { f(); }); }
          else if (m.t === 'error' && m.id == null) { (loading.errs || []).forEach(function (f) { f(m.message); }); }
          else if (cb[m.id]) cb[m.id](m);
        };
        wk.onerror = function (e) { var msg = (e && e.message) || 'worker'; (loading.errs || []).forEach(function (f) { f(msg); }); Object.keys(cb).forEach(function (k) { cb[k]({ t: 'error', message: msg }); }); };
        return wk;
      }
      function pct() {
        var l = 0, t = 0; Object.keys(prog).forEach(function (k) { Object.keys(prog[k]).forEach(function (f) { l += prog[k][f][0]; t += prog[k][f][1]; }); });
        return t ? Math.min(99, Math.round(l / t * 100)) : 0;
      }
      return {
        isReady: function (parts) { return parts.every(function (p) { return ready[p]; }); },
        init: function (parts, progress) {
          onProg = progress || null;
          return new Promise(function (res, rej) {
            if (parts.every(function (p) { return ready[p]; })) return res();
            (loading.cbs = loading.cbs || []).push(function () { if (parts.every(function (p) { return ready[p]; })) res(); });
            (loading.errs = loading.errs || []).push(rej);
            worker().postMessage({ t: 'init', parts: parts });
          });
        },
        stt: function (audio) {
          return new Promise(function (res, rej) {
            var id = ++seq; cb[id] = function (m) { delete cb[id]; if (m.t === 'error') rej(m.message); else res(m.text || ''); };
            worker().postMessage({ t: 'stt', id: id, audio: audio }, [audio.buffer]);
          });
        },
        tts: function (text, onChunk) {
          var id = ++seq; cb[id] = function (m) { if (m.t === 'error' || m.last) delete cb[id]; onChunk(m); };
          worker().postMessage({ t: 'tts', id: id, text: text });
          return id;
        },
        cancel: function () { if (wk) wk.postMessage({ t: 'cancel' }); Object.keys(cb).forEach(function (k) { delete cb[k]; }); }
      };
    })();

    var actx = null;
    function ac() { if (!actx) actx = new (W.AudioContext || W.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }

    // Mikrofon kaydı ve basit ses etkinliği algılama (konuşma bitince kendiliğinden durur).
    function Mic(o) {
      var stream, src, proc, chunks = [], rate = 16000, speaking = false, heard = false, loud = 0, quietMs = 0, spokeMs = 0, waitMs = 0, floor = 0.004, startIdx = 0, done = false;
      function finish(ok) {
        if (done) return; done = true;
        try { proc.disconnect(); src.disconnect(); } catch (_) { }
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
        var from = Math.max(0, startIdx - 3), n = 0, i;
        for (i = from; i < chunks.length; i++) n += chunks[i].length;
        var all = new Float32Array(n), off = 0;
        for (i = from; i < chunks.length; i++) { all.set(chunks[i], off); off += chunks[i].length; }
        var r = rate / 16000, m = Math.floor(all.length / r), out = new Float32Array(m);
        for (i = 0; i < m; i++) { var x = i * r, j = Math.floor(x), f = x - j; out[i] = (all[j] || 0) * (1 - f) + (all[j + 1] || 0) * f; }
        o.onEnd(ok && heard ? out : null);
      }
      return {
        start: function () {
          var ctx = ac();
          return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }).then(function (s) {
            if (done) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
            stream = s; rate = ctx.sampleRate; src = ctx.createMediaStreamSource(s); proc = ctx.createScriptProcessor(2048, 1, 1);
            proc.onaudioprocess = function (e) {
              if (done) return;
              var d = e.inputBuffer.getChannelData(0), sum = 0; for (var i = 0; i < d.length; i++) sum += d[i] * d[i];
              var rms = Math.sqrt(sum / d.length), ms = d.length / rate * 1000;
              chunks.push(new Float32Array(d));
              if (o.onLevel) o.onLevel(Math.min(1, rms * 9));
              var thr = Math.max(0.012, floor * 3);
              if (rms > thr) { loud++; quietMs = 0; if (!speaking && loud >= 2) { speaking = true; heard = true; if (!startIdx) startIdx = chunks.length - 2; } }
              else { loud = 0; if (!speaking) floor = floor * 0.95 + rms * 0.05; quietMs += ms; }
              if (speaking) { spokeMs += ms; if (quietMs > (o.silenceMs || 1000) && spokeMs > 350) finish(true); }
              else { waitMs += ms; if (o.noSpeechMs && waitMs > o.noSpeechMs) finish(true); }
              if (spokeMs > (o.maxMs || 15000)) finish(true);
            };
            src.connect(proc); proc.connect(ctx.destination);
          });
        },
        stop: function () { finish(true); },
        abort: function () { finish(false); }
      };
    }

    // Seslendirme: gelen ses parçalarını sırayla çalar.
    var Player = (function () {
      var srcs = [], next = 0, an = null, endCb = null, lastDone = false, pending = 0;
      function analyser() { if (!an) { an = ac().createAnalyser(); an.fftSize = 256; an.connect(ac().destination); } return an; }
      return {
        level: function () { if (!an || !srcs.length) return 0; var a = new Uint8Array(an.fftSize); an.getByteTimeDomainData(a); var s = 0; for (var i = 0; i < a.length; i++) { var v = (a[i] - 128) / 128; s += v * v; } return Math.min(1, Math.sqrt(s / a.length) * 5); },
        reset: function (onEnd) { this.stop(); endCb = onEnd; lastDone = false; pending = 0; next = 0; },
        push: function (audio, rate, last) {
          var ctx = ac(); if (last) lastDone = true;
          if (!audio || !audio.length) { if (last && !pending && endCb) { var f = endCb; endCb = null; f(); } return; }
          var b = ctx.createBuffer(1, audio.length, rate); b.copyToChannel ? b.copyToChannel(audio, 0) : b.getChannelData(0).set(audio);
          var s = ctx.createBufferSource(); s.buffer = b; s.connect(analyser());
          var at = Math.max(ctx.currentTime + 0.05, next); s.start(at); next = at + b.duration; pending++; srcs.push(s);
          s.onended = function () { pending--; srcs = srcs.filter(function (x) { return x !== s; }); if (lastDone && !pending && endCb) { var f = endCb; endCb = null; f(); } };
        },
        stop: function () { endCb = null; srcs.forEach(function (s) { try { s.onended = null; s.stop(); } catch (_) { } }); srcs = []; pending = 0; next = 0; }
      };
    })();

    var BAD = /altyaz[ıi]|abone ol|izlediğiniz için|teşekkürler izlediğiniz|www\.|\.com/i;
    function cleanHeard(t) { t = String(t || '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/\s+/g, ' ').trim(); if (!t || BAD.test(t) || !/[a-zçğıöşü0-9]/i.test(t)) return ''; return t; }
    function noVoice(msg) { push({ t: msg }, true); }
    function micErr(e) {
      var n = e && (e.name || e.message || e);
      if (/NotAllowed|Permission|denied/i.test(n)) return 'Mikrofon izni verilmedi. Adres çubuğundaki kilit ya da mikrofon simgesinden izin verip tekrar deneyebilirsin.';
      if (/NotFound|DevicesNotFound/i.test(n)) return 'Bir mikrofon bulamadım. Mikrofonun bağlı olduğundan emin olup tekrar dene.';
      return 'Sesli özellik şu an başlatılamadı. Yazarak sormaya devam edebilirsin.';
    }

    // İlk kullanımda modellerin bir kez indirileceğini söyler ve onay ister.
    function consent(parts, ok) {
      try { if (W.localStorage.getItem('calfa-voice-ok')) return ok(); } catch (_) { }
      var mb = parts.reduce(function (s, p) { return s + SIZE[p]; }, 0);
      var sh = el('div', { class: 'hb-sheet', role: 'dialog', 'aria-label': 'Sesli kullanım' },
        '<b>Sesli kullanım</b><p>Konuşma modelleri bir kez indirilir (yaklaşık ' + mb + ' MB), sonra tarayıcında saklanır. Sesin cihazından çıkmaz: ' + (parts.length > 1 ? 'tanıma ve seslendirme' : 'yazıya çevirme') + ' tarayıcının içinde yapılır. Mobil veride Wi-Fi önerilir.</p><div><button type="button" class="hb-sy">İndir ve başla</button><button type="button" class="hb-sn">Vazgeç</button></div>');
      box.appendChild(sh); sh.querySelector('.hb-sy').focus();
      sh.querySelector('.hb-sn').onclick = function () { sh.remove(); inp.focus(); };
      sh.querySelector('.hb-sy').onclick = function () { sh.remove(); try { W.localStorage.setItem('calfa-voice-ok', '1'); } catch (_) { } ok(); };
    }

    // ---------- Dikte: mikrofon butonu. Konuşmayı yazıya çevirip kutuya yazar, gönderme kararı kullanıcıda.
    var dmic = null;
    function dictStart() {
      if (!CAN) return noVoice('Bu tarayıcı cihaz içi ses tanımayı desteklemiyor. Güncel Chrome, Edge, Safari ya da Firefox ile deneyebilirsin.');
      consent(['stt'], function () {
        dict = 1; setGo(); form.classList.add('listening'); inp.placeholder = 'Dinliyorum… konuşabilirsin';
        var loadErr = null;
        VE.init(['stt'], function (p) { if (dict === 2) inp.placeholder = 'Ses modeli indiriliyor… %' + p; }).catch(function (e) { loadErr = e; });
        dmic = Mic({
          silenceMs: 1500, noSpeechMs: 8000, maxMs: 30000,
          onLevel: function (l) { go.style.setProperty('--lv', l.toFixed(2)); },
          onEnd: function (audio) {
            dmic = null; go.style.removeProperty('--lv');
            if (!audio || dict === 0) { dictReset(); return; }
            dict = 2; setGo(); inp.placeholder = VE.isReady(['stt']) ? 'Yazıya çeviriyorum…' : 'Ses modeli indiriliyor…';
            VE.init(['stt'], function (p) { if (dict === 2) inp.placeholder = 'Ses modeli indiriliyor… %' + p; })
              .then(function () { if (dict === 2) inp.placeholder = 'Yazıya çeviriyorum…'; return VE.stt(audio); })
              .then(function (t) { t = cleanHeard(t); dictReset(); if (t) { inp.value = (inp.value ? inp.value.trim() + ' ' : '') + t; setGo(); inp.focus(); } else inp.placeholder = 'Anlayamadım, tekrar dener misin?'; })
              .catch(function () { dictReset(); noVoice('Ses modeli yüklenemedi. Bağlantını kontrol edip tekrar deneyebilirsin.'); });
          }
        });
        dmic.start().catch(function (e) { dmic = null; dictReset(); noVoice(micErr(e)); });
      });
    }
    function dictReset() { dict = 0; form.classList.remove('listening'); inp.placeholder = PH; setGo(); }
    function dictStop(cancel) { if (!dmic) { if (cancel && dict) dictReset(); return; } if (cancel) { dict = 0; dmic.abort(); dictReset(); } else dmic.stop(); }

    // ---------- Sesli sohbet: dinle → anla → cevapla → seslendir → tekrar dinle.
    var cv = null;
    function convUI() {
      var o = el('div', { class: 'hb-vo', role: 'region', 'aria-label': 'Sesli sohbet' },
        '<div class="hb-orb" aria-hidden="true"><i></i><i></i><i></i></div><div class="hb-vs" aria-live="polite"></div><div class="hb-vt"></div>' +
        '<div class="hb-vp" hidden><i></i></div><div class="hb-vb"><button type="button" class="hb-vx">Sesli sohbeti bitir</button></div>');
      box.appendChild(o); box.classList.add('voice');
      o.querySelector('.hb-vx').onclick = function () { convEnd(); inp.focus(); };
      o.querySelector('.hb-orb').onclick = function () { if (cv && cv.state === 'speaking') { Player.stop(); VE.cancel(); listen(); } else if (cv && cv.state === 'listening' && cv.mic) cv.mic.stop(); };
      return o;
    }
    function setState(s, txt) {
      if (!cv) return; cv.state = s; cv.ui.setAttribute('data-s', s);
      cv.ui.querySelector('.hb-vs').textContent = txt || { loading: 'Hazırlanıyor…', listening: 'Dinliyorum', thinking: 'Düşünüyorum…', speaking: 'Konuşuyor · sözünü kesmek için dokun' }[s] || '';
    }
    function caption(t) { if (cv) cv.ui.querySelector('.hb-vt').textContent = t || ''; }
    function anim() {
      if (!cv) return;
      var l = cv.state === 'speaking' ? Player.level() : cv.state === 'listening' ? (cv.lv || 0) : 0;
      cv.sm = (cv.sm || 0) * 0.7 + l * 0.3;
      cv.ui.style.setProperty('--lv', cv.sm.toFixed(3));
      cv.raf = requestAnimationFrame(anim);
    }
    function convStart() {
      if (cv) return;
      if (!CAN) return noVoice('Bu tarayıcı cihaz içi sesli sohbeti desteklemiyor. Güncel Chrome, Edge, Safari ya da Firefox ile deneyebilirsin.');
      dictStop(true);
      consent(['stt', 'tts'], function () {
        ac();
        cv = { ui: convUI(), state: '' }; anim();
        var bar = cv.ui.querySelector('.hb-vp'), i = bar.querySelector('i');
        if (!VE.isReady(['stt', 'tts'])) { bar.hidden = false; setState('loading', 'Ses modelleri hazırlanıyor… ilk seferde biraz sürer'); }
        else setState('loading');
        VE.init(['stt', 'tts'], function (p) { i.style.width = p + '%'; if (cv) setState('loading', 'Ses modelleri indiriliyor… %' + p); })
          .then(function () { if (!cv) return; bar.hidden = true; var hi = 'Merhaba, seni dinliyorum. Calfa hakkında ne öğrenmek istersin?'; caption(hi); speak(hi); })
          .catch(function () { convEnd(); noVoice('Ses modelleri yüklenemedi. Bağlantını kontrol edip tekrar deneyebilirsin.'); });
      });
    }
    function listen() {
      if (!cv) return;
      setState('listening'); cv.lv = 0;
      var my = cv;
      cv.mic = Mic({
        silenceMs: 900, noSpeechMs: 0, maxMs: 15000,
        onLevel: function (l) { if (cv === my) my.lv = l; },
        onEnd: function (audio) {
          if (cv !== my) return; my.mic = null;
          if (!audio) return listen();
          setState('thinking');
          VE.stt(audio).then(function (t) {
            if (cv !== my) return;
            t = cleanHeard(t);
            if (!t) { caption('Seni duyamadım, tekrar söyler misin?'); return listen(); }
            caption('“' + t + '”');
            var r = reply(t);
            setTimeout(function () { if (cv === my) { caption(r.a); speak(r.a); } }, 250);
          }).catch(function () { if (cv === my) listen(); });
        }
      });
      cv.mic.start().catch(function (e) { var m = micErr(e); convEnd(); noVoice(m); });
    }
    function speak(text) {
      if (!cv) return;
      setState('speaking'); var my = cv;
      Player.reset(function () { if (cv === my) listen(); });
      VE.tts(text, function (m) {
        if (cv !== my) return;
        if (m.t === 'error') { Player.stop(); return listen(); }
        Player.push(m.audio, m.rate || 24000, m.last);
      });
    }
    function convEnd() {
      if (!cv) return;
      var c = cv; cv = null;
      cancelAnimationFrame(c.raf); if (c.mic) c.mic.abort(); Player.stop(); VE.cancel();
      c.ui.remove(); box.classList.remove('voice');
    }
    W.calfaHelp = { open: function () { open(true); }, ask: function (q) { open(true); ask(q); }, answer: answer };
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
