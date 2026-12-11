// Hangi ürün gerçek panelde çalışıyor? Pazarlama sayfalarına rozet ve ürün sayfalarına durum kutusu ekler.
(function () {
  var ST = {
    'soru-cevap.html': ['live', 'sorular'], 'kar-hesabi.html': ['live', 'kar'], 'hakedis-kontrolu.html': ['live', 'hakedis'], 'kampanya-hesaplayici.html': ['live', 'kampanya'],
    'ilan-yazari.html': ['live', 'ilan'], 'calfaya-sor.html': ['live', 'sor'], 'fiyat-alarmi.html': ['live', 'fiyat', 'Gönderdiğin fiyatı 30 dakika içinde tek tıkla geri alabilirsin.'],
    'toplu-duzenleme.html': ['live', 'toplu'], 'stok-tahmini.html': ['live', 'stok'], 'haftalik-rapor.html': ['live', 'rapor'],
    'kargo-iade.html': ['live', 'iade'], 'otomatik-kurallar.html': ['live', 'kurallar', 'Uyarı kuralları ve buybox\'ı taban fiyat ile en az kâr sınırında otomatik geri alan fiyat kuralı panelde.'], 'sezon-takvimi.html': ['live', 'takvim'],
    'e-ihracat.html': ['live', 'ihracat', 'İlan çevirisi, güncel TCMB kuruyla yurt dışı fiyatı ve beden dönüşüm tablosu panelde.'], 'mobil-uygulama.html': ['live', 'mobil', 'Paneli telefonunda açıp "Ana ekrana ekle" dersen uygulama gibi çalışır; anlık bildirimler de gelir.'],
    'magaza-puani.html': ['live', 'puan', 'Puanı etkileyen davranışları (soru süresi, kargo, tedarik, iade) senin verinden ölçer. Trendyol\'un resmi puanı API\'de paylaşılmıyor.'],
    'yorum-iade.html': ['live', 'yorum', 'Trendyol yorumları API\'de paylaşmadığı için yorumları yapıştırıyorsun; iade nedenleri otomatik gelir.'],
    'muhasebe-e-fatura.html': ['live', 'muhasebe', 'KDV özeti, komisyon ve kesinti listesi, satış dosyası panelde. Faturayı Calfa kesmez; listeyi e-fatura entegratörüne ya da muhasebecine verirsin.'],
    'anahtar-kelime.html': ['live', 'kelime', 'Arama hacmini Trendyol paylaşmıyor; önem derecesi tahmindir.'],
    'rakip-takibi.html': ['live', 'rakip', 'Rakip mağazanın adını Trendyol paylaşmıyor; aynı üründeki en iyi fiyatın hareketini izler.'],
    'ekip-yetkiler.html': ['live', 'ekip'], 'whatsapp-bildirim.html': ['live', 'bildirim', 'Panel kapalıyken de telefonuna ve bilgisayarına anlık bildirim gelir; günlük özeti tek dokunuşla WhatsApp\'tan paylaşırsın. Kendiliğinden giden WhatsApp mesajı ücretli API gerektirdiği için onun yerine anlık bildirim kullanılıyor.'],
    'reklam-yoneticisi.html': ['live', 'reklam', 'Reklam raporunu girer ya da CSV yüklersin; Trendyol reklam verisini API\'de paylaşmıyor.'],
    'pazar-arastirmasi.html': ['live', 'arastirma', 'Rakip fiyatlarını yapıştırırsın, dağılımı ve kârlı fiyatı Calfa çıkarır.'],
    'studyo.html': ['live', 'studyo', 'Beyaz fon, stüdyo zemini, gölge, ölçü oku ve Trendyol ölçüsü tarayıcında yapılır. Yapay zekâ sahne arka planı (salon, plaj, mutfak...) günde 10 adet.'],
    'studyo-video.html': ['live', 'video', 'Fotoğraflarından yakınlaşan, geçişli kısa video; ses eklenmez.']
  };
  var LB = { live: 'Panelde', part: 'Panelde, kısmen', soon: 'Yakında' };
  var tag = function (k) { var s = document.createElement('span'); s.className = 'st-b st-' + k; s.textContent = LB[k]; return s; };
  document.querySelectorAll('.mg-row[href]').forEach(function (a) {
    var st = ST[a.getAttribute('href')]; var b = a.querySelector('.mg-t b'); if (st && b && !b.querySelector('.st-b')) b.appendChild(tag(st[0]));
  });
  document.querySelectorAll('.pd').forEach(function (pd) {
    var a = pd.querySelector('a[href$=".html"]'), ask = pd.querySelector('.ask'); if (!a || !ask) return;
    var st = ST[a.getAttribute('href')]; if (st && !ask.querySelector('.st-b')) ask.appendChild(tag(st[0]));
  });
  var me = location.pathname.split('/').pop() || 'index.html', st = ST[me] || ST[me + '.html'];
  var lede = document.querySelector('main h1 ~ .lede') || document.querySelector('h1 ~ .lede');
  if (st && lede && !document.querySelector('.st-box')) {
    var d = document.createElement('div'); d.className = 'st-box st-' + st[0];
    var msg = st[0] === 'live' ? 'Bu araç Calfa panelinde gerçek verinle çalışıyor.' : st[0] === 'part' ? '' : 'Bu araç yakında. Şimdilik örnek panelde nasıl çalışacağını görebilirsin.';
    d.innerHTML = '<b></b><span></span><a></a>';
    d.querySelector('b').textContent = LB[st[0]];
    d.querySelector('span').textContent = st[2] ? (msg ? msg + ' ' : '') + st[2] : msg;
    var l = d.querySelector('a');
    if (st[0] === 'soon') { l.href = 'dashboard.html#demo'; l.textContent = 'Örnek paneli aç'; } else { l.href = 'panel.html#' + st[1]; l.textContent = 'Panelde aç'; }
    lede.parentNode.insertBefore(d, lede.nextSibling);
  }
})();
