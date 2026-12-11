// Hangi ürün gerçek panelde çalışıyor? Pazarlama sayfalarına rozet ve ürün sayfalarına durum kutusu ekler.
(function () {
  var ST = {
    'soru-cevap.html': ['live', 'sorular'], 'kar-hesabi.html': ['live', 'kar'], 'kampanya-hesaplayici.html': ['live', 'kampanya'],
    'ilan-yazari.html': ['live', 'ilan'], 'calfaya-sor.html': ['live', 'sor'], 'fiyat-alarmi.html': ['live', 'fiyat'],
    'toplu-duzenleme.html': ['live', 'toplu'], 'stok-tahmini.html': ['live', 'stok'], 'haftalik-rapor.html': ['live', 'rapor'],
    'kargo-iade.html': ['live', 'iade'], 'otomatik-kurallar.html': ['live', 'kurallar'], 'sezon-takvimi.html': ['live', 'takvim'],
    'e-ihracat.html': ['live', 'ihracat'], 'mobil-uygulama.html': ['live', 'ozet', 'Paneli telefonunda açıp "Ana ekrana ekle" dersen uygulama gibi çalışır.'],
    'magaza-puani.html': ['part', 'ozet', 'Panelde Calfa\'nın kendi mağaza sağlığı puanı var. Trendyol\'un resmi mağaza puanı API\'de paylaşılmıyor.'],
    'yorum-iade.html': ['part', 'iade', 'İade nedenleri ve AI yorumu panelde. Ürün yorumları Trendyol API\'sinde olmadığı için henüz yok.'],
    'muhasebe-e-fatura.html': ['part', 'satislar', 'Muhasebe dosyası (CSV) panelde. E-fatura kesimi, entegratör bağlantısıyla gelecek.'],
    'anahtar-kelime.html': ['part', 'ilan', 'Arama ifadesi önerileri İlan yazarında. Arama hacmi verisi henüz yok.'],
    'rakip-takibi.html': ['part', 'fiyat', 'Buybox fiyatı ve sıran Fiyat alarmında. Rakip mağaza takibi Trendyol API\'sinde yok.'],
    'ekip-yetkiler.html': ['soon'], 'whatsapp-bildirim.html': ['soon'], 'reklam-yoneticisi.html': ['soon'],
    'pazar-arastirmasi.html': ['soon'], 'studyo.html': ['soon'], 'studyo-video.html': ['soon']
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
