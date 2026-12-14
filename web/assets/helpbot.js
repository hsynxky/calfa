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
  {id:'atolye',k:['üretim atölyesi','üretim emri','malzeme reçetesi'],a:'Reçete ve ayrılan stokları gir. Eksik malzemeyi satın almaya aktar. Üretim sonunda gerçekleşen maliyeti kaydet.',l:[['Üretim Atölyesi','atolye.html']]},
  {id:'vardiya',k:['vardiya','personel planı'],a:'Ekip üyelerini ekle, izin günlerini seç ve sabah ile akşam ihtiyacını gir. Otomatik dağıtımı kontrol edip kaydet.',l:[['Personel ve Vardiya','vardiya.html']]},
  {id:'sadakat',k:['sadakat merkezi','müşteri kaybı','tekrar alım','vip müşteriler'],a:'Sadakat Merkezi CRM’de kazanılan satışları kullanır. Tekrar alım tahmini için en az üç farklı satış günü gerekir.',l:[['Sadakat Merkezi','sadakat.html']]},
  {id:'satinal',k:['satın alma asistanı','toplu alım','sipariş miktarı'],a:'Stok, satış hızı ve bütçeyi gir. İki teklifi karşılaştırıp sipariş taslağını kopyalayabilirsin.',l:[['Satın Alma Asistanı','satin-alma.html']]},
  {id:'mudur',k:['genel müdür','günlük plan'],a:'AI Genel Müdür tahsilat, teslimat, CRM ve gider kayıtlarından günlük plan çıkarır.',l:[['Planı incele','mudur.html']]},
    {id:'gider',k:['gider defteri','masraf','kira gideri'],a:'Gider Defterinde tarih ve kategoriyi seç, tutarı gir. Haftanın taslak raporunda gider sonrası tahmini sonucu görebilirsin.',l:[['Demo','dashboard.html#gider']]},
    { id:'crm', k:['crm','musteri iliskileri','satis hunisi','musteri profili'], a:'Müşteriler bölümünden kayıt ekle. Profilde fırsat veya görev oluştur. Satış sürecinde kartları taşıyabilir, teklif aşamasında oluşan takip görevini takvimde görebilirsin.', l:[['CRM demosu','dashboard.html#crm']] },
    // İşletme araçları
    { id: 'bizarac', k: ['teklif', 'perde', 'mobilya', 'tadilat', 'ozel uretim', 'pazaryeri disi', 'pazaryerinde degilim', 'web sitesi', 'site kur', 'referans', 'secki', 'showroom'], a: 'Pazaryeri dışında satıyorsan Calfa\'da teklif ve site araçları var: Calfa Teklif (eksik bilgi soruları, üç seçenek, hedef marjla fiyat, müşteriye bağlantı), Üretim Onayı, İş Kârı, Kaçan Satışlar, Tedarikçi Fiyatları, Teslimat Provası, Calfa Site, Referans Sayfası ve Mağaza Seçkisi. Panelde Mağaza ve bağlantı ekranından işletme türünü seçince menüde görünürler.', l: [['İşletme araçları', 'isletmeler.html'], ['Örnek teklif', 'isletmeler.html#teklif']] },
    { id: 'bizsaha', k: ['emlak', 'portfoy', 'galeri', 'oto', 'arac cekim', 'kesif', 'cekim rehberi', 'gosterim'], a: 'Calfa Emlak ve Calfa Oto telefonla rehberli çekim yapar: eksik kareyi evden ya da araçtan çıkmadan söyler, paylaşım kopyasında yüz ve plakayı bulanıklaştırır. Gösterim notları itiraza ve yeni çekim görevine dönüşür. Keşif Defteri saha notunu teklife aktarır. İlan yayınlamaz, ekspertiz yapmaz.', l: [['Çekim turunu dene', 'isletmeler.html#saha']] },
    { id: 'biztakvim', k: ['dugun', 'kina', 'salon', 'davet', 'opsiyon', 'rezervasyon', 'kiralama', 'randevu', 'bos saat', 'bekleme listesi', 'bakim karti', 'servis'], a: 'Takvim ve opsiyon ekranı salon, set ya da ekip için opsiyon süresini, hazırlık tamponlu çakışmayı ve kişi başı paket karşılaştırmasını gösterir. Boş Saat iptal olan saati bekleme listesine teklif eder; ilk alan alır. Bakım Kartı karekodla sıradaki bakımı ve parça talebini gösterir. Mesajları sen gönderirsin; otomatik WhatsApp yakında.', l: [['Örnek talep oluştur', 'isletmeler.html#takvim']] },
    { id: 'bizbayi', k: ['bayi', 'toptan', 'b2b', 'koli', 'tekrar siparis', 'iskonto'], a: 'Calfa Bayi her bayiye kendi iskontolu fiyatını gösteren bir bağlantı verir. Bayi koli katına göre sipariş verir ya da geçen siparişini güncel fiyat ve stokla tekrarlar; sipariş senin onayına düşer. Ödeme ve sevkiyat Calfa dışında kalır.', l: [['Tekrar siparişi dene', 'isletmeler.html#bayi']] },
    { id: 'b3_set', k: ['set onerici', 'set yap', 'set olustur', 'birlikte alinan', 'birlikte satilan', 'paket urun', 'capraz satis', 'sepet ortalamasi', 'bundle'], a: 'Set Önerici, son 90 günün siparişlerinde aynı sepete giren ürün çiftlerini bulur. Kaç siparişte birlikte geçtiklerini ve iki yönlü oranı (A alanların yüzde kaçı B de almış) gösterir. Her çift için set fiyatını ve set başı net kârı hesaplar; indirim komisyon sonrası iki ürünün maliyetinin altına inmez. Set ilanını sen açarsın.', l: [['Set Önerici sayfası', 'set-onerici.html'], ['Demoda dene', 'dashboard.html#demo/setoner'], ['Panelde aç', 'panel.html#setoner']] },
    { id: 'b3_lansman', k: ['lansman', 'lansman plani', 'yeni urun', 'yeni urun actim', 'ilk satis', 'baslangic fiyati', 'yeni urun satmiyor', 'ilk 30 gun'], a: 'Lansman Planı, yeni ürünün ilk 30 günü için plan çıkarır: rakip fiyatlarının ortasının biraz altında ama zarar etmeyen başlangıç fiyatı, ilk yorumlardan sonra 15. günde geçilecek fiyat, reklam bütçesinin günlere dağılımı ve gün gün iş listesi (ilan kontrolü, ilk sorular, aynı gün kargo, yorum ricası, 30. gün değerlendirmesi). Satış adedi tahmin etmez; fiyatı sen değiştirirsin.', l: [['Lansman Planı sayfası', 'lansman-plani.html'], ['Demoda dene', 'dashboard.html#demo/lansman'], ['Panelde aç', 'panel.html#lansman']] },
    { id: 'b3_deney', k: ['fiyat deneyi', 'fiyat testi', 'a/b test', 'ab test', 'hangi fiyat', 'fiyati artirsam', 'fiyat artirirsam satis duser mi', 'daha karli fiyat'], a: 'Fiyat Deneyi, bir ürün için seçtiğin iki fiyatı haftalık dönüşümlü dener (A, B, A, B). Her haftanın satışını siparişlerinden sayar ve adet değil günlük net kârı karşılaştırır. Her fiyatta en az 7 gün ve 20 satış yoksa "henüz erken" der; fark %10\'dan küçükse berabere sayar. Fiyatı her hafta başı sen onaylarsın.', l: [['Fiyat Deneyi sayfası', 'fiyat-deneyi.html'], ['Demoda dene', 'dashboard.html#demo/fiyatdeney'], ['Panelde aç', 'panel.html#fiyatdeney']] },
    { id: 'b3_nakit', k: ['nakit takvimi', 'nakit akisi', 'kasa sikisiyor', 'para sikisikligi', 'nakit sikisti', 'hakedis ne zaman', 'odeme gunu', 'tedarikciye odeyecek para', 'kasa eksi'], a: 'Nakit Takvimi, Trendyol hakedişlerinin ödeme günlerini ve senin girdiğin ödemeleri (tedarikçi, kira, maaş, reklam; aylık ya da haftalık tekrarlı olabilir) gün gün işler. Kasanın eksiye düşeceği ilk günü, o gün ne kadar eksik kalacağını ve buna en çok hangi ödemenin yol açtığını gösterir. Satış tahmini eklemez; yalnızca bilinen hareketlerle çalışır. Kesinleşmemiş girişler ayrıca işaretlenir.', l: [['Nakit Takvimi sayfası', 'nakit-takvimi.html'], ['Demoda dene', 'dashboard.html#demo/nakit'], ['Panelde aç', 'panel.html#nakit']] },
    { id: 'b3_desi', k: ['desi dusurucu', 'desi', 'desi hesaplama', 'kargo ucreti yuksek', 'koli secimi', 'hangi koli', 'kutu olcusu', 'kargo tasarrufu', 'desi nasil hesaplanir'], a: 'Desi Düşürücü, ürünün ölçüsünü ve ağırlığını, elindeki kolileri ve kargo fiyat tablonu alır. Ürünün dolgu payıyla sığdığı kolileri bulur, her birinin desisini (en x boy x yükseklik / 3000) ve kargo ücretini hesaplar; ağırlık desiden büyükse ağırlık esas alınır. En ucuz koliyi ve sipariş başına, aylık, yıllık tasarrufu gösterir. Kargo tablosunu kendi anlaşmana göre girersin.', l: [['Desi Düşürücü sayfası', 'desi-dusurucu.html'], ['Demoda dene', 'dashboard.html#demo/desi'], ['Panelde aç', 'panel.html#desi']] },
    { id: 'b3_olustok', k: ['olu stok', 'satmayan urun', 'satmayan urunler', 'yavas donen', 'depoda duran', 'stok eritme', 'elde kalan urun', 'tasfiye', 'olu stok eritici'], a: 'Ölü Stok Eritici, son 60 günde satmayan ve stoku 180 günden uzun yetecek ürünleri bulur. Her biri için rafta yatan parayı ve aylık tutma maliyetini hesaplar. Komisyon sonrası zarar etmeyen taban fiyatı bulur; indirim payı varsa yeni fiyatı, yoksa çok satanla set ya da maliyetine eritme yolunu önerir. Fiyat yalnızca sen onaylayınca Trendyol\'a gider.', l: [['Ölü Stok Eritici sayfası', 'olu-stok.html'], ['Demoda dene', 'dashboard.html#demo/olustok'], ['Panelde aç', 'panel.html#olustok']] },
    { id: 'b2_siparis', k: ['siparis okuyucu', 'siparis belgesi', 'whatsapptan siparis', 'e postayla siparis', 'pdf siparis', 'siparis listesi', 'koli kati', 'eski fiyatla siparis'], a: 'Sipariş Okuyucu, WhatsApp, e-posta ya da PDF ile gelen siparişi yapıştırdığında satır satır okur ve kataloğunla karşılaştırır: eski fiyatla gelen satırı, koli katına uymayan adedi (örneğin 12\'li kolide 25 adet için 24 ya da 36 seçeneği), stoğu yetmeyen ürünü ve iki ürüne benzeyen belirsiz satırı ayırır. Belirsiz satırı sen seçersin, Calfa o yazımı o bayi için öğrenir. Aynı belge ikinci kez gelirse uyarır. PDF dosyasını değil, PDF\'teki metni kopyalayıp yapıştırırsın.', l: [['Sipariş Okuyucu sayfası', 'siparis-okuyucu.html'], ['Demoda dene', 'dashboard.html#demo/siparis'], ['Panelde aç', 'panel.html#siparis']] },
    { id: 'b2_mesaj', k: ['mesajdan ise', 'musteri mesaji', 'instagram mesaji', 'whatsapp mesaji', 'mesaj kayit', 'talep kaydi', 'mesajdan teklif'], a: 'Mesajdan İşe, müşterinin yazdığı mesajı okur: teklif mi, servis mi, randevu mu istiyor; hangi tarih ve saat, telefon, adet ya da ölçü yazmış; teklif vermek için eksik olan ne (ilçe, ölçü gibi). Tek tıkla kayıt açar ya da mesajı var olan işin notuna ekler. Mesajı müşteriye sen gönderirsin; otomatik WhatsApp gönderimi ücretli olduğu için yok.', l: [['Mesajdan İşe sayfası', 'mesajdan-ise.html'], ['Demoda dene', 'dashboard.html#demo/mesaj'], ['Panelde aç', 'panel.html#mesaj']] },
    { id: 'b2_soz', k: ['soz takibi', 'verdigim soz', 'teslim tarihi sozu', 'taahhut', 'geciken soz', 'musteriye soz'], a: 'Söz Takibi, müşteriye yazılan cümlelerden gerçek sözleri (örneğin "Cuma 14.00\'te ekibi göndereceğiz") ayırır; "mümkün mü?" gibi soruları söz saymaz. Her sözü iş emri ya da takvim kaydıyla karşılaştırır ve tarihi geçen, planı olmayan ya da iş emriyle çelişen sözleri önüne getirir.', l: [['Söz Takibi sayfası', 'soz-takibi.html'], ['Demoda dene', 'dashboard.html#demo/soz'], ['Panelde aç', 'panel.html#soz']] },
    { id: 'b2_kiyas', k: ['tedarikci kiyas', 'tedarikci karsilastir', 'hangi tedarikci', 'kapiya maliyet', 'nakliye dahil', 'en az alim', 'teklif karsilastirma'], a: 'Tedarikçi Kıyas, tedarikçi tekliflerini birim fiyata göre değil, nakliye, en az alım ve döviz dahil kapıya maliyete göre sıralar. Örneğin 95 TL + 1.000 TL nakliye 10.500 TL eder, nakliyesi dahil 99 TL 9.900 TL; Calfa farkı (600 TL) yazar. Kuru ya da KDV bilgisi eksik teklif sıralamaya girmez, beklemeye alınır.', l: [['Tedarikçi Kıyas sayfası', 'tedarikci-kiyas.html'], ['Demoda dene', 'dashboard.html#demo/kiyas'], ['Panelde aç', 'panel.html#kiyas']] },
    { id: 'b2_uclu', k: ['uclu kontrol', 'fatura kontrol', 'irsaliye', 'fatura teslim', 'eksik teslim', 'fazla fatura', 'faturayi odemeden'], a: 'Üçlü Kontrol, siparişi, teslim alınanı ve faturayı satır satır eşleştirir. 100 sipariş, 96 teslim, 100 fatura gibi durumlarda 4 adedin ve tutarın açık olduğunu, fiyat farkını ya da siparişte olmayan kalemi ödemeden önce gösterir. Listeyi CSV olarak indirirsin.', l: [['Üçlü Kontrol sayfası', 'uclu-kontrol.html'], ['Demoda dene', 'dashboard.html#demo/uclu'], ['Panelde aç', 'panel.html#uclu']] },
    { id: 'b2_katalog', k: ['katalog denetimi', 'urun bilgisi celiski', 'sitede farkli', 'kanallar arasi', 'fiyat farkli kanal', 'olcu farkli'], a: 'Katalog Denetimi aynı ürünün site, pazaryeri ya da fiyat listesindeki bilgisini karşılaştırır: ölçü, renk, fiyat çelişkisini, bir kanalda olmayan ürünü, boş alanı ve geçerlilik tarihi bitmiş fiyatı bulur. Dosyaları CSV ya da yapıştırma ile verirsin.', l: [['Katalog Denetimi sayfası', 'katalog-denetimi.html'], ['Demoda dene', 'dashboard.html#demo/katalog'], ['Panelde aç', 'panel.html#katalog']] },
    { id: 'b2_sartname', k: ['sartname', 'ihale', 'kurumsal teklif talebi', 'rfp', 'teknik sartname', 'yukumluluk'], a: 'Şartname Asistanı, kurumsal teklif talebini ya da şartnameyi maddelere ayırır: sayfa, konu (teslim, belge, teknik, ticari), zorunlu mu. Her maddeye kanıt ve sorumlu yazarsın, sonra teklife aktarırsın. Uygunluk kararını Calfa vermez; hangi maddenin karşılanmadığını sen işaretlersin.', l: [['Şartname Asistanı sayfası', 'sartname-asistani.html'], ['Demoda dene', 'dashboard.html#demo/sartname'], ['Panelde aç', 'panel.html#sartname']] },
    { id: 'b2_menu', k: ['menu kari', 'recete', 'porsiyon maliyeti', 'restoran', 'kafe', 'food cost', 'yemek maliyeti', 'menu muhendisligi'], a: 'Menü Kârı, reçeteden ve alış fiyatından porsiyon maliyetini hesaplar (gram, kilo, adet dönüşümüyle), KDV hariç satıştan katkıyı ve aylık katkıyı çıkarır. Ürünleri Yıldız, İş atı, Bilmece ve Zayıf diye gruplar. Bir malzemenin fiyatı artınca (örneğin 42 TL\'den 48 TL\'ye) aylık katkının ne kadar düşeceğini söyler.', l: [['Menü Kârı sayfası', 'menu-kari.html'], ['Demoda dene', 'dashboard.html#demo/menu'], ['Panelde aç', 'panel.html#menu']] },
    { id: 'b2_misafir', k: ['otel', 'misafir', 'resepsiyon', 'gec giris', 'bebek yatagi', 'housekeeping', 'pansiyon'], a: 'Misafir Masası, otel misafirinin mesajını onaylı otel kurallarınla cevaplar ve isteği departmana görev olarak ayırır (resepsiyon, kat, transfer, mutfak). Misafirin dilini tanır. Kuralda olmayan ya da tesis onayı gereken konuda kesin söz vermez; cevap ekip onayından sonra gider.', l: [['Misafir Masası sayfası', 'misafir-masasi.html'], ['Demoda dene', 'dashboard.html#demo/misafir'], ['Panelde aç', 'panel.html#misafir']] },
    { id: 'b2_servis', k: ['servis masasi', 'servis talebi', 'ariza kaydi', 'teknik servis', 'sla', 'cozum notu'], a: 'Servis Masası her servis talebine sorumlu ve tarih verir, geciken talepleri öne çıkarır. Çözüm notu yazılmadan talep kapanmaz; müşteriye ne yapıldığını o notla anlatırsın.', l: [['Servis Masası sayfası', 'servis-masasi.html'], ['Demoda dene', 'dashboard.html#demo/servis'], ['Panelde aç', 'panel.html#servis']] },
    { id: 'b2_reklamkar', k: ['reklamdan kara', 'form reklami', 'lead', 'potansiyel musteri', 'kampanya formu', 'reklam kar ediyor mu'], a: 'Reklamdan Kâra, reklam formlarından gelen başvuruları telefon ya da e-postayla kazanılan işe bağlar. Aynı kişinin tekrar başvurusunu ayırır, kampanya başına kazanılan işin katkısından harcamayı düşer. Böylece tıklamayı değil, kampanyanın net kârını görürsün.', l: [['Reklamdan Kâra sayfası', 'reklamdan-kara.html'], ['Demoda dene', 'dashboard.html#demo/reklamkar'], ['Panelde aç', 'panel.html#reklamkar']] },
    { id: 'b2_yenileme', k: ['uyelik', 'yenileme', 'spor salonu', 'abonelik', 'ders paketi', 'dondurma', 'uye kaybi'], a: 'Yenileme Takibi üyeliği biten ya da bitmek üzere olan üyeleri sıralar. Kullanılmamış hakkı olan üyeye önce telafi ya da dondurma önerir, açık şikâyeti olanda önce sorunu çözmeni ister, sonra yenileme görüşmesi hatırlatır.', l: [['Yenileme Takibi sayfası', 'yenileme-takibi.html'], ['Demoda dene', 'dashboard.html#demo/yenileme'], ['Panelde aç', 'panel.html#yenileme']] },
    { id: 'b2_rehber', k: ['ekip rehberi', 'calisan sorusu', 'prosedur', 'is talimati', 'sirket kurallari', 'el kitabi'], a: 'Ekip Rehberi, çalışanın sorusunu yalnızca onaylı belgelerinden cevaplar ve hangi belgenin hangi sürümünden geldiğini yazar. Belgede yoksa tahmin etmez, "yöneticine sor" der. İki belgede farklı yazan kuralları (örneğin iade süresi 14 ve 30 gün) çelişki olarak gösterir; deneme sorularıyla rehberi test edersin.', l: [['Ekip Rehberi sayfası', 'ekip-rehberi.html'], ['Demoda dene', 'dashboard.html#demo/rehber'], ['Panelde aç', 'panel.html#rehber']] },
    { id: 'b2_sube', k: ['sube kontrolu', 'sube', 'zincir', 'magaza denetimi', 'raf fiyati', 'fotografli kontrol', 'vitrin kontrolu'], a: 'Şube Kontrolü, kontrol listesini şubeye bir bağlantıyla gönderir. Şubedeki çalışan her madde için fotoğraf, not ve gerekiyorsa raf fiyatı ekler; uygulama indirmesi gerekmez. Merkezde eksik maddeyi, eski kanıtı ve merkez fiyatıyla tutmayan raf fiyatını görürsün; doğrular ya da düzeltme istersin.', l: [['Şube Kontrolü sayfası', 'sube-kontrolu.html'], ['Demoda dene', 'dashboard.html#demo/sube'], ['Panelde aç', 'panel.html#sube']] },
    { id: 'b2_parti', k: ['parti takibi', 'lot', 'seri no', 'geri cagirma', 'izlenebilirlik', 'hangi musteriye gitti'], a: 'Parti Takibi, bir lot numarasının hangi alıcılara, ne kadar ve hangi tarihte gittiğini saniyede listeler; üretilen ile sevk edilen arasındaki kayıtsız miktarı kapsama oranıyla gösterir. Geri çağırma kararını sistem vermez, sana listeyi hazırlar.', l: [['Parti Takibi sayfası', 'parti-takibi.html'], ['Demoda dene', 'dashboard.html#demo/parti'], ['Panelde aç', 'panel.html#parti']] },
    { id: 'b2_tur', k: ['tur paketi', 'acente', 'tur fiyati', 'sezon fiyati', 'otel transfer paket', 'paket tur'], a: 'Tur Paketleyici, otel, transfer ve diğer hizmetlerin sezon fiyatlarından paketi gün gün hesaplar. Konaklama iki sezona denk gelirse geceleri ayrı fiyatlar; çocuk indirimi, tek kişi farkı ve dövizi uygular, iki seçenek hazırlar. Kur ya da sezon dönemi eksikse uyarır. Kapasite tedarikçi teyidiyle kesinleşir; rezervasyonu Calfa yapmaz.', l: [['Tur Paketleyici sayfası', 'tur-paketleyici.html'], ['Demoda dene', 'dashboard.html#demo/tur'], ['Panelde aç', 'panel.html#tur']] },
    { id: 'b2_grup', k: ['siparis sektor', 'sektor araclari', 'restoran araci', 'otel araci', 'tedarikci', 'yeni araclar', 'isletme araclari', '34 arac', 'pdf yukle', 'pdf okuyor mu'], a: 'İşletmeler için 34 araç var, dört grupta:\nTeklif ve saha: Calfa Teklif, Üretim Onayı, İş Kârı, Kaçan Satışlar, Tedarikçi Fiyatları, Teslimat Provası, Keşif Defteri, Bakım Kartı.\nSite, ilan ve takvim: Calfa Site, Referans Sayfası, Mağaza Seçkisi, Evimde Gör, Calfa Emlak, Calfa Oto, Calfa Davet, Calfa Kirala, Boş Saat.\nSipariş ve alım: Calfa Bayi, Sipariş Okuyucu, Mesajdan İşe, Söz Takibi, Tedarikçi Kıyas, Üçlü Kontrol, Şartname Asistanı, Parti Takibi.\nSektör ve ekip: Menü Kârı, Misafir Masası, Tur Paketleyici, Şube Kontrolü, Yenileme Takibi, Servis Masası, Reklamdan Kâra, Ekip Rehberi, Katalog Denetimi.\nPanelde işletme türünü seçince sana uyanlar öne çıkar. PDF dosyası yüklenmez; PDF\'teki metni kopyalayıp yapıştırırsın, Excel hücrelerini de yapıştırabilirsin.', l: [['Sipariş ve alım', 'urunler.html#g-5'], ['Sektör ve ekip', 'urunler.html#g-6'], ['Pilota başvur', 'pilot.html']] },
    // Genel
    { id: 'nedir', k: ['calfa nedir', 'ne ise yarar', 'ne yapiyor', 'hakkinda', 'calfa ne', 'ne yapar', 'amac'], a: 'Calfa, Trendyol ve Hepsiburada satıcıları için bir asistan. Müşteri sorularına ilanından cevap taslağı hazırlar, gerçek kârını hesaplar, buybox ve stok için uyarır, ilanını yeniden yazar. Son söz her zaman sende: varsayılan ayarda hiçbir şey senin onayın olmadan pazaryerine gitmez.', l: [['Tüm ürünler', 'urunler.html'], ['Örnek paneli gez', 'dashboard.html#demo']] },
    { id: 'urunler', k: ['urunler', 'araclar', 'ozellikler', 'neler var', 'hangi arac', 'moduller', 'tum urun'], a: 'Calfa\'da 66 araç var. Pazaryeri satıcıları için 32 araç üç grupta:\nTemel araçlar: müşteri soruları, kâr hesabı, hakediş kontrolü, stok tahmini, kargo ve iade, toplu düzenleme, muhasebe, haftalık rapor, Calfa\'ya sor, nakit takvimi, desi düşürücü, ölü stok eritici.\nSatış araçları: fiyat ve buybox alarmı, rakip takibi, kampanya hesaplayıcı, pazar araştırması, ilan yazarı, anahtar kelime, stüdyo, stüdyo video, reklam yöneticisi, set önerici, lansman planı, fiyat deneyi.\nBüyüme ve ekip: mağaza puanı koçu, yorum ve iade analizi, otomatik kurallar, bildirimler, sezon takvimi, e-ihracat, ekip ve yetkiler, telefona kurulum.\nPazaryeri dışındaki işler için 34 araç. İlk 18\'i: Calfa Teklif, Üretim Onayı, İş Kârı, Kaçan Satışlar, Tedarikçi Fiyatları, Teslimat Provası, Calfa Site, Referans Sayfası, Mağaza Seçkisi, Evimde Gör, Calfa Emlak, Calfa Oto, Keşif Defteri, Calfa Davet, Calfa Kirala, Boş Saat, Bakım Kartı, Calfa Bayi.\nSipariş, sektör ve ekip için 16 araç: Sipariş Okuyucu, Mesajdan İşe, Söz Takibi, Tedarikçi Kıyas, Üçlü Kontrol, Katalog Denetimi, Şartname Asistanı, Menü Kârı, Misafir Masası, Servis Masası, Reklamdan Kâra, Yenileme Takibi, Ekip Rehberi, Şube Kontrolü, Parti Takibi, Tur Paketleyici.', l: [['Ürünler sayfası', 'urunler.html'], ['İşletme araçları', 'isletmeler.html'], ['Paneli aç', 'panel.html#ozet']] },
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
    { id: 'pazaryeri', k: ['hepsiburada', 'pazaryeri', 'pazaryerleri', 'hangi pazaryeri', 'trendyol'], a: 'Şu an panelde Trendyol bağlantısı çalışıyor. Hepsiburada bağlantısı yakında geliyor. Başka pazaryerleri için henüz bir tarih yok.', l: [['Ürünler', 'urunler.html']] },
    { id: 'ortak', k: ['ortaklik', 'resmi', 'trendyol un mu', 'trendyol ortagi', 'bagimsiz'], a: 'Calfa bağımsız bir yazılımdır, pazaryerleriyle ortaklığı yoktur. Pazaryerlerinin satıcılara sunduğu resmî API\'leri kullanır.', l: [['Veri güvenliği', 'guvenlik.html']] },
    { id: 'onay', k: ['onay', 'otomatik cevap', 'kendi kendine', 'onaysiz', 'yanlis cevap', 'hata yaparsa', 'otomatik mod'], a: 'Varsayılan modda Calfa sadece taslak hazırlar, sen onaylarsın. Bilgi ilanında ya da onaylı SSS\'inde yoksa cevabı sana bırakır. Otomatik modu açarsan yalnızca emin olduğu cevapları gönderir; fiyat değişiklikleri ise her zaman senin onayını ister.', l: [['Soru-cevap AI\'ı', 'soru-cevap.html']] },
    // Ürün sayfaları
    { id: 'soru', k: ['soru cevap', 'musteri sorusu', 'sorulara cevap', '=soru', 'sorular', 'sorusu', 'cevap taslagi', '12 saat', 'sss'], a: 'Soru-cevap AI\'ı, gelen müşteri sorusuna ilanındaki bilgiyle ve onayladığın SSS\'lerle cevap taslağı hazırlar. Sen okursun, düzeltirsin, onaylarsın. Panelde gerçek verinle çalışıyor.\n• Varsayılan onaylı mod: hiçbir cevap sen onaylamadan gitmez. Basit sorular için otomatik mod açılabilir.\n• Taslağı ilandan, beden tablosundan ve SSS\'lerinden yazar, kaynağını yanına koyar. Bilgiler çelişiyorsa yazmaz, soruyu sana bırakır.\n• Göndermeden önce yasaklı ifadeleri (telefon, link, başka platform) ve 10–2.000 karakter sınırını kontrol eder.\nPaketlerde: Başlangıç ayda 300, Pro 1.500, İşletme 5.000 soru taslağı.', l: [['Soru-cevap AI\'ı', 'soru-cevap.html'], ['Panelde sorular', 'panel.html#sorular']] },
    { id: 'kar', k: ['kar hesabi', '=kar', 'karim', 'kari', 'karli', 'karlilik', 'net kar', 'kazanc', 'ne kazaniyorum', 'komisyon', 'maliyet', 'kdv', 'zarar', 'basabas'], a: 'Kâr hesabı her satıştan komisyon, kargo, KDV ve maliyet sonrası gerçekte ne kaldığını gösterir; başabaş fiyatını ve hedef marj için gereken fiyatı da verir. Panelde ürünlerine maliyet girersen bütün ürünlerin kârını görürsün.\nNasıl: ürününü maliyeti ve kargo ücretiyle bir kez kaydedersin, satışlar API\'den otomatik gelir. Ekranda ürün maliyeti, komisyon, kargo, iade/reklam ve KDV\'nin cirodaki payı ayrı ayrı görünür; ürün bazında hangisinin kâr, hangisinin zarar ettirdiğini görürsün. Bütün paketlerde var.', l: [['Kâr hesabı', 'kar-hesabi.html'], ['Panelde kâr hesabı', 'panel.html#kar'], ['Ürünler ve maliyet', 'panel.html#urunler']] },
    { id: 'kampanya', k: ['kampanya hesaplayici', 'kampanya', 'indirim daveti', 'kampanyaya katil', 'efsane cuma', 'kasim indirim'], a: 'Kampanya hesaplayıcı, bir kampanya davetine katılmadan önce indirimli fiyatta ve komisyonla kârının ne olacağını gösterir.\nDavetin indirim oranını, süresini ve komisyon değişikliğini okur; indirimden sonra birim kârı ve zarar etmemek için gereken satış adedini (başa baş) hesaplar. Öneri üç türlüdür: katıl, şu fiyatla katıl ya da katılma. Calfa kampanyaya kendisi katılmaz, kararı sen verirsin. Bütün paketlerde var. Panelde Bütün ürünlerde dene bölümüyle bir indirim oranında hangi ürünlerin kârlı kalacağını ve her üründe en fazla ne kadar indirim yapabileceğini tek tabloda görürsün.', l: [['Kampanya hesaplayıcı', 'kampanya-hesaplayici.html'], ['Panelde aç', 'panel.html#kampanya']] },
    { id: 'buybox', k: ['buybox', 'fiyat alarmi', 'alarm', 'rakip fiyat', 'buy box', 'kutuyu kaybettim'], a: 'Fiyat ve buybox alarmı, satıştaki ürünlerinde buybox sıranı ve buybox fiyatını takip eder, kaybettiğinde uyarır. Taban fiyatını belirlersin; Calfa o fiyatın altına hiçbir zaman öneri göndermez ve fiyat değişikliği senin onayınla gider.\nÖnerdiği fiyatta komisyon, kargo ve KDV sonrası net kârını gösterir; kampanyaya bağlı geçici rakip indirimlerini ayırt eder. Rakip senin alt sınırının altına inerse takip etmez, sana sorar. Uyguladığın fiyatı 8 saniye içinde geri alabilirsin. Pro ve İşletme paketlerinde var. Birden fazla üründe buybox\'ı geri alabiliyorsan Hepsini uygula düğmesiyle tek seferde gönderebilirsin.', l: [['Fiyat alarmı', 'fiyat-alarmi.html'], ['Panelde aç', 'panel.html#fiyat']] },
    { id: 'toplu', k: ['toplu duzenleme', 'toplu', 'toplu fiyat', 'toplu stok', 'hepsini degistir', 'yuzlerce ilan'], a: 'Toplu düzenleme ile seçtiğin ürünlerin fiyatını yüzdeyle ya da tutarla değiştirir, stoğu topluca güncellersin. Göndermeden önce yeni kârı önizlersin; tek seferde %50\'den büyük değişiklik ve taban fiyat altı kabul edilmez.\nÜrünleri kategori, marka, etiket ya da stok durumuna göre filtreler; fiyat, stok ya da başlık değişikliğini hepsine birden uygularsın. Her değişikliği göndermeden önce listede görürsün. Pro ve İşletme paketlerinde var. Zararda olanlar, marjı düşük olanlar, stokta olmayanlar gibi hazır filtreler ve CSV indirme var.', l: [['Toplu düzenleme', 'toplu-duzenleme.html'], ['Panelde aç', 'panel.html#toplu']] },
    { id: 'stok', k: ['stok tahmini', 'stok', 'tukenme', 'bitecek', 'siparis ver', 'tedarik', 'envanter'], a: 'Stok tahmini son satışlarına bakarak her ürünün kaç gün yeteceğini hesaplar. Tedarik süreni girersen ne zaman ve kaç adet sipariş vermen gerektiğini söyler, sipariş listesini CSV olarak indirirsin.\nİki pazaryerindeki günlük satış hızına bakar; sezon ve kampanya etkisini hesaba katar, stok bitmeden sipariş vermen gereken günü bildirir. Pro ve İşletme paketlerinde var.', l: [['Stok tahmini', 'stok-tahmini.html'], ['Panelde aç', 'panel.html#stok']] },
    { id: 'rapor', k: ['haftalik rapor', 'rapor', 'ozet', 'pdf', 'yazdir'], a: 'Haftalık rapor mağazanın satış, kâr, iade ve soru özetini tek sayfada verir; panelden yazdırabilir ya da PDF olarak kaydedebilirsin. Pazartesi e-postası olarak gönderilmesi yakında.\nRaporda ciro, net kâr, satış adedi, buybox, mağaza puanı, cevap süresi, en çok ve en az satan ürünler ve bu hafta yapılacak en önemli iş yer alır. Raporun başında o haftanın en önemli tek işi yazar.', l: [['Haftalık rapor', 'haftalik-rapor.html'], ['Panelde aç', 'panel.html#rapor']] },
    { id: 'satis', k: ['satislar', 'satis', 'ciro', 'siparisler', 'gelir', 'muhasebe dosyasi', 'csv', 'excel'], a: 'Panelde Satışlar ve kâr ekranı son 7, 14 ve 30 günün cirosunu, siparişlerini ve gerçek kârını gösterir. Muhasebecin için CSV dosyası (Excel\'de açılır) indirebilirsin.', l: [['Satışlar ve kâr', 'panel.html#satislar'], ['Muhasebe ve e-fatura', 'muhasebe-e-fatura.html']] },
    { id: 'hakedis', k: ['hakedis kontrolu', 'hakedis kontrol', 'fazla kesinti', 'eksik odeme', 'komisyon fazla kesildi', 'cari hesap ekstresi', 'ekstre', 'odeme ne zaman', 'yaklasan odeme', 'itiraz listesi', 'kesinti faturasi'], a: 'Hakediş kontrolü, Trendyol\'un cari hesap ekstresindeki son 30 günü siparişlerinle karşılaştırır:\n• Siparişte görünen komisyon oranı ile kesilen oran farklıysa ya da komisyon tutarı oranla tutmuyorsa listeler.\n• Teslim edildiği hâlde ekstrede satış kaydı görünmeyen siparişleri ve iadede geri gelmeyen komisyonu gösterir.\n• Yaklaşan ödemeleri tarih tarih, kesinti faturalarını (kargo, hizmet bedeli) kalem kalem verir.\nFarkları CSV itiraz listesi olarak indirip Trendyol satıcı destekte itiraz açabilirsin. Kesin tutar Trendyol cari hesap ekstresindedir.', l: [['Hakediş kontrolü', 'panel.html#hakedis']] },
    { id: 'efatura', k: ['e fatura', 'efatura', 'fatura', 'muhasebe', 'e arsiv', 'muhasebeci'], a: 'Panelin Muhasebe sayfası KDV oranlarına göre matrah ve KDV özetini, Trendyol komisyon ve kesinti faturalarını, net hakedişi ve tahmini ödenecek KDV farkını gösterir. Satış listesi, komisyon listesi ve KDV özeti CSV olarak iner.\nCalfa fatura kesmez: e-fatura ya da e-arşiv için bir özel entegratör (genelde ücretli) ya da GİB e-Arşiv portalı gerekir. Satış listesi fatura için gereken bilgileri içerir; entegratörüne ya da muhasebecine verirsin.', l: [['Muhasebe', 'panel.html#muhasebe'], ['Muhasebe ve e-fatura', 'muhasebe-e-fatura.html']] },
    { id: 'iade', k: ['iade', 'kargo', 'iade nedeni', 'geciken', 'kargo iade', 'iade orani', 'claim'], a: 'Kargo ve iade ekranı son 30 günün iadelerini, nedenlerini ve ürün bazında iade oranını gösterir. Tek tıkla yapay zekâ analizi iadelerin ortak nedenini bulur ve ilanında neyi düzeltmen gerektiğini söyler.\nPlanlanan kargo asistanı ayrıca kargoya verilmemiş siparişleri kalan saatle, teslimi gecikenleri ve açık iade taleplerini tek listede toplar; süresi en az kalanı üste koyar ve müşteriye gidecek mesajı hazırlar (sen onaylamadan gitmez). Ürün bazında iade oranı tablosu en çok iade alan ürünü gösterir.', l: [['Kargo ve iade', 'kargo-iade.html'], ['Panelde aç', 'panel.html#iade']] },
    { id: 'yorum', k: ['yorum', 'yorum analizi', 'kotu yorum', 'degerlendirme', 'puan yorum'], a: 'Panelin Yorum ve iade analizi sayfasında ürün yorumlarını yapıştırırsın (Trendyol yorumları API\'de paylaşmıyor); Calfa şikâyetleri kalıp, kumaş, renk, paketleme, kargo gibi temalara ayırır, her biri için ilan, beden tablosu, görsel ya da ambalaj düzeltmesi önerir. Ürün seçersen son 30 günün iade nedenleri de analize girer. Olumsuz yoruma örnek cevap da yazar. Calfa yorum yazmaz, yorum satın almaz.', l: [['Yorum analizi', 'panel.html#yorum'], ['Kargo ve iade', 'panel.html#iade']] },
    { id: 'ilan', k: ['ilan yazari', 'ilan', 'baslik', 'aciklama', 'urun aciklamasi', 'seo', 'listeleme'], a: 'İlan yazarı mevcut ilanını okur, arama yapan müşterinin göreceği daha iyi bir başlık ve açıklama yazar. İlanda olmayan bilgiyi uydurmaz; eksikleri ayrıca listeler.\nKontrol ettiği kurallar: başlıkta marka, ürün tipi ve önemli özellik başta; "en ucuz", "en kaliteli" gibi kıyaslama yok; başlık ile kumaş, kalıp, renk gibi özellik alanları çelişmiyor. Eksik bakım ya da ölçü bilgisini ayrıca söyler. Bütün paketlerde var.', l: [['İlan yazarı', 'ilan-yazari.html'], ['Panelde aç', 'panel.html#ilan']] },
    { id: 'kelime', k: ['anahtar kelime', 'kelime', 'arama ifadesi', 'arama hacmi', 'etiket'], a: 'Panelin Anahtar kelime sayfasında bir ürün seçersin; Calfa alıcının arayacağı ifadeleri önem derecesi ve başlığa mı açıklamaya mı yazılacağıyla önerir, hangilerinin ilanında zaten geçtiğini işaretler. Ücretsiz hızlı kontrol başlık uzunluğunu, tekrar eden kelimeyi ve yasaklı ifadeleri de gösterir. Trendyol arama hacmini paylaşmadığı için önem derecesi tahmindir; başka markanın adını önermez.', l: [['Anahtar kelime', 'panel.html#kelime'], ['İlan yazarı', 'panel.html#ilan']] },
    { id: 'ihracat', k: ['e ihracat', 'ihracat', 'ceviri', 'yurt disi', 'ingilizce', 'almanca', 'arapca', 'rusca', 'tercume'], a: 'E-ihracat aracı ilanını İngilizce, Almanca, Arapça, Azerbaycan Türkçesi, Rusça ve Rumence\'ye çevirir; hedef pazarda dikkat etmen gerekenleri not eder.\nAynı sayfada yurt dışı satış fiyatını güncel TCMB kuru, uluslararası kargo, komisyon ve hedef marjla hesaplarsın (USD, EUR, GBP, SAR, RON, RUB); TR/AB, UK ve ABD beden dönüşüm tablosu da var. Paketlerde: Pro 1 dil, İşletme 2 dil.', l: [['E-ihracat', 'e-ihracat.html'], ['Panelde aç', 'panel.html#ihracat']] },
    { id: 'takvim', k: ['sezon takvimi', 'sezon', 'takvim', 'ozel gun', 'anneler gunu', 'black friday', 'okula donus', 'bayram', 'yilbasi'], a: 'Sezon takvimi önemli satış dönemlerini (yılbaşı, sevgililer günü, anneler günü, okula dönüş, Kasım indirimleri gibi) gösterir ve haftalar önceden hazırlanman için hatırlatır.\nHer dönemden 3–6 hafta önce hazırlık listesi verir; son satış hızına göre ne kadar stok hazırlaman gerektiğini önerir; dönem için hatırlatma kurarsan zamanı gelince bildirim gelir. Bütün paketlerde var.', l: [['Sezon takvimi', 'sezon-takvimi.html'], ['Panelde aç', 'panel.html#takvim']] },
    { id: 'kural', k: ['otomatik kurallar', 'kural', 'kurallar', 'uyari', 'bildirim kur', 'otomasyon'], a: 'Otomatik kurallar düşük stok, buybox kaybı, zararına satış, iade artışı ve uzun bekleyen soru için uyarı üretir. Uyarılar Özet ekranında toplanır; Bildirimler sayfasından açarsan panel kapalıyken de telefonuna anlık bildirim gelir.\nİstersen "Buybox\'ı otomatik geri al" kuralını açabilirsin: buybox başkasına geçince fiyatın buybox fiyatının biraz altına kendiliğinden iner. Taban fiyatın, en az birim kârın ve tek seferde en fazla indirim sınırın aşılmaz; maliyeti girilmemiş ürünlere dokunmaz, fiyatı asla yükseltmez. Bu kuralı yalnızca mağaza sahibi açabilir; varsayılan kapalıdır.', l: [['Otomatik kurallar', 'panel.html#kurallar'], ['Bildirimler', 'panel.html#bildirim']] },
    { id: 'saglik', k: ['magaza puani', 'magaza sagligi', 'puan', 'saglik puani', 'performans'], a: 'Panelde iki ölçüm var. Özet ekranındaki mağaza sağlığı soru, iade, stok, buybox ve kâr görünürlüğüne bakar. Mağaza puanı koçu ise puanı etkileyen davranışları son 30 günün verinden ölçer: 1 ve 12 saat içinde cevaplanan soru oranı, 48 saati geçen kargolanmamış paketler, tedarik edememe ve iptal, kusurlu ya da yanlış ürün iadeleri; sonra en çok kaybettiren işi en üste koyar. Trendyol\'un resmî mağaza puanı API\'de paylaşılmıyor.', l: [['Mağaza puanı koçu', 'panel.html#puan'], ['Özet', 'panel.html#ozet']] },
    { id: 'rakip', k: ['rakip takibi', 'rakip', 'rakipler', 'rakip magaza'], a: 'Panelin Rakip takibi sayfası ürünlerindeki en iyi rakip fiyatının ve buybox sıranın son 30 günlük hareketini gösterir: 7 günde kim fiyat kırdı, buybox kaç kez el değiştirdi, fiyat aralığı. Calfa buybox\'ı saatte bir kontrol eder. Trendyol rakip mağazanın adını API\'de paylaşmadığı için mağaza bazında takip yok.', l: [['Rakip takibi', 'panel.html#rakip'], ['Fiyat alarmı', 'panel.html#fiyat']] },
    { id: 'sor', k: ['calfaya sor', 'calfa ya sor', 'asistana sor', 'magazam hakkinda soru'], a: 'Calfa\'ya sor ekranında mağazan hakkında soru yazarsın ("en çok zarar eden ürünüm hangisi?" gibi); cevap senin ürün ve kâr verinden gelir.\nCevabın altında kullandığı rakamlar ve ilgili ekran yazar; veri yoksa rakam uydurmaz, "bilmiyorum" der. Paketlerde: Başlangıç ayda 50, Pro 500 soru, İşletme sınırsız.', l: [['Calfa\'ya sor', 'calfaya-sor.html'], ['Panelde aç', 'panel.html#sor']] },
    { id: 'mobil', k: ['mobil', 'uygulama', 'telefon', 'android', 'ios', 'iphone', '=app', 'ana ekrana ekle'], a: 'Ayrı bir uygulama indirmen gerekmiyor: paneli telefonunda açıp tarayıcı menüsünden "Ana ekrana ekle" dersen uygulama gibi tam ekran çalışır. Panelde Telefona kur sayfası adımları gösterir; Android\'de tek tuşla kurulur. Bildirimler sayfasından "Bu cihazda aç" dersen yeni soru ve uyarılar uygulama kapalıyken de telefonuna gelir (iPhone\'da önce ana ekrana ekle; iOS 16.4 ve üstü).', l: [['Telefona kur', 'panel.html#mobil'], ['Bildirimler', 'panel.html#bildirim']] },
    { id: 'whatsapp', k: ['whatsapp', 'telegram', 'sms', 'bildirim', 'e posta bildirimi'], a: 'Panelin Bildirimler sayfasından "Bu cihazda aç" dersen yeni müşteri sorusu, kural uyarısı ve otomatik fiyat değişiklikleri panel kapalıyken de telefonuna ya da bilgisayarına anlık bildirim olarak gelir. Sessiz saat seçebilir, pazartesi sabahı haftalık özet alabilirsin. Günlük özeti (sipariş, ciro, kargolanacak paket, bekleyen soru, düşük stok) tek dokunuşla WhatsApp\'tan istediğin kişiye gönderebilirsin.\nKendiliğinden giden WhatsApp mesajı Meta\'nın ücretli API\'sini gerektirdiği için onun yerine ücretsiz anlık bildirim kullanılıyor.', l: [['Bildirimler', 'panel.html#bildirim'], ['Otomatik kurallar', 'panel.html#kurallar']] },
    { id: 'studyo', k: ['studyo', 'gorsel', 'fotograf', 'resim', 'arka plan', 'beyaz fon', 'urun fotografi', 'cekim'], a: 'Panelin Stüdyo sayfası ürün fotoğrafını tarayıcında düzenler, fotoğraf bilgisayarından çıkmaz: düz zeminli fotoğrafta arka planı beyaza çevirir, ürünü 1200 × 1800 (Trendyol önerisi), kare ya da 4:5 ölçüye ortalar; stüdyo zemini ya da renkli zemin, gölge, ölçü okları (cm) ve alt yazı ekler, parlaklık ve kontrast ayarlar. Birden fazla fotoğrafı aynı ayarla işleyip JPG indirirsin.\nTrendyol ana görselde beyaz zemin ister; yazı ve indirim etiketini ana görselde kullanma. Arka plan olarak "AI sahne" seçersen yapay zekâ salon, mutfak, plaj, ahşap masa gibi bir sahne üretir, ürünün kendi fotoğrafını gölgesiyle o sahneye yerleştirir; günde 10 sahne hakkın var. Sahneli görselleri ikinci ve sonraki görsellerde kullan.', l: [['Stüdyo', 'panel.html#studyo'], ['Stüdyo video', 'panel.html#video']] },
    { id: 'studyovideo', k: ['studyo video', '=video', 'videosu', 'story', 'reels', 'kisa video'], a: 'Panelin Stüdyo video sayfası 2-8 ürün fotoğrafından yavaş yakınlaşan, geçişli kısa video hazırlar: dikey 9:16, kare ya da 4:5, üst ve alt yazıyla. Video tarayıcında kaydedilir; tarayıcın destekliyorsa MP4, değilse WebM iner. Ses ve müzik eklenmez. Stüdyo\'da düzenlediğin fotoğrafları doğrudan kullanabilirsin.', l: [['Stüdyo video', 'panel.html#video'], ['Stüdyo', 'panel.html#studyo']] },
    { id: 'reklam', k: ['reklam', 'reklam yoneticisi', 'reklam butcesi', 'acos', 'roas'], a: 'Panelin Reklam yöneticisi sayfasına Trendyol reklam raporundaki harcama ve ciroyu elle girer ya da CSV yüklersin (Trendyol reklam verisini API\'de paylaşmıyor). Calfa her satır için ROAS\'ı, ürünün maliyet ve komisyonuna göre başabaş ROAS\'ı ve reklam sonrası net kârı hesaplar; kıs, daralt ya da artır önerir. Bütçe değişikliğini sen Trendyol panelinden yaparsın.', l: [['Reklam yöneticisi', 'panel.html#reklam']] },
    { id: 'pazar', k: ['pazar arastirmasi', 'arastirma', 'ne satsam', 'urun bulma', 'trend urun', 'nis'], a: 'Panelin Pazar araştırması sayfasında rakip fiyatlarını yapıştırırsın (Trendyol ve Hepsiburada arama kısayolları var); Calfa ortanca fiyatı, normal aralığı ve aykırı fiyatları (set, hatalı fiyat) bulur, hızlı satış, dengeli ya da marj hedefine göre fiyat önerir ve ürününü seçtiysen her fiyattaki birim kârı ve başabaşı gösterir. Siteleri otomatik taramaz.', l: [['Pazar araştırması', 'panel.html#arastirma'], ['Kampanya hesaplayıcı', 'panel.html#kampanya']] },
    { id: 'ekip', k: ['=ekip', 'calisan', 'yetki', 'kullanici ekle', 'personel', 'birden fazla kisi'], a: 'Panelin Ekip ve yetkiler sayfasında mağaza sahibi bir kişiyi e-postasıyla ekler. Yönetici soruları cevaplar, fiyat ve maliyet düzenler, kuralları ve reklam verisini yönetir; izleyici her şeyi görür, hiçbir şeyi değiştiremez. API bilgileri ve ekip yönetimi yalnızca sahipte kalır. Kişi aynı e-postayla kaydolup adresini doğrulayınca mağaza panelinde görünür; Calfa davet e-postası göndermez, adresi sen iletirsin.', l: [['Ekip ve yetkiler', 'panel.html#ekip']] },
    // Panel nasıl yapılır
    { id: 'guncelle', k: ['trendyoldan guncelle', 'trendyol dan guncelle', 'guncelle', 'calismiyor', 'hata aliyorum', 'senkron', 'veriler gelmiyor', 'urunlerim gorunmuyor', 'yenile', 'veri yok'], a: 'Panelde Özet ekranındaki "Trendyol\'dan güncelle" düğmesi ürünleri, son 30 günün siparişlerini, iadeleri ve buybox durumunu çeker. Ayrıca her birkaç dakikada otomatik güncellenir. Hiç veri yoksa önce Mağaza ve bağlantı ekranında API bilgilerini kontrol et.', l: [['Özet', 'panel.html#ozet'], ['Mağaza ve bağlantı', 'panel.html#magaza']] },
    { id: 'maliyetgir', k: ['maliyet gir', 'maliyet nasil', 'alis fiyati', 'kargo ucreti gir', 'urun maliyeti'], a: 'Panelde Ürünler ve maliyet ekranında her ürünün alış maliyetini, kargo ve diğer giderini yazarsın. Bu bilgiler sadece sende kalır ve kâr hesaplarının tamamı bunlara göre yapılır.', l: [['Ürünler ve maliyet', 'panel.html#urunler']] },
    { id: 'fiyatdegis', k: ['fiyatimi', 'fiyatlarimi', 'degistir', 'fiyat degistir', 'fiyat guncelle', 'fiyat gonder', 'stok guncelle', 'fiyati dusur'], a: 'Fiyatı tek tek Fiyat alarmı ekranından, topluca Toplu düzenleme ekranından değiştirirsin. Her değişiklik önce önizlenir, onaylarsan Trendyol\'a gönderilir ve sonucu ekranda görünür. Aynı değişikliği 15 dakika içinde tekrar göndermek Trendyol tarafından engellenir.', l: [['Fiyat alarmı', 'panel.html#fiyat'], ['Toplu düzenleme', 'panel.html#toplu']] },
    { id: 'panel', k: ['panel', 'dashboard', 'yonetim paneli', 'kontrol paneli'], a: 'Gerçek mağaza verinle çalışan panel giriş yaptıktan sonra açılır. Kayıt olmadan bakmak istersen örnek panel var.', l: [['Panele git', 'panel.html'], ['Örnek panel', 'dashboard.html#demo']] },
    { id: 'iletisim', k: ['iletisim', 'destek', 'yardim', 'musteri hizmetleri', 'telefon numarasi', '=mail', 'ulasmak', 'canli destek', 'insan', 'sorun', 'problem', 'sikayet'], a: 'Ben Calfa Yardım Asistanı, otomatik bir yardımcıyım. Bir insanla konuşmak istersen pilot başvuru formunu doldurabilirsin, ekip seninle iletişime geçer. Destek kanalları pakete göre değişir: Başlangıç e-posta, Pro e-posta ve WhatsApp, İşletme öncelikli destek.', l: [['Pilot başvurusu', 'pilot.html'], ['Paketler', 'fiyatlar.html']] },
    { id: 'kim', k: ['kimsin', 'sen kimsin', 'adin ne', 'bot musun', 'yapay zeka misin', 'robot musun', 'insan misin'], a: 'Ben Calfa Yardım Asistanı. Bir yapay zekâ değilim; Calfa\'nın sitesi, ürünleri ve paneli hakkında bana öğretilen bilgilerle cevap veriyorum. Bilmediğim bir şey sorarsan seni doğru sayfaya yönlendirmeye çalışırım.' },
    // Gündelik
    // ---------- Pazaryeri bilgisi (Trendyol, Hepsiburada, mevzuat). Kaynak: satıcı rehberleri ve resmî duyurular, Aralık 2026.
    // src: 1 olan cevapların sonuna "kurallar değişebilir" notu eklenir. Kesin oranlar her zaman satıcı panelindedir.
    { id: 'pk_genel', src: 1, k: ['trendyol kurallari', 'hepsiburada kurallari', 'pazaryeri kurallari', 'satici kurallari', 'pazaryeri kurali', 'kurallari neler', 'nelere dikkat', 'satici olarak dikkat', 'yeni satici'], a: 'Pazaryerinde en çok dikkat edilmesi gereken konular:\n• Kargoya zamanında vermek (Trendyol\'da ürünün termin süresi, Hepsiburada\'da çoğu üründe 0–1 gün).\n• Soruları hızlı ve kurallara uygun cevaplamak.\n• Stokta olmayan ürünü satıp iptal etmemek (en ağır puan kaybı).\n• Orijinal ürün satmak, başka platforma ya da telefona yönlendirmemek.\n• İndirimde "son 30 günün en düşük fiyatı" kuralına uymak.\n• 14 günlük cayma hakkına ve iade kargosunun satıcıya ait olmasına hazırlıklı olmak.\nBunların her birini ayrıca sorabilirsin: komisyon, hakediş, kargo, soru kuralları, mağaza puanı, ceza puanı, iade, görsel kuralları, e-fatura.', l: [['Mağaza puanı koçu', 'magaza-puani.html'], ['Soru-cevap', 'soru-cevap.html']] },
    { id: 'pk_komisyon', src: 1, k: ['komisyon', 'komisyon orani', 'komisyon oranlari', 'trendyol komisyon', 'hepsiburada komisyon', 'kac komisyon', 'komisyon ne kadar', 'kesinti orani'], a: 'Komisyon kategoriye göre değişir ve satış gerçekleşince hakedişten kesilir; üzerine %20 KDV eklenir.\n• Trendyol (2026 rehber aralıkları): cep telefonu %5–6, bilgisayar %7–10, beyaz eşya %9–11, kozmetik %17–20, ev tekstili ve mobilya %20–22, giyim-ayakkabı-çanta %21,5–22,5, takı %22–23.\n• Hepsiburada: elektronik ve süpermarket yaklaşık %12, ev ve yaşam %15, giyim ve aksesuar %18, ayakkabı yaklaşık %19,5, parfüm %17.\nSenin ürününe uygulanan kesin oran Trendyol\'da Satıcı Paneli > Anlaşma Bilgileri\'nde, Hepsiburada\'da satıcı merkezinde yazar. Calfa\'nın Kâr hesabı komisyonu ürün bazında düşerek gerçek kârını gösterir.', l: [['Kâr hesabı', 'kar-hesabi.html'], ['Kampanya hesaplayıcı', 'kampanya-hesaplayici.html']] },
    { id: 'pk_hakedis', src: 1, k: ['hakedis', 'hakedisim', 'odeme gunu', 'para ne zaman yatar', 'ne zaman odeme', 'hakedis ne zaman', 'vade', 'odeme vadesi', 'parami ne zaman'], a: 'Hakediş, satış tutarından komisyon, kargo, hizmet bedeli, stopaj, iadeler ve reklam harcamaları düşüldükten sonra kalan paradır.\n• Trendyol hakedişi haftada iki gün yatırır (2026 sonunda gözlenen: pazartesi ve perşembe); resmî tatilde sonraki iş gününe kayar. Vade, sipariş teslim edildikten sonra başlar.\n• Hepsiburada ödeme takvimini satıcı merkezinde yayınlar.\nHakediş ürün maliyetini düşmez; net kâr için maliyetini ayrıca çıkarmak gerekir.', l: [['Kâr hesabı', 'kar-hesabi.html'], ['Satışlar ve kâr', 'panel.html#satislar']] },
    { id: 'pk_kesinti', src: 1, k: ['hizmet bedeli', 'platform hizmet bedeli', 'stopaj', 'e ticaret stopaji', 'kesintiler', 'neler kesiliyor', 'gizli maliyet'], a: 'Komisyon dışındaki başlıca kesintiler:\n• Platform hizmet bedeli: Trendyol\'da başarılı gönderi başına sabit ücret (2026\'da 10,99 TL + KDV; aynı gün kargolayanlara daha düşük). Hepsiburada\'da barem dışında kalan gönderilerde 10,5 TL + KDV.\n• Kargo ücreti: desiye ya da barem tarifesine göre, satıcıya ait.\n• E-ticaret stopajı: 1 Ocak 2025\'ten beri KDV hariç satış tutarının %1\'i kesilir ve vergiden mahsup edilebilir.\n• Reklam ve kampanya katılım bedelleri.\nKâr hesabı bu kalemleri tek tek düşer.', l: [['Kâr hesabı', 'kar-hesabi.html']] },
    { id: 'pk_termin', src: 1, k: ['kargoya kac gunde', 'kac gunde kargo', 'kargoya vermeliyim', 'kargoya ne zaman', 'kac gun icinde kargo', 'kargoya verme suresi', 'termin', 'termin suresi', 'kargo suresi', 'kac gunde kargo', 'gec kargo', 'kargo gecikmesi', 'zamaninda kargo', 'kargoya teslim'], a: 'Kargoya verme süresi puanı en çok etkileyen kurallardan biridir.\n• Trendyol: Her ürünün bir termin süresi vardır, sipariş bu süre içinde kargoya verilmelidir. Zamanında kargolama oranının %95 ve üzerinde olması beklenir; altına düşünce ceza puanı ve görünürlük kaybı olabilir.\n• Hepsiburada: Standart ürünlerde 0 ya da 1 gün. Son 7 günde gecikme oranı %10\'u aşarsa sistem süreyi uzatır ve barem desteği kaybedilir. Mobilya, yatak, halı, perde gibi kategorilerde daha uzun süreler tanımlıdır.\nStok tahmini ve otomatik kurallar geç kalma riskini önceden gösterir.', l: [['Stok tahmini', 'stok-tahmini.html'], ['Otomatik kurallar', 'otomatik-kurallar.html']] },
    { id: 'pk_kargo', src: 1, k: ['kargo ucreti', 'kargo fiyati', 'desi', 'desi hesabi', 'barem', 'barem destegi', 'kargo bedeli', 'trendyol express', 'hepsijet', 'kargo firmasi'], a: 'Kargo ücretini satıcı öder, hakedişten düşülür.\n• Desi = en × boy × yükseklik (cm) / 3000. Gerçek ağırlık daha büyükse o esas alınır.\n• Trendyol barem desteği: 350 TL altı ve 10 desiye kadar paketlerde anlaşmalı kargoyla sabit, indirimli ücret (Trendyol Express ve PTT; 1 gün terminde daha ucuz).\n• Hepsiburada barem: HepsiJET ya da Sürat Kargo, 0–1 gün kargoya verme ve son 7 günde en az %90 zamanında teslim şartıyla otomatik uygulanır; 0–199,99 TL ve 200–399,99 TL için sabit ücretler var.\nGüncel tutarlar panelde ilan edilir; Kâr hesabı kargo ücretini ürün bazında hesaba katar.', l: [['Kâr hesabı', 'kar-hesabi.html'], ['Kargo ve iade', 'kargo-iade.html']] },
    { id: 'pk_hizli', src: 1, k: ['bugun kargoda', 'yarin kapinda', 'hizli teslimat', 'ayni gun kargo', 'hizli kargo etiketi'], a: '• Trendyol "Bugün Kargoda": Siparişi aynı gün kargoya veren satıcılar etiket alır, daha düşük hizmet bedeli öder ve listede öne çıkar.\n• Hepsiburada "Yarın Kapında": 0 gün kargoya verme, en fazla 40 desi ve haftalık en az %95 performans ister.\nHızlı teslimat etiketi buybox ve dönüşüm oranını belirgin şekilde artırır.', l: [['Fiyat ve buybox alarmı', 'fiyat-alarmi.html']] },
    { id: 'pk_soru', src: 1, k: ['soru kurallari', 'soru cevap kurallari', 'soruya kac saatte', 'soru cevaplama suresi', 'cevap suresi', 'musteri sorusu kurali', 'soru reddedildi', 'cevabim reddedildi', 'cevapta ne yazilmaz'], a: 'Müşteri sorusu kuralları (Trendyol):\n• Sorular mesai saatlerinde (08.00–20.00) 12 saat içinde cevaplanmalı; gece saatleri süreye sayılmaz.\n• Cevapta telefon, WhatsApp, e-posta, sosyal medya adı, kendi siten ya da başka pazaryeri linki olamaz.\n• Geçiştirici, bilgi içermeyen cevaplar ve sayfada olmayan indirim sözleri reddedilir. Küfür ve hakaret yasaktır.\n• Cevaplar moderasyondan geçer; yayınlanan cevap çoğu zaman düzenlenemez.\n• Süresi geçen ya da çok sayıda cevapsız soru puanı düşürür.\nHepsiburada\'da da hızlı ve kurallara uygun cevap satıcı performansını etkiler. Calfa\'nın soru-cevap aracı cevabı ilanındaki bilgiden hazırlar ve iletişim bilgisi, link gibi yasaklı ifadeleri göndermeden önce yakalar.', l: [['Soru-cevap', 'soru-cevap.html'], ['Panelde aç', 'panel.html#sorular']] },
    { id: 'pk_puan', src: 1, k: ['satici puani', 'trendyol magaza puani', 'magaza puani nasil', 'puan nasil hesaplanir', 'puanim dustu', 'puan nasil yukselir', 'puanimi yukselt', 'magaza puani', 'performans puani'], a: 'Trendyol satıcı puanı (10 üzerinden) son 1–3 ayın performansına bakar:\n• Müşteri tarafı: ürün ve satıcı yorumları, şikâyet oranı, soru cevaplama süresi, iade taleplerine yanıt süresi.\n• Operasyon tarafı: tedarik edememe (stok yüzünden iptal) oranı, eksik/kusurlu/yanlış ürün iadesi oranı, kargoya teslim süresi ve zamanında teslim oranı, ihtilaflı iadeler, ihlal puanı.\n• Puan genelde haftada bir (salı akşamı hesaplanıp çarşamba) güncellenir. Yeni mağazada puan için en az 5 teslim edilmiş sipariş ve ilk siparişten sonra 15 gün gerekir.\nPuan buybox, arama sırası ve kampanyalara katılımı etkiler. Hızlı kazanç: stok kaynaklı iptali sıfırla, aynı gün kargola, soruları saatler içinde cevapla.', l: [['Mağaza puanı koçu', 'magaza-puani.html'], ['Özet', 'panel.html#ozet']] },
    { id: 'pk_ceza', src: 1, k: ['ceza puani', 'ihlal puani', 'ceza', 'ihlal', 'magaza kapatildi', 'askiya alindi', 'hesabim kapandi', 'yaptirim'], a: 'Trendyol ihlal puanlarından örnekler:\n• 48 puan: orijinal olmayan ürün, yasa dışı ürün listeleme, müşteriyi ya da platformu zarara uğratma. 48 puana ulaşmak mağazanın askıya alınmasına yeter.\n• 16 puan: sağlık riski taşıyan ürün listeleme.\n• 4 puan: müşteriyi başka platforma yönlendirme.\n• 2 puan: içerik kalitesine aykırılık.\nCeza öncesi itiraz hakkı tanınır (soru-cevap ihlallerinde 3 iş günü). Hepsiburada da benzer şekilde sahte ürün, geç kargo ve kural dışı iletişimi yaptırıma bağlar.', l: [['Mağaza puanı koçu', 'magaza-puani.html']] },
    { id: 'pk_iptal', src: 1, k: ['tedarik edememe', 'yok satma', 'siparisi iptal', 'iptal etmek', 'stok yok iptal', 'iptal orani', 'siparis iptali'], a: 'Stokta olmadığı için siparişi iptal etmek (tedarik edememe) satıcı puanını en çok düşüren hatadır. Müşteri ya da dolandırıcılık kaynaklı iptaller bu orana sayılmaz.\nÖnlemek için stoğu pazaryeriyle güncel tut, son birkaç adedi "satışa kapat" ya da güvenlik stoğu bırak. Calfa\'nın stok tahmini kaç gün içinde biteceğini önceden söyler.', l: [['Stok tahmini', 'stok-tahmini.html'], ['Otomatik kurallar', 'otomatik-kurallar.html']] },
    { id: 'pk_cayma', src: 1, k: ['iade kargo', 'kim oder', 'kargo ucretini kim', 'iade kargosu', 'cayma', 'cayma hakki', 'iade suresi', 'kac gun icinde iade', 'iade kurali', 'iade kurallari', 'iade kargo ucreti', 'iade parasi', 'iade edilemez', 'iade hakki'], a: 'Mesafeli satışta tüketici, ürünü teslim aldıktan sonra 14 gün içinde gerekçe göstermeden cayabilir.\n• 1 Ocak 2026\'dan itibaren cayma halinde iade kargo ücreti satıcıya aittir, tüketiciye yüklenemez.\n• Cep telefonu, akıllı saat, tablet ve bilgisayarda da cayma hakkı devam ediyor.\n• Satıcı, cayma bildiriminden sonra 14 gün içinde ödemeyi iade etmelidir.\n• Cayma hakkı olmayan başlıca ürünler: kişiye özel üretilenler, çabuk bozulanlar, ambalajı açılmış hijyen ve kozmetik ürünleri, kopyalanabilir dijital içerik.\nHepsiburada\'da iade edilen ürünün komisyonu genelde geri ödenmez; Trendyol iade komisyonunu sonraki faturadan mahsup eder.', l: [['Kargo ve iade', 'kargo-iade.html'], ['Yorum ve iade analizi', 'yorum-iade.html']] },
    { id: 'pk_indirim', src: 1, k: ['indirim kurali', 'son 30 gun', '30 gun kurali', 'indirim yaparken', 'ustu cizili fiyat', 'sahte indirim', 'indirim reklami', 'eski fiyat'], a: 'İndirimli satış kuralı (Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği): İndirim duyurulurken "indirimden önceki fiyat" olarak, duyurudan önceki 30 gün içindeki en düşük fiyat gösterilmek zorundadır. Fiyatı önce yükseltip sonra "indirim" yapmak yasaktır; "en iyi indirim" gibi yanıltıcı ifadeler de kullanılamaz. Çabuk bozulan ürünlerde bir önceki fiyat esas alınabilir.\nKampanya hesaplayıcı indirimden sonra kârını ve zarar sınırını gösterir.', l: [['Kampanya hesaplayıcı', 'kampanya-hesaplayici.html'], ['Kâr hesabı', 'kar-hesabi.html']] },
    { id: 'pk_gorsel', src: 1, k: ['gorsel kurali', 'gorsel kurallari', 'fotograf kurali', 'fotograf boyutu', 'gorsel boyutu', 'resim boyutu', 'beyaz arka plan', 'urun fotografi', 'gorsel reddedildi'], a: 'Ürün görselinde genel kurallar:\n• Ana görselde ürün net, iyi ışıkta ve kadrajı dolduracak şekilde olmalı; giyimde dikey 2:3 oran (örneğin 1200×1800 piksel) yaygın kullanılır.\n• Görsel üzerinde fiyat, indirim yazısı, telefon, web adresi, filigran ya da başka marka logosu olmamalı.\n• Bulanık, kolaj ya da başka satıcıdan alınmış görseller reddedilebilir ve içerik kalitesi ihlali sayılır.\n• Renk ve detay gerçeğe uygun olmalı; aksi iade oranını artırır.\nKesin boyut ve arka plan şartları kategoriye göre değişir. Calfa Stüdyo, fotoğrafını pazaryeri kurallarına uygun boyut ve arka plana getirir.', l: [['Stüdyo', 'studyo.html'], ['İlan yazarı', 'ilan-yazari.html']] },
    { id: 'pk_baslik', src: 1, k: ['urun basligi', 'baslik kurali', 'baslik nasil yazilir', 'urun aciklamasi', 'aciklama nasil', 'seo', 'anahtar kelime', 'aramada cikmiyor', 'aramada ust sira', 'listeleme'], a: 'İyi bir ürün başlığı: Marka + ürün türü + temel özellik (malzeme, model) + renk/beden ya da adet. Örnek: "Marka Pamuklu Oversize Tişört Beyaz".\n• Tamamı büyük harf, emoji, "en ucuz", "orijinal garantili" gibi abartı ve başka marka adları kullanma.\n• Açıklamada müşterinin sorduğu bilgileri ver: ölçü tablosu, malzeme, bakım, kutu içeriği, garanti.\n• Kategori ve özellik alanlarını eksiksiz doldur; filtrelerde görünmenin yolu budur.\n• Doğru barkod (GTIN) gir.\nİlan yazarı ve anahtar kelime aracı bunu senin için yapar.', l: [['İlan yazarı', 'ilan-yazari.html'], ['Anahtar kelime', 'anahtar-kelime.html']] },
    { id: 'pk_barkod', src: 1, k: ['barkod', 'gtin', 'ean', 'barkod nasil alinir', 'barkodsuz urun'], a: 'Pazaryerleri ürünleri barkodla eşleştirir. Markalı ürünlerde üreticinin barkodu (GTIN/EAN) kullanılmalı. Kendi markanı satıyorsan GS1 Türkiye\'den barkod numarası alabilirsin. Aynı barkodu farklı ürünlerde kullanmak ya da başka markanın barkodunu girmek içerik ihlalidir; aynı barkodlu ürünler tek sayfada buybox için yarışır.', l: [['Toplu düzenleme', 'toplu-duzenleme.html']] },
    { id: 'pk_buybox', src: 1, k: ['buybox nasil kazanilir', 'buybox kazanma', 'buybox kurali', 'buybox neye gore', 'ayni urunu satan', 'buybox kaybettim neden', 'buyboxa nasil'], a: 'Aynı ürünü birden fazla satıcı sattığında, ürün sayfasında "Sepete ekle" butonu tek satıcıya verilir: buybox. Belirleyici kriterler:\n• Fiyat (kargo dahil toplam)\n• Satıcı/mağaza puanı\n• Kargoya verme süresi ve hızlı teslimat etiketi\n• Stok durumu\nYalnızca fiyat kırmak kârı eritir; puan ve hız çoğu zaman birkaç liralık farkı kapatır. Calfa\'nın alarmı taban fiyatının altına hiç inmeden buybox\'ı takip eder.', l: [['Fiyat ve buybox alarmı', 'fiyat-alarmi.html'], ['Rakip takibi', 'rakip-takibi.html']] },
    { id: 'pk_kampanya', src: 1, k: ['trendyol kampanya', 'hepsiburada kampanya', 'kampanyaya katilmak', 'flas urun', 'kupon', 'avantajli urun', 'kampanya turleri', 'efsane gunler', 'indirim gunleri', 'kasim indirimleri'], a: 'Pazaryeri kampanyaları genelde şu şekillerde olur: belirli günlerde indirim (ör. kasım ve yılbaşı dönemleri), flaş ürünler, kupon, "x al y öde", sepette indirim ve avantajlı ürün etiketleri. Katılım çoğu zaman satıcı panelinden ürün ve indirim oranı seçerek yapılır; bazı kampanyalarda komisyon indirimi ya da ek katılım bedeli olur.\nKatılmadan önce indirimli fiyatta kârını hesapla ve 30 gün kuralına uy. Sezon takvimi yaklaşan dönemleri gösterir.', l: [['Kampanya hesaplayıcı', 'kampanya-hesaplayici.html'], ['Sezon takvimi', 'sezon-takvimi.html']] },
    { id: 'pk_reklam', src: 1, k: ['trendyol reklam', 'hepsiburada reklam', 'sponsorlu urun', 'reklam vermek', 'reklam butcesi', 'reklam nasil verilir', 'acos', 'roas'], a: 'Pazaryeri içi reklamlar tıklama ya da gösterim başına ücretlenir ve harcama hakedişten kesilir. Trendyol\'da ürün reklamı ve mağaza reklamı, Hepsiburada\'da da benzer ürün reklamları vardır.\nİpuçları: önce dönüşümü iyi (iyi görsel, yorum, fiyat) ürünlere reklam ver; reklam maliyetinin satışa oranını (ACoS) kâr marjının altında tut; günlük bütçe sınırı koy. Reklam yöneticisi Calfa\'da yakında.', l: [['Reklam yöneticisi', 'reklam-yoneticisi.html'], ['Kâr hesabı', 'kar-hesabi.html']] },
    { id: 'pk_satici', src: 1, k: ['satici olmak', 'nasil satici olunur', 'magaza acmak', 'trendyolda magaza', 'hepsiburadada magaza', 'satici basvurusu', 'gerekli belgeler', 'sirketsiz satis', 'sahis sirketi', 'vergi levhasi'], a: 'Pazaryerinde satış için şirket gerekir (şahıs, limited ya da anonim); şirketsiz satış yapılamaz (el emeği üreticileri için esnaf muafiyeti istisnası var).\n• Trendyol: vergi levhası, imza beyannamesi ya da sirküleri, IBAN, kimlik; şirketlerde ayrıca Ticaret Sicil Gazetesi, faaliyet belgesi, MERSİS ve KEP adresi. Marka satıyorsan marka tescil ya da yetki belgesi, kozmetik, gıda ve oyuncakta sertifika istenebilir. Eksiksiz başvuru genelde 1–3 iş gününde onaylanır.\n• Hepsiburada: standart başvuruda evrak yerine MASAK beyanı ve ticari unvanla uyumlu hesaptan 1 TL transfer dekontu istenir; onay yaklaşık bir hafta sürer.\nMağaza açıldıktan sonra Calfa\'yı 2 dakikada bağlayabilirsin.', l: [['Kaydol', 'kaydol.html'], ['Önce demoya bak', 'dashboard.html#demo']] },
    { id: 'pk_efatura', src: 1, k: ['zorunlu mu', 'e fatura', 'fatura', 'zorunlu', 'e fatura zorunlu', 'e fatura zorunlulugu', 'e arsiv zorunlu', 'fatura kesmek zorunda', 'fatura ne zaman kesilir', 'fatura suresi', 'etbis', 'etbis kaydi', 'vergi'], a: '• E-fatura: E-ticaret yapanlar için brüt satış hasılatı 500.000 TL\'yi geçince zorunlu (genel sınır 3 milyon TL). 2025 cirosuyla aşanlar için son geçiş tarihi 1 Temmuz 2026, 2026 cirosuyla aşanlar için 1 Temmuz 2027.\n• E-arşiv: E-fatura kullanıcısı olmayan müşteriye kesilen fatura e-arşiv olur.\n• Fatura, teslimden itibaren en geç 7 gün içinde kesilmelidir; pazaryerinde siparişe fatura yüklemek gerekir.\n• ETBİS: Elektronik ticaret yapanların Ticaret Bakanlığı\'nın ETBİS sistemine kayıt olması beklenir.\nVergi konularında kesin karar için mali müşavirine danış. Calfa muhasebe dosyasını hazırlar.', l: [['Muhasebe ve e-fatura', 'muhasebe-e-fatura.html']] },
    { id: 'pk_kdv', src: 1, k: ['kdv orani', 'kdv oranlari', 'hangi kdv', 'yuzde 20 kdv', 'kdv yuzde kac', 'kdv dahil mi'], a: 'Türkiye\'de genel KDV oranı %20\'dir. Bazı temel gıdalar ve belirli ürünlerde %1 ya da %10 uygulanır. Pazaryerinde satış fiyatı KDV dahil gösterilir; komisyon ve hizmet bedeline de ayrıca %20 KDV eklenir. Ürününün KDV oranını mali müşavirinden teyit et.\nKDV hesabı için bana "1000 TL KDV hariç" gibi yazabilirsin.', l: [['Kâr hesabı', 'kar-hesabi.html']] },
    { id: 'pk_orijinal', src: 1, k: ['yasakli urun', 'yasakli urunler', 'replika', 'cakma', 'orijinal olmayan', 'marka yetki belgesi', 'sahte urun', 'satilamaz'], a: 'Pazaryerlerinde replika ya da orijinal olmayan ürün satmak en ağır ihlaldir (Trendyol\'da 48 puan, mağazanın kapanmasına yeter). Yasa dışı ürünler, ruhsatsız ilaç ve takviyeler, silah ve benzerleri de yasaktır. Başka markanın ürününü satıyorsan fatura ya da yetki belgesi hazır olsun; marka şikâyetinde istenir. Kozmetik, gıda ve oyuncakta ilgili belge ve sertifikalar gerekebilir.', l: [['Güvenlik', 'guvenlik.html']] },
    { id: 'pk_iletisim', src: 1, k: ['musteriye whatsapp', 'musteriye yazabilir', 'musteriye mesaj', 'musteriye', 'musteriyi aramak', 'musteriye ulasmak', 'telefon vermek', 'whatsapp yazmak', 'disaridan satis', 'kendi siteme yonlendir', 'musteri bilgisi', 'kvkk musteri'], a: 'Pazaryerinde müşteriyle yalnızca platformun mesaj ve soru araçlarıyla iletişim kurulur. Telefon, WhatsApp, e-posta ya da kendi sitene yönlendirmek ihlaldir (Trendyol\'da 4 puan). Sipariş için paylaşılan müşteri bilgilerini KVKK gereği yalnızca teslimat ve fatura için kullanabilirsin; pazarlama mesajı göndermek yasaktır.', l: [['KVKK', 'kvkk.html'], ['Soru-cevap', 'soru-cevap.html']] },
    { id: 'pk_yorum', src: 1, k: ['yorum aldim', 'yorum geldi', 'olumsuz', 'kotu yorum aldim', 'yorum artirmak', 'kotu yorum', 'olumsuz yorum', 'degerlendirme', 'yorum puani', 'yorum sildirmek', 'yildiz'], a: 'Yorumlar hem satıcı puanını hem dönüşümü etkiler. Sahte yorum yazdırmak ya da yorum karşılığı indirim vaat etmek yasaktır. Yapabileceklerin: ilanda ölçü ve malzemeyi net yaz (yanlış beklenti kötü yorumun ana nedeni), paketlemeyi özenli yap, hızlı kargola ve olumsuz yoruma kibar, çözüm odaklı cevap ver. Kural dışı (hakaret, ürünle ilgisiz) yorumlar için pazaryerine bildirim yapılabilir.\nYorum ve iade analizi ortak şikâyetleri bulur.', l: [['Yorum ve iade analizi', 'yorum-iade.html']] },
    { id: 'pk_iadeazalt', src: 1, k: ['iade', 'iade orani', 'iade oranim', 'iade oranim yuksek', 'cok iade geliyor', 'iadeler artti', 'iade orani yuksek', 'iadeyi azalt', 'iade cok', 'neden iade', 'iade nasil azalir', 'beden iadesi'], a: 'İade oranını düşürmenin yolları: doğru ve ölçülü beden tablosu, gerçek renkli görseller, malzeme ve ölçüyü açıklamada yazmak, sağlam paketleme, kusur kontrolü. "Kusurlu, eksik ya da yanlış ürün" iadeleri satıcı puanını doğrudan düşürür; vazgeçme iadeleri daha az etkiler.\nCalfa iade nedenlerini gruplar ve ilanında neyi düzeltmen gerektiğini söyler.', l: [['Yorum ve iade analizi', 'yorum-iade.html'], ['Kargo ve iade', 'kargo-iade.html']] },
    { id: 'pk_karhesap', src: 1, k: ['net kar nasil', 'kar nasil hesaplanir', 'kar marji', 'zararina satis', 'maliyet hesabi', 'ne kadar kazanirim', 'kar hesaplama'], a: 'Net kâr = Satış fiyatı − KDV − komisyon (+KDV) − kargo − hizmet bedeli − stopaj − ürün maliyeti − paketleme − iade payı − reklam.\nÖrnek: 500 TL\'lik bir giyim ürününde KDV, %21,5 komisyon, kargo ve hizmet bedeli düşülünce eline kalan, maliyetten önce yaklaşık 280–300 TL\'dir. Kâr hesabı bunu her ürün için otomatik yapar.', l: [['Kâr hesabı', 'kar-hesabi.html'], ['Kampanya hesaplayıcı', 'kampanya-hesaplayici.html']] },
    { id: 'pk_ihracat', src: 1, k: ['mikro ihracat', 'yurtdisina satis', 'etgb', 'trendyol yurtdisi', 'ihracat nasil', 'yurt disi'], a: 'Pazaryerleri yurt dışı satışı kendi programlarıyla yapar (örneğin Trendyol\'un yurt dışı mağazaları ve mikro ihracat). Mikro ihracatta küçük gönderiler ETGB (Elektronik Ticaret Gümrük Beyannamesi) ile basitleştirilmiş gümrükten geçer ve KDV\'siz ihracat sayılır. Hedef ülke dilinde başlık ve açıklama gerekir; e-ihracat aracı ilanını çevirir.', l: [['E-ihracat', 'e-ihracat.html']] },
    { id: 'pk_fark', src: 1, k: ['trendyol mu', 'hepsiburada mi', 'hangisi', 'hangisinde', 'trendyol mu hepsiburada mi', 'hangisi daha iyi', 'trendyol hepsiburada fark', 'hangi pazaryerinde satayim', 'farki ne'], a: 'Kısaca:\n• Trendyol: en geniş müşteri trafiği, özellikle giyim, kozmetik ve ev ürünlerinde güçlü; komisyonlar bu kategorilerde daha yüksek.\n• Hepsiburada: elektronik ve teknoloji tarafında güçlü, giyimde komisyon görece düşük, 0–1 gün kargo beklentisi yüksek.\nÇoğu satıcı ikisinde birden satar. Calfa\'nın Pro paketi iki pazaryerini tek panelden yönetmek için.', l: [['Paketleri karşılaştır', 'fiyatlar.html'], ['Pazar araştırması', 'pazar-arastirmasi.html']] },
    { id: 'pk_hbpuan', src: 1, k: ['hepsiburada', 'hepsiburadada puan', 'hepsiburada puanim', 'hepsiburada satici puani', 'hepsiburada puan', 'hepsiburada magaza puani', 'hepsiburada performans', 'hb puan'], a: 'Hepsiburada satıcı puanı 5 üzerinden hesaplanır ve şu ölçütlere bakar:\n• Müşterilerin satış sonrası değerlendirmeleri\n• Sipariş iptal oranı ve iade oranı\n• Kargoya zamanında teslim\n• Müşteri taleplerine ve sorularına dönüş süresi\n• Faturaların eksiksiz iletilmesi\n• Eksik, hatalı ya da hasarlı ürün gönderilmemesi\nPuan, mağaza açıldıktan sonra 6 ay içinde en az 10 satış yapınca oluşur ve genelde ayın başında yenilenir. Ölçütlerin ağırlığını Hepsiburada açıklamıyor; sorulara birkaç saat içinde dönmek ve aynı gün kargolamak en güvenli yoldur.', l: [['Mağaza puanı koçu', 'magaza-puani.html'], ['Soru-cevap AI\'ı', 'soru-cevap.html']] },
    { id: 'pk_hbceza', src: 1, k: ['hepsiburada ceza', 'hepsiburada yaptirim', 'hepsiburada ceza kesintisi', 'hepsiburada kapatma', 'hepsiburada iptal cezasi', 'hepsiburada gec kargo'], a: 'Hepsiburada\'da yaptırıma yol açan başlıca durumlar:\n• Geç kargo: sipariş tutarı üzerinden kesinti ve puan düşüşü.\n• Tedarik edememe ya da ürünü göndermeme: sipariş iptal edilir, sipariş başına kesinti uygulanır, tekrarında mağaza geçici olarak askıya alınabilir.\n• Yanlış ya da eksik ürün: bedel ve kargo masrafı satıcıya yansır; sık tekrarlanırsa mağaza kapatılabilir.\n• Yüksek iptal oranı: görünürlük kısıtlanabilir.\n• Sahte ürün ve müşteriyi platform dışına yönlendirme.\nKesinti oranları sözleşmene ve kategoriye göre değişir; güncel tutarları Hepsiburada satıcı panelindeki (Merchant) kurallarda görebilirsin.', l: [['Kargo ve iade', 'kargo-iade.html'], ['Stok tahmini', 'stok-tahmini.html']] },
    { id: 'pk_iadesurec', src: 1, k: ['reddederim', 'iadeyi reddet', 'iade reddedebilir', 'iadeyi onaylamak', 'iade sureci', 'iade nasil onaylanir', 'iade onay', 'iade reddetmek', 'iade reddi', 'ihtilafli iade', 'ret talebi', 'iade itiraz', 'yanlis urun iade', 'bana ait degil', 'iade geldi', 'aksiyon bekleyen'], a: 'Trendyol\'da iade süreci (satıcı tarafı):\n• Müşteri iade talebini açar, ürünü kargoya verir. Ürün sana ulaşınca "Aksiyon Bekleyen" durumuna geçer.\n• 2 iş günü içinde onaylamaz ya da reddetmezsen iade otomatik onaylanır.\n• Ürün kullanılmış, eksik ya da sana ait değilse "Ret Talebi" açarsın; ürünün detaylı fotoğraflarını yüklemek zorunludur. Talep "İhtilaflı" duruma geçer ve Trendyol inceler.\n• İade onaylanınca o satışın komisyonu sana otomatik geri döner; ayrıca komisyon faturası kesmen gerekmez.\n• Teslim edilemeyip sana geri dönen siparişler otomatik iade olarak açılır.\nİpucu: paketi kamerayla açmak ve gönderirken ürün fotoğrafı çekmek ihtilafta en güçlü kanıttır.', l: [['Kargo ve iade', 'kargo-iade.html'], ['Yorum ve iade analizi', 'yorum-iade.html']] },
    { id: 'pk_iadefatura', src: 1, k: ['sirket iade', 'iade etti fatura', 'iade faturasi kim keser', 'iade faturasi', 'gider pusulasi', 'iade icin fatura', 'fatura iptal', 'e arsiv iptal', 'kurumsal iade', 'sirket iadesi'], a: 'İadede fatura işlemi:\n• Bireysel müşteri: E-arşiv fatura kesilmesinden sonraki 7 gün içinde iade oluşursa fatura GİB portalından iptal edilebilir. Daha sonra ise iade gider pusulası ile kayda alınır.\n• Şirket (vergi mükellefi) müşteri: iade faturasını alıcı keser. Bu fatura sana ulaşmadan iadeyi muhasebeleştirme; yoksa KDV kaybı yaşarsın.\n• Muhasebede satış iadesi ayrı hesapta izlenir ve KDV düzeltmesi yapılır.\nKesin uygulama için muhasebecine danış.', l: [['Muhasebe ve e-fatura', 'muhasebe-e-fatura.html']] },
    { id: 'pk_siparis', src: 1, k: ['siparis sureci', 'siparis durumlari', 'siparis statusu', 'yeni siparis geldi', 'siparis geldi ne yapmaliyim', 'siparisi nasil hazirlarim', 'kargoya nasil veririm', 'kargo etiketi', 'toplama'], a: 'Bir siparişin yolu:\n1. Yeni sipariş: stoktan ayır, termin süren işlemeye başlar.\n2. Hazırlanıyor (toplama): ürünü kontrol et, paketle.\n3. Faturalandı: faturayı kes ve siparişe yükle.\n4. Kargoya verildi: pazaryerinin verdiği kargo etiketini/kodunu pakete yapıştır, anlaşmalı kargoya teslim et.\n5. Teslim edildi: hakediş ödeme takvimine göre hesabına geçer.\nTermin süresi dolmadan kargoya vermek ve stokta olmayan siparişi iptal etmemek puanını korur. Calfa\'nın kargo asistanı kargoya verilmemiş siparişleri kalan süreyle gösterecek.', l: [['Kargo ve iade', 'kargo-iade.html']] },
    { id: 'pk_paket', src: 1, k: ['kirik', 'kirik gitti', 'kirik geldi', 'ezik geldi', 'paketleme', 'ambalaj', 'nasil paketlerim', 'kirilacak', 'kirildi', 'hasarli geldi', 'kargo hasari', 'hasarli urun', 'tazmin', 'koli'], a: 'Paketleme ve kargo hasarı:\n• Ürüne uygun boyutta, sağlam koli kullan; boşlukları doldur. Kırılacak ürünü balonlu naylonla sar ve kolinin içinde hareket etmesin.\n• Paketin ölçüsünü küçük tut: kargo ücreti desiye göre hesaplanır.\n• Paketlemeyi ve iade paketinin açılışını video ya da fotoğrafla kaydet; ihtilafta kanıt olur.\n• Hasarlı teslimde müşterinin kargo görevlisine tutanak tutturması önemlidir. Kargodaki hasar için anlaşmalı kargo firmasından tazmin talebi açılabilir.\n• Hasarlı/kusurlu ürün iadeleri iade oranını ve puanını etkiler.', l: [['Yorum ve iade analizi', 'yorum-iade.html'], ['Kargo ve iade', 'kargo-iade.html']] },
    { id: 'pk_garanti', src: 1, k: ['garanti', 'garanti suresi', 'garanti belgesi', 'ayipli', 'ayipli mal', 'bozuk cikti', 'arizali', 'defolu', 'tamir', 'degisim'], a: 'Garanti ve ayıplı ürün:\n• Garanti belgesi gereken ürünlerde (çoğu elektronik ve elektrikli ev aleti) asgari garanti süresi 2 yıldır; belge ürünle birlikte verilmelidir.\n• Ürün ayıplı çıkarsa tüketici şu haklardan birini seçer: iade (sözleşmeden dönme), bedelden indirim, ücretsiz onarım ya da ayıpsız yenisiyle değişim.\n• Ayıplı maldan sorumluluk teslimden itibaren 2 yıldır.\n• Cayma hakkından farklıdır: ayıplı üründe 14 gün sınırı yoktur.', l: [['Yorum ve iade analizi', 'yorum-iade.html']] },
    { id: 'pk_mesafeli', src: 1, k: ['mesafeli satis', 'mesafeli satis sozlesmesi', 'on bilgilendirme', 'cayma istisnasi', 'iade alinmaz', 'iade edilmez', 'ic giyim iade', 'kozmetik iade', 'hijyen'], a: 'Mesafeli satış kuralları:\n• Ön bilgilendirme formu ve mesafeli satış sözleşmesini pazaryeri sipariş sırasında müşteriye sunar; senin satıcı bilgilerin (unvan, adres, iletişim) doğru ve eksiksiz olmalı.\n• Cayma hakkının olmadığı başlıca durumlar: müşteriye özel üretilen ürünler; ambalajı açılmış iç giyim, mayo alt parçası, kozmetik ve kişisel bakım gibi hijyen ürünleri; çabuk bozulan ürünler; ambalajı açılmış yazılım ve dijital içerik.\n• Bu istisnalar ilanda ve ürün sayfasında açıkça belirtilmeli.\n• Cayma süresi teslimden itibaren 14 gündür; iade kargo ücreti 2026\'dan beri satıcıya aittir.', l: [['Soru-cevap AI\'ı', 'soru-cevap.html']] },
    { id: 'pk_yasakli', src: 1, k: ['satamam', 'hangi urunleri satamam', 'yasakli urun', 'satilmasi yasak', 'ne satamam', 'satamadigim urunler', 'alkol satabilir miyim', 'sigara', 'ilac', 'takviye', 'kozmetik izni', 'ce isareti', 'etiket zorunlu', 'menşe', 'mense'], a: 'Satışı yasak ya da izne bağlı ürünler:\n• Alkollü içki ve tütün ürünlerinin internetten satışı yasaktır. Reçeteli ilaç satılamaz.\n• Silah, uyuşturucu benzeri maddeler, sahte/taklit markalı ürünler yasaktır.\n• Gıda takviyesi, kozmetik, oyuncak ve elektrikli ürünlerde ilgili bakanlık kaydı, CE işareti ya da uygunluk belgesi istenebilir.\n• Ürünün Türkçe etiketi, ithalatçı/üretici bilgisi ve menşe bilgisi olmalı.\nPazaryerinin kategori bazlı yasaklı ürün listesi satıcı panelinde yer alır; emin olmadığın ürünü listelemeden önce kontrol et. Yasaklı ürün listelemek ağır ihlal puanı getirir.', l: [['İlan yazarı', 'ilan-yazari.html']] },
    { id: 'pk_marka', src: 1, k: ['marka tescil', 'marka basvurusu', 'markami nasil eklerim', 'marka yetki belgesi', 'turkpatent', 'kendi markam', 'marka olusturma', 'marka eklemek'], a: 'Marka ve tescil:\n• Pazaryerinde kendi markanla satmak için marka kaydı açtırırken genellikle TÜRKPATENT marka başvurusu ya da tescil belgesi istenir.\n• Başka bir markanın ürününü satıyorsan, fatura ya da marka sahibinden yetki/bayilik belgesi isteyebilirler.\n• Marka başvurusunu TÜRKPATENT üzerinden çevrimiçi yapabilirsin; tescil süreci itiraz olmazsa birkaç ay sürer.\n• Tescil, başkalarının senin markanla satış yapmasını şikâyet etmeni sağlar.', l: [['İlan yazarı', 'ilan-yazari.html']] },
    { id: 'pk_varyant', src: 1, k: ['varyant', 'beden varyant', 'renk varyant', 'model kodu', 'kategori secimi', 'yanlis kategori', 'kategori', 'ozellik alani', 'urun ozellikleri', 'toplu urun yukleme'], a: 'Varyant ve kategori:\n• Aynı modelin renk ve beden seçenekleri ayrı barkodlarla ama aynı model koduyla yüklenir; böylece tek ürün sayfasında seçenek olarak görünür.\n• Doğru kategori seçmek önemlidir: komisyon oranı ve zorunlu özellik alanları kategoriye göre değişir.\n• Özellik alanlarını (kumaş, kalıp, materyal, ölçü) eksiksiz doldur; filtrelerde çıkmanı sağlar ve başlıkla çelişmemeli.\n• Çok ürünü pazaryerinin Excel şablonuyla ya da API ile toplu yükleyebilirsin.', l: [['İlan yazarı', 'ilan-yazari.html'], ['Toplu düzenleme', 'toplu-duzenleme.html']] },
    { id: 'pk_fiyathata', src: 1, k: ['fiyat hatasi', 'yanlis fiyat', 'hatali fiyat', 'fiyati yanlis girdim', 'cok ucuza sattim', 'fiyat yanlislikla'], a: 'Yanlış fiyat girdiysen:\n• Hemen fiyatı düzelt ya da ürünü satışa kapat; yeni siparişleri durdurur.\n• Gelen siparişleri iptal etmek çoğu zaman tedarik edememe sayılır ve puanını düşürür. Açık ve büyük bir fiyat hatası varsa iptal için önce pazaryerinin satıcı destek ekibine başvur.\n• Önlemek için: toplu fiyat değişikliğinden önce listeyi kontrol et. Calfa\'nın toplu düzenlemesi tek seferde %50\'den büyük değişikliği ve taban fiyatının altını kabul etmez.', l: [['Toplu düzenleme', 'toplu-duzenleme.html'], ['Fiyat alarmı', 'fiyat-alarmi.html']] },
    { id: 'pk_takvim', src: 1, k: ['kampanya takvimi', 'indirim donemleri', 'ne zaman indirim', 'sevgililer gunu', 'babalar gunu', '11 11', 'efsane cuma', 'yilbasi kampanyasi', 'ozel gunler ne zaman'], a: 'Türkiye\'de e-ticaretin yoğun dönemleri:\n• Ocak: yılbaşı sonrası indirimler.\n• 14 Şubat: Sevgililer Günü.\n• 8 Mart: Kadınlar Günü.\n• Ramazan ve Kurban bayramları (her yıl yaklaşık 11 gün öne kayar).\n• Mayısın 2. pazarı: Anneler Günü. Haziranın 3. pazarı: Babalar Günü.\n• Ağustos–eylül: okula dönüş.\n• 11 Kasım ve kasımın son cuması (Efsane Cuma / Black Friday) ile kasım boyunca büyük indirimler.\n• Aralık: yılbaşı hediyeleri.\nPazaryeri kampanya davetleri genelde 2–4 hafta önce gelir; stoğu 3–6 hafta önceden hazırla.', l: [['Sezon takvimi', 'sezon-takvimi.html'], ['Kampanya hesaplayıcı', 'kampanya-hesaplayici.html']] },
    { id: 'pk_musteriveri', src: 1, k: ['musteri bilgisi', 'musteri telefonu', 'musteri adresi', 'musteri verisi', 'kisisel veri musteri', 'sms atabilir miyim', 'reklam mesaji', 'iys', 'ticari ileti'], a: 'Müşteri verisi:\n• Siparişteki ad, adres ve telefon yalnızca o siparişi teslim etmek için kullanılabilir.\n• Bu bilgilerle müşteriye reklam SMS\'i, e-posta ya da WhatsApp mesajı göndermek hem pazaryeri kurallarına hem KVKK\'ya hem de ticari ileti mevzuatına aykırıdır; ticari ileti için müşterinin onayı ve İYS kaydı gerekir.\n• Müşteriyle iletişim pazaryerinin mesaj sistemi üzerinden yapılmalıdır.\nCalfa müşteri adı gibi kişisel bilgileri saklamaz ya da maskeler.', l: [['Veri güvenliği', 'guvenlik.html']] },
    { id: 'pk_diger', src: 1, k: ['amazonda', 'amazon da', 'n11 de', 'n11de', 'ciceksepetinde', 'n11', 'amazon', 'amazon tr', 'ciceksepeti', 'pazarama', 'idefix', 'koctas', 'diger pazaryerleri', 'kendi sitem', 'shopify'], a: 'Diğer satış kanalları:\n• n11, Amazon TR, Çiçeksepeti, Pazarama gibi pazaryerlerinin de kendi komisyon, kargo ve puan kuralları vardır. Amazon\'da depo hizmeti (FBA) ile kargoyu Amazon üstlenebilir.\n• Kendi siten (Shopify ya da benzeri) komisyon ödemeden satış sağlar ama trafiği kendin getirirsin.\n• Calfa şu an Trendyol ile çalışıyor; Hepsiburada yakında. n11, Amazon TR ve Shopify sırada, henüz tarih yok.', l: [['Ürünler', 'urunler.html']] },
    { id: 'yeni', k: ['yeni ozellik', 'yenilik', 'neler eklendi', 'hatirlatma', 'hatirlatici', 'elle satis', 'manuel satis', 'csv yukle', 'excel yukle', 'toplu fiyat excel', 'musteri hizmetleri rolu', 'destek rolu', 'kim ne yapti', 'stok bitmeden', 'reklam butce', 'geciken kargo', 'haftalik e-posta', 'haftalik mail', 'hedef', 'aylik hedef', 'sablon', 'hazir cevap', 'tedarikci', 'indirim kaydi', 'indirim yonetmeligi', 'tedarikci rehberi', 'tum magazalar', 'coklu magaza', 'stopaj', 'hizmet bedeli', 'tarife', 'avantajli urun', 'flas tarife', 'satisi duran', 'yayindan dusen', 'yavas donen', 'kategori raporu', 'marka raporu', 'kacak avcisi', 'kacak', 'soru doktoru', 'ya soyle olursa', 'simulator', 'senaryo', 'onay kutusu', 'iade kalkani', 'paketleme videosu', 'bos kutu', 'fotograftan yayina', 'fotograftan ilan', 'yeni urun ekle', 'yapay zeka vitrini', 'ilan puani', 'sizan para', 'kayip para', 'para bul', 'itiraz metni', 'iki adimli', '2fa', 'dogrulama uygulamasi', 'authenticator'], a: 'Panelde son eklenenler:\n• Hatırlatmalar: Kampanya bitişi, şikâyet cevabı ve sezon hazırlığı için tarih kurarsın, zamanı gelince anlık bildirim gelir. Hepsi Bildirimler sayfasında listelenir.\n• Elle satış: Trendyol dışı satışlarını (Instagram, mağaza) Satışlar sayfasından ekler, kârını görürsün.\n• Excel / CSV ile toplu değişiklik: Toplu düzenlemede listeyi indir, Yeni fiyat ya da Yeni stok sütununu doldur, geri yükle. Alt sınırın altındaki fiyatlar gönderilmez.\n• Müşteri hizmetleri rolü: Soruları cevaplar, fiyata dokunamaz. Ekip sayfasında "Kim ne yaptı" kaydı var.\n• Stok bitmeden uyar kuralı: Son 7 günün satış hızına göre stoğu birkaç gün içinde bitecek ürünü bildirir.\n• Reklam bütçe sınırı: Günlük ortalama harcama sınırı aşınca uyarır; bütçeyi Trendyol reklam panelinden sen değiştirirsin.\n• Kargo ve iade: Teslimi geciken paketler ve müşteriye kopyalayıp gönderebileceğin mesaj taslakları.\n• Mağaza puanı: Son 7 gün ile önceki 7 günün karşılaştırması.\n• Haftalık rapor e-postası: Bildirimler sayfasından açılır, pazartesi 08:00\'de gelir.\n• Aylık hedef: Özet sayfasında net kâr ya da ciro hedefi koyarsın, ay sonu tahmini ve günlük gereken tutar görünür.\n• Hazır cevap şablonları: SSS sayfasında kaydedilir, Sorular ekranında tek seçimle cevaba eklenir.\n• Tedarikçiye mesaj: Stok tahmininde önerilen adetlerle hazır mesaj, WhatsApp\'ta açılır.\n• İndirim kaydı: Fiyat alarmında son 30 günün en düşük fiyatını CSV olarak indirirsin (indirim ilanı için).\n• İade analizinden İlan yazarına tek tıkla aktarım.\n• Tedarikçi rehberi: Stok tahmininde tedarikçini ve teslim süresini yazarsın, ürünlere atarsın; sipariş mesajı tedarikçiye göre ayrılır, WhatsApp ya da e-postayla açılır.\n• Tüm mağazalar: Birden fazla mağazan varsa Özet\'te hepsinin son 7 günü tek tabloda.\n• Kâr hesabında Trendyol hizmet bedeli (tek tıkla) ve stopaj notu.\n• Tarife analizi: Kampanya hesaplayıcıda avantajlı ürün ya da flaş tarifenin 4 bandını karşılaştırır, en kârlısını gösterir.\n• Satışı duran ürünler: Son 30 günde satıp şimdi satışta olmayan ya da stoğu biten ürünler (Özet).\n• Yavaş dönen stok ve bağlı sermaye (Stok tahmini).\n• Kategori ve marka kârlılığı (Satışlar).\n• İki adımlı giriş: Ekip ve yetkiler sayfasından doğrulama uygulamasıyla açılır.\n• Kaçak Avcısı: Son 30 günde mağazandan sızan parayı TL olarak bulur (fazla kesilen komisyon, hakedişi görünmeyen teslimat, iadede geri gelmeyen komisyon, iki kez kesilmiş fatura, zararına satış, önlenebilir iade, satışı duran ürün, rafta bekleyen sermaye) ve hazır itiraz metni verir. Özet\'te de kartı var.\n• Onay kutusu: Calfa\'nın önerdiği işler (soru cevabı, zarar eden ürüne fiyat, itiraz, hatırlatma, uyarı) tek listede; sağa kaydır onayla, sola kaydır yarına ertele.\n• Soru doktoru: Bir ürüne tekrar tekrar sorulan konuları ve iade nedenlerini bulur, ilana ne ekleyeceğini söyler, İlan yazarına aktarır.\n• Ya şöyle olursa?: "Kargo 10 TL artarsa?" gibi soruların aylık net kâra etkisini son 30 günün satışlarıyla hesaplar.\n• İade Kalkanı: Paketlerken sipariş numarası ve saat yazılı video çekilir (video telefonda kalır), şüpheli iadede itiraz metni hazırlanır.\n• Fotoğraftan yayına: Ürün fotoğrafı ve maliyetten başlık, açıklama, kategori özellikleri ve hedef marja göre fiyat.\n• Yapay zekâ vitrini: Her ilana 100 üzerinden okunabilirlik puanı ve ilk düzeltilecekler.', l: [['Paneli aç', 'panel.html']] },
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
    var tool=productAnswer(q);
    if(tool)return tool;
    var c = calc(q);
    if (c) return { a: c + (/kdv|%/.test(q.toLowerCase()) ? '\nÜrün bazında komisyon ve KDV ile net kâr için Kâr hesabını kullanabilirsin.' : ''), l: /kdv|%/.test(q.toLowerCase()) ? [['Kâr hesabı', 'kar-hesabi.html']] : null };
    var r = match(q);
    if (!r.length || r[0].sc < 1) {
      var near = r.filter(function (x) { return x.it.l; }).slice(0, 3).map(function (x) { return x.it; });
      return { a: FALLBACK[fbi++ % FALLBACK.length], chips: !near.length, rel: near, relLabel: 'Bunu mu demek istedin? ' };
    }
    var top = r[0].it, rel = r.slice(1, 4).filter(function (x) { return x.sc >= r[0].sc * 0.6 && x.it.id !== top.id && x.it.l; });
    return { a: special(top.a) + (top.src ? NOTE : ''), l: top.l, pv: PV[top.id] ? top.id : null, rel: rel.map(function (x) { return x.it; }) };
  }
  var NOTE = '\n\nPazaryeri kuralları ve ücretleri değişebilir; kesin ve güncel bilgi satıcı panelinde yazar.';
  var fbi = 0, FALLBACK = [
    'Üzgünüm, bunu tam olarak anlayamadım. Ben bir yapay zekâ değil, Calfa\'nın site içi yardım asistanıyım; Calfa\'nın ürünleri, paketler, panel kullanımı ve Trendyol ile Hepsiburada kuralları konularında yardımcı olabilirim. Sorunu birkaç kelimeyle yeniden yazabilir ya da aşağıdan bir konu seçebilirsin.',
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
    whatsapp: function () { return '<div class="pv-wa"><div><small>Calfa · şimdi</small>⚠️ Keten gömlek (M) buybox\'ı kaybetti. Buybox fiyatı 374,90 TL.</div><span class="pv-tag">Tarayıcı bildirimi</span></div>'; },
    reklam: function () { return '<table class="pv-tb"><tr><th>Ürün</th><th>ROAS</th><th>Net kâr</th></tr><tr><td>Keten gömlek</td><td>4,5x</td><td>+224 TL</td></tr><tr><td>Havlu seti</td><td>3,0x</td><td>-929 TL</td></tr></table>'; },
    pazar: function () { return '<div class="pv-soon">🔎<b>Ortanca 549,99 TL</b><span>Normal aralık 515-575 TL · 2 aykırı fiyat ayrıldı</span><a class="pv-cta" href="panel.html#arastirma">Panelde aç</a></div>'; },
    ekip: function () { return '<div class="pv-soon">👥<b>Ekip ve yetkiler</b><span>Yönetici ya da izleyici olarak ekle; şifre ve API bilgisi paylaşmadan.</span><a class="pv-cta" href="panel.html#ekip">Panelde aç</a></div>'; },
    maliyetgir: function () { return '<table class="pv-tb"><tr><th>Ürün</th><th>Maliyet</th><th>Kargo</th><th>Kâr</th></tr><tr><td>Keten gömlek</td><td><input value="210" aria-label="Maliyet"></td><td>45</td><td class="g">174,61</td></tr><tr><td>Pamuk tişört</td><td><input placeholder="Gir" aria-label="Maliyet"></td><td>35</td><td>?</td></tr></table><div class="pv-note">Maliyetini girdiğin her ürünün kârı hemen hesaplanır.</div>'; },
    fiyatdegis: function () { return PV.toplu(); },
    sor: function () { return '<div class="pv-chat"><div class="q me">En çok zarar eden ürünüm hangisi?</div><div class="a"><small>Calfa\'ya sor · senin verinden</small>Kanvas çanta: 199 TL\'ye satılıyor, birim kârı -6,20 TL. Başabaş fiyatı 207,40 TL.</div></div>'; },
    panel: function () { return PV.deneme(); },
    kayit: function () { return '<ol class="pv-steps"><li><b>Hesabını aç</b><span>Ad, e-posta, telefon, mağaza adı</span></li><li><b>Mağazanı bağla</b><span>Trendyol API bilgilerini yapıştır</span></li><li><b>Panel hazır</b><span>Ürünler, sorular ve kâr birkaç dakikada gelir</span></li></ol><a class="pv-cta" href="dashboard.html#demo">Önce demoya bak</a>'; },
    kurulum: function () { return PV.kayit(); }
  };
  PV.studyo_video = PV.studyovideo;
  var productCards=[];
  function registerCatalog(){
    if(productCards.length)return;
    (W.CALFA_CATALOG||[]).forEach(function(x){
      var id='tool_'+x.demo;
      var old=KB.find(function(k){return k.id===x.v||k.l&&k.l.some(function(l){return l[1]===x.p})});
      var links=[];
      if(x.hasDemo)links.push(['Demoyu dene','dashboard.html#'+x.demo]);
      links.push(['Panelde aç','panel.html#'+x.v]);
      if(x.p&&!x.p.includes('#'))links.push(['Ürünü incele',x.p]);
      var parts=(x.sample||x.n).split('|');
      var chart={atolye:[['Gerekli',42],['Stok',30],['Eksik',12,'#c68b12']],crm:[['Talep',12],['Teklif',7],['Satış',3]],vardiya:[['İhtiyaç',3],['Görevli',2]],teslimtakip:[['Sipariş',500],['Teslim',320]],satinal:[['İhtiyaç',38],['İndirim eşiği',50]]}[x.v];
      PV[id]=function(){
        return '<div class="pv-h">'+esc(parts[0])+' <small>Örnek</small></div>'+
          (chart?bars(chart,''):'')+parts.slice(1).map(function(t){return '<div style="padding:6px 0;border-bottom:1px solid #dce7de;color:#183c2a;font-weight:600">'+esc(t)+'</div>'}).join('')+
          '<a class="pv-cta" href="'+links[0][1]+'">'+links[0][0]+' →</a>';
      };
      var terms=[x.n].concat(x.aliases);
      if(/^Calfa /.test(x.n))terms.push(x.n.slice(6));
      productCards.push({terms:terms.map(function(t){return words(t).join(' ')}),name:x.n,id:id,x:x,old:old,links:links});
    });
  }
  function productAnswer(q){
    var query=' '+words(q).join(' ')+' ',best=null,max=0;
    productCards.forEach(function(item){
      item.terms.forEach(function(term){
        if(!term||term.length<=max)return;
        if(query===' '+term+' '||((term.includes(' ')||term.length>=4||term==='crm')&&query.includes(' '+term+' '))){best=item;max=term.length}
      });
    });
    if(!best)return;
    var legacy={kar:'kar',stok:'stok',iade:'iade',toplu:'toplu',rapor:'rapor',sor:'sor',kampanya:'kampanya',ilan:'ilan',studyo:'studyo',video:'studyovideo',reklam:'reklam',takvim:'takvim',ihracat:'ihracat',ekip:'ekip',mobil:'mobil',satislar:'satis'}[best.x.v];
    var rich=legacy&&PV[legacy];
    var detail=best.old&&best.old.id===best.x.v&&!best.old.src&&best.x.v!=='fiyat'?special(best.old.a):best.x.d;
    return {a:best.name+' · '+detail,l:rich?best.links:best.links.slice(1),pv:rich?legacy:best.id};
  }
  if(W.CALFA_CATALOG)registerCatalog();
  else{
    var catalogScript=D.createElement('script');
    catalogScript.src=new URL('catalog.js',D.currentScript?.src||new URL('assets/helpbot.js',D.baseURI)).href;
    catalogScript.onload=registerCatalog;D.head.appendChild(catalogScript);
  }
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
  // Bot logosu: Calfa'nın C harfi ters çevrilip gülümsemeye, sarı nokta iki göze dönüşür.
  var LOGO = '<svg viewBox="0 0 100 108" aria-hidden="true"><path class="hb-lb" d="M18 0h64a18 18 0 0 1 18 18v52a18 18 0 0 1-18 18H34L12 104l4-16A18 18 0 0 1 0 70V18A18 18 0 0 1 18 0z" fill="#14532d"/><path class="hb-ls2" d="M36.9 47.5A18 11.5 0 1 0 63.1 47.5" stroke="#fff" stroke-width="9.5" stroke-linecap="round" fill="none"/><circle class="hb-eye" cx="40" cy="30" r="6" fill="#f6b81a"/><circle class="hb-eye" cx="60" cy="30" r="6" fill="#f6b81a"/></svg>';
  var CSS = '#hb-btn{position:fixed;right:20px;bottom:20px;z-index:2147483000;width:62px;height:62px;border:0;padding:0;background:none;cursor:pointer;filter:drop-shadow(0 8px 18px rgba(20,83,45,.35));transition:transform .2s ease}' +
    '#hb-btn:hover{transform:translateY(-2px) scale(1.04)}#hb-btn:focus-visible{outline:3px solid #f6b81a;outline-offset:4px;border-radius:16px}#hb-btn svg{width:100%;height:100%;display:block}' +
    '#hb-btn .hb-dot{position:absolute;top:-4px;left:-6px;background:#f6b81a;color:#13201a;font:700 11px/1 Figtree,system-ui,sans-serif;padding:5px 7px;border-radius:999px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,.15);transform:translateX(-100%);pointer-events:none}' +
    '#hb-btn.open .hb-dot{display:none}' +
    '#hb{position:fixed;right:20px;bottom:94px;z-index:2147483000;width:min(400px,calc(100vw - 24px));height:min(620px,calc(100vh - 120px));display:flex;flex-direction:column;background:#fbfaf6;color:#13201a;border:1px solid rgba(20,83,45,.14);border-radius:18px;box-shadow:0 24px 60px rgba(10,30,18,.28);overflow:hidden;font:400 14.5px/1.5 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;opacity:0;transform:translateY(12px) scale(.98);transform-origin:bottom right;pointer-events:none;visibility:hidden;transition:opacity .18s ease,transform .18s ease,visibility 0s linear .18s}' +
    '#hb.on{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition:opacity .18s ease,transform .18s ease}' +
    '#hb header{position:absolute;top:10px;left:10px;right:10px;z-index:2;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 12px;background:rgba(20,83,45,.96);color:#fff;backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);border-radius:16px;box-shadow:0 1px 2px rgba(19,32,26,.08),0 14px 30px -16px rgba(20,83,45,.6)}' +
    '#hb header>svg{width:28px;height:30px;flex:none}#hb header>svg .hb-lb{fill:#fff}#hb header>svg .hb-ls2{stroke:#14532d}#hb header .hb-ti{min-width:0;flex:1}#hb header b{display:block;font-size:14.5px;letter-spacing:-.01em}#hb header small{display:block;color:rgba(255,255,255,.78);font-size:11px;line-height:1.35}' +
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
    '#hb form button{flex:none;position:relative;display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:10px;background:#14532d;color:#fff;cursor:pointer;transition:transform .15s,background .15s,box-shadow .15s}#hb form button:hover{background:#0f4024;transform:translateY(-1px)}#hb form button svg{width:18px;height:18px}' +
    '#hb form .hb-go[data-m=mic]{background:#f1f4f2;color:#14532d}#hb form .hb-go[data-m=mic]:hover{background:#e4ebe6}#hb form .hb-go[data-m=stop]{background:#14532d}#hb form .hb-go[data-m=wait]{background:#cfd9d2;cursor:progress}#hb form .hb-go[data-m=wait] svg{animation:hbspin .9s linear infinite}@keyframes hbspin{to{transform:rotate(360deg)}}#hb form.listening input::placeholder{color:#14532d}#hb .hb-wave{flex:none;width:84px;height:28px;display:none}#hb form.listening .hb-wave{display:block}' +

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
      '<canvas class="hb-wave" width="168" height="56" aria-hidden="true"></canvas><button class="hb-go" type="button"></button></form>');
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
      } else { dictStop(true); }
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

    // ---------- Ses: tarayıcının yerleşik konuşma özellikleri kullanılmaz, indirme gerekmez. Ses sitemizin Cloudflare işçisinde işlenir.
    var form = box.querySelector('form'), go = box.querySelector('.hb-go');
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

    var CAN = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (W.AudioContext || W.webkitAudioContext) && W.fetch);
    // Ses sunucuda işlenir: tanıma Cloudflare Workers AI üzerinde Whisper Large v3 Turbo (MIT). İndirme gerekmez.
    function wav(f32) {
      var n = f32.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), o = 0;
      function str(x) { for (var i = 0; i < x.length; i++) v.setUint8(o++, x.charCodeAt(i)); }
      str('RIFF'); v.setUint32(o, 36 + n * 2, true); o += 4; str('WAVEfmt '); v.setUint32(o, 16, true); o += 4;
      v.setUint16(o, 1, true); o += 2; v.setUint16(o, 1, true); o += 2; v.setUint32(o, 16000, true); o += 4; v.setUint32(o, 32000, true); o += 4;
      v.setUint16(o, 2, true); o += 2; v.setUint16(o, 16, true); o += 2; str('data'); v.setUint32(o, n * 2, true); o += 4;
      for (var i = 0; i < n; i++) { var x = Math.max(-1, Math.min(1, f32[i])); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; }
      return b;
    }
    var VE = {
      stt: function (audio) {
        return fetch('/api/stt', { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: wav(audio) })
          .then(function (r) { if (!r.ok) throw new Error('stt ' + r.status); return r.json(); })
          .then(function (j) { return j.text || ''; });
      }
    };

    var actx = null;
    function ac() { if (!actx) actx = new (W.AudioContext || W.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }

    // Mikrofon kaydı ve basit ses etkinliği algılama (konuşma bitince kendiliğinden durur).
    // Mikrofon kaydı ve basit ses etkinliği algılama (konuşma bitince kendiliğinden durur).
    // o.onSeg(ses, bitti) verilirse konuşma kısa duraklamalarla parçalara bölünür ve parça sürerken de ara ara gönderilir.
    function Mic(o) {
      var stream, src, proc, chunks = [], rate = 16000, speaking = false, heard = false, loud = 0, quietMs = 0, spokeMs = 0, waitMs = 0, floor = 0.004, startIdx = 0, done = false;
      var segFrom = -1, segMs = 0, sinceMs = 0;
      function pcm(from, to) {
        from = Math.max(0, from); var n = 0, i;
        for (i = from; i < to; i++) n += chunks[i].length;
        var all = new Float32Array(n), off = 0;
        for (i = from; i < to; i++) { all.set(chunks[i], off); off += chunks[i].length; }
        var r = rate / 16000, m = Math.floor(all.length / r), out = new Float32Array(m);
        for (i = 0; i < m; i++) { var x = i * r, j = Math.floor(x), f = x - j; out[i] = (all[j] || 0) * (1 - f) + (all[j + 1] || 0) * f; }
        return out;
      }
      function closeSeg() { if (segFrom >= 0 && o.onSeg) o.onSeg(pcm(segFrom, chunks.length), true); segFrom = -1; segMs = 0; sinceMs = 0; }
      function finish(ok) {
        if (done) return; done = true;
        try { proc.disconnect(); src.disconnect(); } catch (_) { }
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
        if (ok) closeSeg(); else segFrom = -1;
        o.onEnd(ok && heard ? (o.onSeg ? true : pcm(startIdx - 3, chunks.length)) : null);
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
              if (rms > thr) {
                loud++; quietMs = 0;
                if (loud >= 2) { if (!speaking) { speaking = true; heard = true; startIdx = chunks.length - 2; } if (segFrom < 0) segFrom = chunks.length - 4; }
              } else { loud = 0; if (!speaking) floor = floor * 0.95 + rms * 0.05; quietMs += ms; }
              if (o.onSeg && segFrom >= 0) {
                segMs += ms; sinceMs += ms;
                if ((quietMs > 450 && segMs > 500) || segMs > 9000) closeSeg();
                else if (sinceMs > 900 && quietMs < 300) { sinceMs = 0; o.onSeg(pcm(segFrom, chunks.length), false); }
              }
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

    var BAD = /altyaz[ıi]|abone ol|izlediğiniz için|teşekkürler izlediğiniz|www\.|\.com/i;
    function cleanHeard(t) { t = String(t || '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/\s+/g, ' ').trim(); if (!t || BAD.test(t) || !/[a-zçğıöşü0-9]/i.test(t)) return ''; return t; }
    function noVoice(msg) { push({ t: msg }, true); }
    // Paneldeki sesli not alanları (Calfa Emlak, Keşif Defteri) aynı sunucu tarafı tanımayı kullanır.
    W.CALFA_DICTATE = { CAN: CAN, Mic: Mic, stt: VE.stt, clean: cleanHeard, err: micErr };
    function micErr(e) {
      var n = e && (e.name || e.message || e);
      if (/NotAllowed|Permission|denied/i.test(n)) return 'Mikrofon izni verilmedi. Adres çubuğundaki kilit ya da mikrofon simgesinden izin verip tekrar deneyebilirsin.';
      if (/NotFound|DevicesNotFound/i.test(n)) return 'Bir mikrofon bulamadım. Mikrofonun bağlı olduğundan emin olup tekrar dene.';
      return 'Sesli özellik şu an başlatılamadı. Yazarak sormaya devam edebilirsin.';
    }

    // ---------- Dikte: mikrofon butonu. Konuşmayı yazıya çevirip kutuya yazar, gönderme kararı kullanıcıda.
    // Dikte sırasında sesin yüksekliğine göre kayan dalga çizgileri.
    var wave = box.querySelector('.hb-wave'), wctx = wave.getContext && wave.getContext('2d'), wl = [], wraf = 0;
    function waveDraw() {
      if (!wctx) return;
      var W2 = wave.width, H2 = wave.height, n = 24, bw = W2 / n;
      wctx.clearRect(0, 0, W2, H2); wctx.fillStyle = '#14532d';
      for (var i = 0; i < n; i++) {
        var v = wl[wl.length - n + i] || 0, h = Math.max(4, Math.min(H2, v * H2 * 1.4));
        var x = i * bw + bw * 0.25, w = bw * 0.5, y = (H2 - h) / 2, r = w / 2;
        wctx.globalAlpha = 0.35 + 0.65 * (i / n);
        wctx.beginPath(); wctx.moveTo(x + r, y); wctx.lineTo(x + w - r, y); wctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0); wctx.lineTo(x + w, y + h - r); wctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2); wctx.lineTo(x + r, y + h); wctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI); wctx.lineTo(x, y + r); wctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5); wctx.fill();
      }
      wctx.globalAlpha = 1;
    }
    function waveLevel(l) { wl.push(Math.sqrt(l)); if (wl.length > 60) wl.shift(); if (!wraf) wraf = requestAnimationFrame(function () { wraf = 0; waveDraw(); }); }
    function waveReset() { wl = []; waveDraw(); }
    var dmic = null, dj = null;
    // Konuşurken kelimeler yazı kutusunda belirir: her kısa duraklamada parça kesinleşir, parça sürerken ara sonuç gösterilir.
    function dictStart() {
      if (!CAN) return noVoice('Bu tarayıcı mikrofonla yazmayı desteklemiyor. Güncel Chrome, Edge, Safari ya da Firefox ile deneyebilirsin.');
      dict = 1; setGo(); form.classList.add('listening'); inp.placeholder = 'Dinliyorum… konuşabilirsin';
      var job = dj = { base: inp.value.trim(), segs: [], pending: 0, ended: false, failed: false };
      function show() {
        if (dj !== job) return;
        var t = job.segs.map(function (x) { return x.t; }).filter(Boolean).join(' ');
        inp.value = (job.base ? job.base + ' ' : '') + t; setGo();
        try { inp.scrollLeft = inp.scrollWidth; } catch (_) { }
      }
      function maybeDone() {
        if (!job.ended || job.pending || dj !== job) return;
        dj = null; dictReset(); show(); inp.focus();
        if (job.failed && !job.segs.some(function (x) { return x.t; })) noVoice('Sesini şu an yazıya çeviremedim. Biraz sonra tekrar deneyebilir ya da yazarak sorabilirsin.');
        else if (!job.segs.some(function (x) { return x.t; })) inp.placeholder = 'Anlayamadım, tekrar dener misin?';
      }
      var cur = null;
      dmic = Mic({
        silenceMs: 1800, noSpeechMs: 8000, maxMs: 60000,
        onLevel: waveLevel,
        onSeg: function (audio, final) {
          if (!cur) { cur = { t: '', v: 0, fin: false }; job.segs.push(cur); }
          var seg = cur, v = ++seg.v; if (final) { seg.fin = true; cur = null; }
          job.pending++;
          VE.stt(audio).then(function (t) {
            t = cleanHeard(t);
            if (v >= (seg.shown || 0)) { seg.shown = v; seg.t = t; }
            show();
          }).catch(function () { job.failed = true; }).then(function () { job.pending--; maybeDone(); });
        },
        onEnd: function () {
          dmic = null; waveReset();
          if (dj !== job) return;
          job.ended = true;
          if (job.pending) { dict = 2; setGo(); }
          maybeDone();
        }
      });
      dmic.start().catch(function (e) { dmic = null; dj = null; dictReset(); noVoice(micErr(e)); });
    }
    function dictReset() { dict = 0; form.classList.remove('listening'); inp.placeholder = PH; setGo(); }
    function dictStop(cancel) { if (cancel) dj = null; if (!dmic) { if (cancel && dict) dictReset(); return; } if (cancel) { dict = 0; dmic.abort(); dictReset(); } else dmic.stop(); }

    W.calfaHelp = { open: function () { open(true); }, ask: function (q) { open(true); ask(q); }, answer: answer };
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
