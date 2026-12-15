{
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tl = n => n == null ? '-' : n.toLocaleString('tr-TR', {maximumFractionDigits: 2}) + ' TL';
  const tl0 = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
  const tl2 = n => n.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' TL';
  const pc = (a, b) => b ? '%' + (a / b * 100).toLocaleString('tr-TR', {maximumFractionDigits: 1}) : '%0';
  const $ = id => document.getElementById(id);
  const view = $('view');
  const store = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }};
  let ro;
  const mp = m => m === 'Trendyol' ? '<span class="mp"><span class="mk ty" aria-hidden="true">t</span>Trendyol</span>' : m === 'Hepsiburada' ? '<span class="mp"><span class="mk hb" aria-hidden="true">h</span>Hepsiburada</span>' : `<span class="mp"><span class="mk ot" aria-hidden="true">${esc(m[0])}</span>${esc(m)}</span>`;
  const bd = (k, t) => `<span class="bd ${k}">${esc(t)}</span>`;
  const toast = t => { document.querySelectorAll('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); };

  // ---------- drawings (sample product photos, no remote images)
  const ART = {
    shirt: c => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M34 14l-20 10-8 22 14 5 4-9v48h52V42l4 9 14-5-8-22-20-10c-2 7-8 11-16 11s-14-4-16-11z" fill="${c}"/><path d="M50 25v64" stroke="#000" stroke-opacity=".12" stroke-width="1.5"/><circle cx="50" cy="40" r="1.6" fill="#000" fill-opacity=".25"/><circle cx="50" cy="54" r="1.6" fill="#000" fill-opacity=".25"/><circle cx="50" cy="68" r="1.6" fill="#000" fill-opacity=".25"/></svg>`,
    stack: c => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="14" y="58" width="72" height="16" rx="5" fill="${c}"/><rect x="18" y="44" width="64" height="16" rx="5" fill="${c}" opacity=".8"/><rect x="22" y="30" width="56" height="16" rx="5" fill="${c}" opacity=".6"/><path d="M22 38h56M18 52h64M14 66h72" stroke="#fff" stroke-opacity=".5"/></svg>`,
    blanket: c => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="16" y="20" width="68" height="60" rx="8" fill="${c}"/><path d="M16 36h68M16 52h68M16 68h68M32 20v60M50 20v60M68 20v60" stroke="#fff" stroke-opacity=".45"/></svg>`,
    cloth: c => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M12 30h76l-6 44H18z" fill="${c}"/><path d="M12 30h76" stroke="#000" stroke-opacity=".15" stroke-width="2"/><path d="M22 74l-4 10M36 74l-2 10M50 74v10M64 74l2 10M78 74l4 10" stroke="${c}" stroke-width="2"/></svg>`,
    bottle: c => `<svg viewBox="0 0 60 120" aria-hidden="true"><rect x="18" y="4" width="24" height="14" rx="4" fill="#1f2a24"/><rect x="14" y="16" width="32" height="8" rx="3" fill="#3a463f"/><rect x="10" y="22" width="40" height="94" rx="12" fill="${c}"/><rect x="16" y="34" width="5" height="70" rx="2.5" fill="#fff" opacity=".35"/></svg>`
  };
  const cover = (p, cls = 'cov') => p.cover ? `<span class="${cls}" style="background-image:url('${p.cover}')"></span>` : `<span class="${cls}" style="background:${p.bg || '#f4f2ea'}">${ART[p.art](p.c)}</span>`;

  // ---------- sample data
  const P = [
    {sku:'AT-KTN-BEJ', n:'Keten gömlek, bej', cat:'Erkek gömlek', ty:549, hb:559, stock:132, bb:'ok', cost:210, kargo:45, kom:21, src:'api', art:'shirt', c:'#d8c4a0', bg:'#f6f3ec', sold:{ty:158, hb:54}, photos:5,
      title:'Ayşe Tekstil Erkek %100 Keten Gömlek Regular Fit Uzun Kollu Bej', barkod:'8690000412301',
      desc:'%100 keten kumaştan, nefes alan yazlık erkek gömlek. Regular fit kalıp, uzun kol, klasik yaka. Modelin boyu 1.82 m, üzerindeki beden L. 30 derecede yıkayın, ilk yıkamada %2-3 çekme olabilir.',
      attrs:[['Kumaş','%100 keten'],['Kalıp','Regular fit'],['Kol','Uzun kol'],['Yaka','Klasik yaka'],['Renk','Bej'],['Beden','S, M, L, XL']],
      checks:[['ok','Başlık marka, ürün tipi ve cinsiyetle başlıyor'],['ok','5 görsel, ana görsel beyaz fon'],['ok','Özellik alanları başlıkla uyumlu'],['ok','Yasaklı ifade yok'],['warn','Beden tablosunda cm ölçüsü yok; "kalıp küçük" iadelerinin %38\'i buradan geliyor']]},
    {sku:'AT-KTN-HAK', n:'Keten gömlek, haki', cat:'Erkek gömlek', ty:549, hb:559, stock:0, bb:'wait', cost:210, kargo:45, kom:21, src:'api', art:'shirt', c:'#7d8a5c', bg:'#f2f3ee', sold:{ty:71, hb:25}, photos:2,
      title:'Ayşe Tekstil Erkek Keten Gömlek Haki', barkod:'8690000412318',
      desc:'Keten erkek gömlek, haki renk.',
      attrs:[['Kumaş','%100 keten'],['Kalıp','Regular fit'],['Kol','Uzun kol'],['Renk','Haki'],['Beden','S, M, L, XL']],
      checks:[['bad','Stok bitti, ilan iki pazaryerinde de satışa kapalı'],['warn','Sadece 2 görsel var, en az 4 önerilir'],['warn','"Renk fotoğraftan farklı" şikâyetleri bu renkte toplanıyor'],['warn','Açıklama 1 cümle; kumaş, kalıp ve bakım bilgisi yok'],['ok','Yasaklı ifade yok']]},
    {sku:'AT-NVR-RNF', n:'Ranforce nevresim takımı, çift kişilik', cat:'Nevresim takımı', ty:1249, hb:1279, stock:64, bb:'bad', cost:610, kargo:85, kom:21, src:'api', art:'stack', c:'#9fb7c9', bg:'#f1f4f6', sold:{ty:44, hb:31}, photos:6,
      title:'Ayşe Tekstil %100 Pamuk Ranforce Çift Kişilik Nevresim Takımı Mavi Çizgili', barkod:'8690000412325',
      desc:'%100 pamuk ranforce. Set içeriği: 1 nevresim 200 x 220 cm, 1 düz çarşaf 240 x 260 cm, 2 yastık kılıfı 50 x 70 cm. 40 derecede yıkanabilir.',
      attrs:[['Kumaş','%100 pamuk ranforce'],['Boyut','Çift kişilik'],['Nevresim','200 x 220 cm'],['Çarşaf','240 x 260 cm, lastiksiz'],['Yastık kılıfı','2 adet, 50 x 70 cm'],['Renk','Mavi çizgili']],
      checks:[['ok','Set içeriği ve ölçüler açıklamada'],['ok','6 görsel, kumaş yakın planı var'],['bad','Hepsiburada\'da buybox kaybedildi: 1.229 TL\'lik rakip'],['ok','Yasaklı ifade yok'],['ok','Barkod ve kategori özellikleri tam']]},
    {sku:'AT-BBK-MSL', n:'Müslin bebek battaniyesi', cat:'Bebek battaniyesi', ty:329, hb:339, stock:47, bb:'ok', cost:120, kargo:40, kom:19, src:'api', art:'blanket', c:'#e7c3b3', bg:'#faf3ef', sold:{ty:96, hb:38}, photos:4,
      title:'Ayşe Tekstil 4 Katlı Müslin Bebek Battaniyesi 90 x 110 cm Pudra', barkod:'8690000412332',
      desc:'4 kat %100 pamuk müslin. 90 x 110 cm. Her yıkamada daha da yumuşar. 30 derecede yıkayın.',
      attrs:[['Kumaş','%100 pamuk müslin'],['Kat','4 kat'],['Ölçü','90 x 110 cm'],['Renk','Pudra']],
      checks:[['ok','Başlıkta ölçü ve kat sayısı var'],['ok','4 görsel'],['warn','İade süresi ilanda 30 gün, mağaza bilgisinde 14 gün; eşitle'],['ok','Yasaklı ifade yok']]},
    {sku:'AT-HVL-4LU', n:'Pamuklu havlu seti, 4\'lü', cat:'Havlu seti', ty:449, hb:459, stock:88, bb:'ok', cost:175, kargo:50, kom:19, src:'api', art:'stack', c:'#c9b38f', bg:'#f7f4ee', sold:{ty:88, hb:27}, photos:4,
      title:'Ayşe Tekstil %100 Pamuk 4\'lü Havlu Seti 2 Banyo 2 El Havlusu Bej', barkod:'8690000412349',
      desc:'%100 pamuk, 500 gr/m². 2 banyo havlusu 70 x 140 cm, 2 el havlusu 50 x 90 cm.',
      attrs:[['Kumaş','%100 pamuk'],['Gramaj','500 gr/m²'],['İçerik','2 banyo, 2 el havlusu'],['Renk','Bej']],
      checks:[['ok','Gramaj açıklamada var'],['ok','4 görsel'],['ok','Yasaklı ifade yok'],['ok','Buybox sende']]},
    {sku:'AT-MSO-KTN', n:'Keten masa örtüsü, 150 x 220', cat:'Masa örtüsü', ty:389, hb:null, stock:23, bb:'ok', cost:140, kargo:40, kom:19, src:'manual', art:'cloth', c:'#b9a586', bg:'#f6f3ec', sold:{ty:19, hb:0}, photos:3,
      title:'Keten Masa Örtüsü 150 x 220 cm Doğal', barkod:'',
      desc:'Keten görünümlü masa örtüsü, 150 x 220 cm, 6 kişilik masaya uygun.',
      attrs:[['Kumaş','Keten karışımlı'],['Ölçü','150 x 220 cm'],['Renk','Doğal']],
      checks:[['bad','Barkod eksik; Hepsiburada\'da listelemek için gerekli'],['warn','Elle eklendi, API ile eşleşmedi; stok elle güncelleniyor'],['warn','Başlıkta marka yok'],['ok','Yasaklı ifade yok']]}
  ];
  const findP = sku => P.find(p => p.sku === sku);
  const S = [
    ['10 Ara','AT-KTN-BEJ','Trendyol',2,549,'api'],['10 Ara','AT-NVR-RNF','Trendyol',1,1249,'api'],['10 Ara','AT-BBK-MSL','Hepsiburada',1,339,'api'],
    ['9 Ara','AT-HVL-4LU','Trendyol',1,449,'api'],['9 Ara','AT-MSO-KTN','Instagram',2,389,'manual'],['9 Ara','AT-KTN-BEJ','Hepsiburada',1,559,'api'],
    ['8 Ara','AT-NVR-RNF','Hepsiburada',1,1279,'api'],['8 Ara','AT-BBK-MSL','Trendyol',3,329,'api'],['7 Ara','AT-MSO-KTN','Elden satış',1,389,'manual'],['7 Ara','AT-KTN-BEJ','Trendyol',1,549,'api']
  ].map(([d, sku, ch, q, price, src]) => ({d, sku, ch, q, price, src}));
  const calcSale = s => {
    const p = findP(s.sku) || {cost:0, kargo:0, kom:0};
    const ciro = s.price * s.q, mal = p.cost * s.q, kom = ['Trendyol','Hepsiburada'].includes(s.ch) ? ciro * p.kom / 100 : 0, kargo = p.kargo * s.q;
    const gross = ciro - mal - kom - kargo, kdv = Math.max(gross, 0) * 20 / 120;
    return {ciro, mal, kom, kargo, kdv, net: gross - kdv};
  };
  const sum = list => list.map(calcSale).reduce((a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, {ciro:0, mal:0, kom:0, kargo:0, kdv:0, net:0});

  const Q = [
    {id:'q_8f21', mp:'Trendyol', p:'Keten gömlek, bej', q:'1.78 boyum 75 kilo, hangi bedeni almalıyım?', a:'Merhaba! Beden tablomuza göre 1.78 boy ve 75 kilo için L beden öneriyoruz. L bedenin göğüs genişliği 112 cm, boyu 76 cm. Daha bol durmasını istersen XL alabilirsin.', s:'İlan: beden tablosu', st:'wait', t:'12 dk'},
    {id:'q_8f1c', mp:'Hepsiburada', p:'Ranforce nevresim takımı', q:'Çarşaf lastikli mi? Yatağım 160x200.', a:'Merhaba! Bu takımdaki çarşaf lastiksiz düz çarşaftır, ölçüsü 240 x 260 cm. 160 x 200 yatağına rahatça yeter, kenarlardan yaklaşık 40 cm sarkar.', s:'İlan: set içeriği', st:'wait', t:'26 dk'},
    {id:'q_8f0a', mp:'Trendyol', p:'Müslin bebek battaniyesi', q:'Hediye alacağım, iade süresi kaç gün?', a:'', s:'', st:'bad', t:'1 sa', flag:'İlanda 30 gün, mağaza bilgisinde 14 gün iade süresi yazıyor. Cevabı sen yaz.'},
    {id:'q_8ef3', mp:'Trendyol', p:'Pamuklu havlu seti, 4\'lü', q:'Bugün sipariş versem ne zaman kargoya verilir?', a:'Merhaba! Hafta içi 14:00\'e kadar verilen siparişler aynı gün kargoya verilir.', s:'SSS: kargo', st:'auto', t:'2 sa'},
    {id:'q_8ee0', mp:'Hepsiburada', p:'Keten gömlek, bej', q:'Yıkayınca çeker mi?', a:'Merhaba! %100 keten olduğu için ilk yıkamada %2-3 çekebilir. 30 derecede yıkar, orta ısıda ütülersen çekme olmaz.', s:'İlan: bakım bilgisi', st:'ok', t:'3 sa'},
    {id:'q_8ec4', mp:'Trendyol', p:'Müslin bebek battaniyesi', q:'Kaç cm?', a:'Merhaba! Battaniyemiz 90 x 110 cm ölçüsündedir.', s:'İlan: ölçüler', st:'auto', t:'5 sa'}
  ];
  const ST = {wait:['wait','Taslak hazır'], bad:['bad','Bilgi çelişiyor'], ok:['ok','Gönderildi'], auto:['info','Otomatik gönderildi']};
  const RS = window.CALFA_RS || {};
  const R = Object.entries(RS).map(([k, d], i) => ({id:'rs_3' + (9 - i) + 'a', key:k, k:d.name, src:d.rows.length, price:d.price, comp:d.comp, st:'ok', t:['Bugün 09:12','Dün 18:40','8 Ara','6 Ara','5 Ara'][i]}));
  const F = [
    {id:'f1', sku:'AT-NVR-RNF', mp:'Hepsiburada', bb:1229, min:1104, rec:1225},
    {id:'f2', sku:'AT-KTN-BEJ', mp:'Trendyol', bb:529, min:498, rec:null, why:'Rakibin 529 TL\'si yılbaşı kampanyasına bağlı ve 2 gün sonra bitiyor. Şimdi inersen kampanya bitince de düşük fiyatta kalırsın.'},
    {id:'f3', sku:'AT-HVL-4LU', mp:'Trendyol', bb:449, min:402, rec:null, ok:true}
  ];
  const PLANS = {'Başlangıç':1, 'Pro':2, 'İşletme':5};
  const PRICE = {'Başlangıç':'299', 'Pro':'799', 'İşletme':'1.999'};
  const A = {plan:'Pro', stores:[{id:'s1', name:'Ayşe Tekstil', mps:['Trendyol','Hepsiburada'], fresh:false}], cur:'s1'};
  const authName = store.get('calfa-auth');
  if (authName && authName !== '1' && !store.get('calfa-demo')) A.stores[0].name = authName;
  const ini = n => n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toLocaleUpperCase('tr-TR');
  const curStore = () => A.stores.find(s => s.id === A.cur);
  const SD = window.CALFA_STUDIO || {};
  let sp = Object.keys(SD)[0] || 'fil', sf = 'Tümü';
  const grp = l => l === 'Senin fotoğrafın' ? 'Kaynak' : (l.startsWith('Açı') ? 'Açılar' : (/^(Kampanya|Story|Post)$/.test(l) ? 'Kampanya ve sosyal' : 'Modlar'));
  const tcls = f => /^(olcu|aci-seti|renk-varyanti|doku-yakin|duz-serim)$/.test(f) ? ' fit' : /^(story|post)$/.test(f) ? ' fit g' : f === 'kampanya' ? ' top' : '';

  // ---------- sidebar store row
  const paintStore = () => {
    const s = curStore();
    $('ws-name').textContent = s.name; $('ws-av').textContent = ini(s.name); $('ws-plan').textContent = A.plan + ' paketi';
    $('ws-swap').hidden = A.stores.length < 2;
    $('ws-row').classList.toggle('has2', A.stores.length > 1);
  };
  const freshNote = () => curStore().fresh ? `<div class="ai" style="margin-bottom:18px"><b>${esc(curStore().name)} yeni bağlandı.</b> Ürünler ve siparişler eşitleniyor, bu birkaç dakika sürer. Önizlemede Ayşe Tekstil'in örnek verileri gösteriliyor.</div>` : '';

  // ---------- views
  const V = {}, M = {};
  const todayBox = () => {
    const it = [
      [KG.filter(o => o.st === 'late').length, 'sipariş 48 saate yaklaşıyor, kargoya ver', 'kargo', 'bad'],
      [Q.filter(x => x.st === 'wait' || x.st === 'bad').length, 'soru cevap bekliyor', 'sorular', 'wait'],
      [KM.filter(k => !DS.km[k.id]).length, 'kampanya daveti karar bekliyor', 'kampanya', 'wait'],
      [P.filter(p => stk(p).need && !DS.ord.find(o => o.sku === p.sku)).length, 'ürün için tedarik siparişi verilmeli', 'stok', 'wait'],
      [KG.filter(o => o.st === 'iade').length, 'iade talebi incelenmeli', 'kargo', 'info'],
      [KW['AT-KTN-BEJ'].filter(k => k.fit && !hasKw(findP('AT-KTN-BEJ'), k.k, k.w)).length, 'aranan kelime keten gömlek ilanında eksik', 'kelime', 'info'],
      [PU_TODO.filter(t => !DS.puTodo[t[0]]).length, 'mağaza puanı işi açık', 'puan', 'info']
    ].filter(x => x[0]);
    return `<div class="box"><div class="box-h"><h2>Bugün yapılacaklar</h2>${bd(it.length ? 'wait' : 'ok', it.length ? it.length + ' iş' : 'Hepsi tamam')}</div>${it.length ? `<ul class="today">${it.map(([n, t, go, k]) => `<li><a href="#${go}"><span class="bd ${k}">${n}</span><span>${t}</span><span class="go" aria-hidden="true">→</span></a></li>`).join('')}</ul>` : '<p class="muted">Bugün bekleyen iş yok.</p>'}</div>`;
  };
  V.genel = () => `
    <div class="vh"><div><h1>Genel bakış</h1><p>Trendyol ve Hepsiburada, son 30 gün</p></div><a class="btn pri" href="#arastirma">Yeni araştırma</a></div>
    ${kurBanner()}${freshNote()}
    <div class="cards">
      <div class="card"><p class="l">Ciro</p><p class="v">312.480 TL</p><p class="c">+%14 önceki 30 güne göre</p></div>
      <div class="card"><p class="l">Net kâr</p><p class="v">48.536 TL</p><p class="c">Cironun %15,5'i</p></div>
      <div class="card"><p class="l">Ortalama cevap süresi</p><p class="v">38 dk</p><p class="c">12 saat sınırının çok altında</p></div>
      <div class="card"><p class="l">Buybox'ta olan ürün</p><p class="v">4 / 6</p><p class="c down">1 ürün kaybedildi, 1 stok yok</p></div>
    </div>
    ${todayBox()}
    <div class="box"><div class="box-h"><h2>Günlük satış</h2><div class="legend"><span class="lgd ty"><i></i>Trendyol</span><span class="lgd hb"><i></i>Hepsiburada</span></div></div><div class="fig" id="chart" role="img" aria-label="Son 30 günde Trendyol ve Hepsiburada günlük satış tutarı. Trendyol günde 6 ile 9 bin TL, Hepsiburada 2 ile 4 bin TL arasında."></div></div>
    <div class="two">
      <div><div class="box-h"><h2>Son olaylar</h2></div><div class="tbl-wrap"><table><thead><tr><th>Olay</th><th>Kaynak</th><th class="r">Zaman</th></tr></thead><tbody>
        <tr class="click" data-go="fiyat"><td>Buybox kaybedildi: Ranforce nevresim</td><td>${mp('Hepsiburada')}</td><td class="r mono">4 dk</td></tr>
        <tr class="click" data-go="sorular"><td>3 yeni soru, taslaklar hazır</td><td>${mp('Trendyol')}</td><td class="r mono">12 dk</td></tr>
        <tr class="click" data-go="studyo"><td>Stüdyo: 52 görsel hazır</td><td>Calfa</td><td class="r mono">1 sa</td></tr>
        <tr class="click" data-go="urun/AT-KTN-HAK"><td>Stok bitti: Keten gömlek, haki</td><td>${mp('Trendyol')}</td><td class="r mono">2 sa</td></tr>
        <tr class="click" data-go="arastirma"><td>Araştırma tamamlandı: Stanley termos</td><td>Akakçe, Trendyol</td><td class="r mono">3 sa</td></tr>
      </tbody></table></div></div>
      <div><div class="box-h"><h2>Mağaza puanı</h2></div><div class="box" style="margin:0"><p class="big">9,3</p><p class="muted" style="margin-top:6px">Trendyol satıcı puanı, geçen hafta 9,5. En zayıf ölçüt: <b style="color:var(--ink)">kargoya veriş süresi</b>.</p><div class="ai" style="margin-top:14px"><b>Öneri</b><br>Son 7 günde 4 sipariş 48 saati geçti ve dördü de cumartesi öğleden sonra gelmişti. Cumartesi kargo kesim saatini 12:00'ye çekersen bu ölçüt bir hafta içinde toparlanır.</div></div></div>
    </div>`;

  V.arastirma = () => `
    <div class="vh"><div><h1>Araştırma</h1><p>Pazaryerleri ve fiyat karşılaştırma siteleri</p></div></div>
    <form class="filters" id="rs-new"><label class="skip" for="rs-in">Ürün adı</label><input id="rs-in" placeholder="Ürün adı yaz, örneğin: bambu kesme tahtası" autocomplete="off"><button class="btn pri" type="submit">Araştır</button></form>
    <p class="muted" style="margin:-4px 0 14px">Taranır: Trendyol, Hepsiburada, Amazon TR, n11, Akakçe. Örnek araştırmalardaki fiyatlar 10 Aralık 2026'da toplandı.</p>
    <div class="tbl-wrap"><table><thead><tr><th>Ürün</th><th>Kimlik</th><th class="r">Kaynak</th><th class="r">Önerilen fiyat</th><th>Rekabet</th><th>Durum</th><th class="r">Tarih</th></tr></thead><tbody id="rs-rows">${R.map(rowR).join('')}</tbody></table></div>
    <div class="box" style="margin-top:22px" id="rs-detail">${R[0] ? detailR(R[0]) : ''}</div>`;
  function rowR(r){ return `<tr class="click" data-r="${esc(r.id)}"><td>${esc(r.k)}</td><td class="mono muted">${esc(r.id)}</td><td class="r">${r.src}</td><td class="r">${esc(r.price)}</td><td>${esc(r.comp)}</td><td>${r.st === 'ok' ? bd('ok','Tamamlandı') : bd('wait','Taranıyor')}</td><td class="r mono muted">${esc(r.t)}</td></tr>`; }
  function detailR(r){
    const d = RS[r.key];
    if (!d) return `<div class="box-h"><h2>${esc(r.k)}</h2>${bd('info','Örnek sonuç')}</div><p class="muted">Önizlemede yeni aramalar gerçek kaynaklara gitmez. Gerçekte Calfa bu ürün için pazaryerlerini ve Akakçe'yi tarar, teklifleri bu tabloda listeler.</p>`;
    const min = Math.min(...d.rows.map(x => x[1]).filter(x => x != null));
    return `<div class="box-h"><h2>${esc(d.name)}</h2>${bd('ok','Tamamlandı')}</div>
      <div class="tbl-wrap"><table><thead><tr><th>Kaynak</th><th class="r">En düşük fiyat</th><th class="r">Teklif</th></tr></thead><tbody>
      ${d.rows.map(x => `<tr${x[1] === min ? ' class="hl"' : ''}><td>${esc(x[0])}</td><td class="r">${x[1] == null ? 'Yok' : tl2(x[1])}</td><td class="r muted">${esc(x[2])}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="mini-cards"><div><small>Önerilen fiyat</small><b>${esc(d.price)}</b></div><div><small>Piyasa aralığı</small><b>${esc(d.range)}</b></div><div><small>Rekabet</small><b>${esc(d.comp)}</b></div><div><small>Akakçe teklif</small><b>${d.offers}</b></div></div>
      <div class="ai" style="margin-top:14px"><b>Calfa özeti</b><br>${esc(d.note)}</div>`;
  }

  V.studyo = () => `
    <div class="vh"><div><h1>Stüdyo</h1><p>Ürün fotoğrafından pazaryerine hazır görseller. 4 ürün, 52 görsel.</p></div><a class="btn" href="assets/studio-presets.json" download="calfa-studyo-ayarlari.json">Mod ayarları (JSON)</a></div>
    <label class="drop" id="drop"><span><b>Fotoğraf yükle</b><br><span class="muted">Telefonla çekilmiş bir ürün fotoğrafı yeter. JPG veya PNG.</span></span><span class="btn">Dosya seç</span><input type="file" accept="image/*" id="file" class="skip"></label>
    <div class="filters"><div class="seg" role="group" aria-label="Ürün">${Object.entries(SD).map(([k,v]) => `<button type="button" aria-pressed="${k===sp}" data-sp="${k}">${esc(v.name)}</button>`).join('')}</div></div>
    <div class="filters"><div class="seg" role="group" aria-label="Görsel türü">${['Tümü','Açılar','Modlar','Kampanya ve sosyal'].map(m => `<button type="button" aria-pressed="${m===sf}" data-f="${m}">${m}</button>`).join('')}</div></div>
    <form class="box gen" id="gen" novalidate><div class="box-h"><b>Yeni görsel üret</b><span class="muted">Mod ana ayardır, kendi isteğini üstüne yazarsın</span></div>
      <div class="gen-g"><label>Mod<select id="gen-m">${PR.filter(m => !m.applies_to || m.applies_to.includes('x')).map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('')}</select></label>
      <label>Kendi prompt'un<textarea id="gen-p" rows="3" maxlength="600" placeholder="Örn: ürünü 30° sağa çevir, ahşap masa üstünde, yanında bir fincan kahve"></textarea><span class="help" id="gen-c">0 / 600</span></label></div>
      <details class="gen-d"><summary>Gönderilecek prompt</summary><pre id="gen-out"></pre></details>
      <div class="acts"><span class="muted">${esc((SD[sp] || {}).name || '')} için üretilir</span><button class="btn pri" type="submit">Üret</button></div></form>
    <div class="gal" id="gal">${galHtml()}</div>`;
  const PR = window.CALFA_PRESETS || [];
  let queued = [];
  const loadP = () => { try { return JSON.parse(localStorage.getItem('calfa-prompts') || '{}'); } catch (e) { return {}; } };
  const saveP = o => { try { localStorage.setItem('calfa-prompts', JSON.stringify(o)); } catch (e) {} };
  const genOut = () => {
    const m = PR.find(x => x.id === ($('gen-m') || {}).value); if (!m) return;
    const u = $('gen-p').value.trim(); $('gen-c').textContent = u.length + ' / 600';
    $('gen-out').textContent = m.prompt.replace('{product}', (SD[sp] || {}).name || 'ürün') + (u ? '\nKullanıcı isteği: ' + u : '') + '\nKurallar: ' + m.rules.join('; ') + '. Ürünün şekli, rengi, yazısı ve logosu değişmez.';
  };
  let uploads = [];
  function galHtml(){
    const up = uploads.map(u => `<div class="tile"><div class="img" style="background-image:url('${u}')"></div><div class="meta"><span>Yüklendi</span>${bd('wait','Sırada')}</div></div>`).join('');
 const P_ = SD[sp]; if (!P_) return up;
    const qd = queued.filter(q => q.sp === sp).map(q => `<div class="tile"><div class="img ph q"><span>${esc(q.p || 'Mod ayarıyla')}</span></div><div class="meta"><span>${esc(q.name)}</span>${bd('wait','Sırada')}</div></div>`).join('');
    return up + qd + P_.files.filter(x => sf === 'Tümü' || grp(x.label) === sf).map(x => `<div class="tile"><div class="img ph${tcls(x.file)}"><img src="assets/studio/${sp}/${x.file}.jpg" alt="${esc(P_.name)}, ${esc(x.label.toLowerCase())}" loading="lazy"></div><div class="meta"><span>${esc(x.label)}</span>${x.file === 'referans' ? bd('wait','Kaynak') : bd('ok','Hazır')}</div></div>`).join('');
  }

  // products
  let pf = 'Tümü';
  const bbBadge = p => p.stock === 0 ? bd('wait','Stok yok') : p.bb === 'bad' ? bd('bad','Kaybedildi') : bd('ok','Sende');
  const pRows = () => { const list = P.filter(p => pf === 'Tümü' || (pf === 'Elle eklenen' ? p.src === 'manual' : p.src === 'api')); return list.map(p => `<tr class="click" data-go="urun/${esc(p.sku)}" tabindex="0"><td><span class="pc">${cover(p)}<span>${esc(p.n)}<small>${esc(p.cat)}</small></span></span></td><td class="mono muted">${esc(p.sku)}</td><td class="r">${tl(p.ty)}</td><td class="r">${p.hb == null ? '<span class="muted">Listede yok</span>' : tl(p.hb)}</td><td class="r">${p.stock === 0 ? '<span style="color:var(--red)">0</span>' : p.stock}</td><td>${bbBadge(p)}</td><td>${p.src === 'api' ? bd('info','API') : bd('wait','Elle')}</td></tr>`).join(''); };
  V.urunler = () => {
    const list = P.filter(p => pf === 'Tümü' || (pf === 'Elle eklenen' ? p.src === 'manual' : p.src === 'api'));
    return `
    <div class="vh"><div><h1>Ürünler</h1><p>İki pazaryerindeki katalog, tek listede. API ile gelmeyen ürünleri elle ekleyebilirsin.</p></div><button class="btn pri" type="button" data-m="addp">Ürün ekle</button></div>
    ${freshNote()}
    <div class="filters"><div class="seg" role="group" aria-label="Kaynak">${['Tümü','API ile gelen','Elle eklenen'].map(m => `<button type="button" aria-pressed="${m===pf}" data-pf="${m}">${m}</button>`).join('')}</div></div>
    <div class="tbl-wrap"><table><thead><tr><th>Ürün</th><th>Stok kodu</th><th class="r">Trendyol</th><th class="r">Hepsiburada</th><th class="r">Stok</th><th>Buybox</th><th>Kaynak</th></tr></thead><tbody id="p-rows">
    ${pRows()}
    </tbody></table></div>`;
  };
  const photoSet = p => {
    const base = [[p.bg || '#f4f2ea', 'Ana görsel, beyaz fon'], ['radial-gradient(circle at 50% 30%,#ffffff,#e9e5da)','Yakın plan'], ['linear-gradient(180deg,#eadfc9 0 64%,#b88d61 64%)','Yaşam alanı'], ['#eef3f0','Renk seçenekleri'], ['#f7f6f1','Ölçü tablosu'], ['#f1f4f6','Paket içeriği']].slice(0, p.photos);
    const coverFig = p.cover ? `<figure class="ph main"><span class="phi" style="background-image:url('${p.cover}')"></span><figcaption>Kapak</figcaption></figure>` : '';
    const up = (p.uploads || []).map(u => `<figure class="ph"><span class="phi" style="background-image:url('${u}')"></span><figcaption>Yüklendi</figcaption></figure>`).join('');
    return coverFig + base.map((b, i) => `<figure class="ph${i === 0 && !p.cover ? ' main' : ''}"><span class="phi" style="background:${b[0]}">${b[1] === 'Ölçü tablosu' ? '<span class="tblart">S M L XL<br>104 108 112 116</span>' : ART[p.art](p.c)}</span><figcaption>${b[1]}</figcaption></figure>`).join('') + up;
  };
  V.urun = sku => {
    const p = findP(sku); if (!p) return V.urunler();
    const nOk = p.checks.filter(c => c[0] === 'ok').length;
    return `
    <div class="vh"><div><p class="crumb"><a href="#urunler">Ürünler</a> / ${esc(p.sku)}</p><h1>${esc(p.n)}</h1><p>${esc(p.cat)}, ${p.src === 'api' ? 'API ile eşitleniyor' : 'elle eklendi'}</p></div><div class="acts"><label class="btn">Fotoğraf ekle<input type="file" accept="image/*" class="skip" data-pup="${esc(p.sku)}"></label><button class="btn pri" type="button" data-ilan="${esc(p.sku)}">İlan yazarıyla iyileştir</button></div></div>
    <div class="pdx">
      <div><div class="phs">${photoSet(p)}</div></div>
      <div class="pdx-r">
        <div class="box"><div class="box-h"><h2>Kontroller</h2>${bd(nOk === p.checks.length ? 'ok' : 'wait', nOk + ' / ' + p.checks.length + ' uygun')}</div><ul class="cks">${p.checks.map(c => `<li class="ck ${c[0]}"><i aria-hidden="true">${c[0] === 'ok' ? '✓' : '!'}</i><span>${esc(c[1])}</span></li>`).join('')}</ul></div>
        <div class="box"><div class="box-h"><h2>Fiyat ve stok</h2></div><dl class="kv2"><dt>Trendyol</dt><dd>${tl(p.ty)}</dd><dt>Hepsiburada</dt><dd>${p.hb == null ? 'Listede yok' : tl(p.hb)}</dd><dt>Stok</dt><dd>${p.stock}</dd><dt>Buybox</dt><dd>${bbBadge(p)}</dd><dt>Son 30 gün satış</dt><dd>${p.sold.ty + p.sold.hb} adet</dd><dt>Maliyet</dt><dd>${tl(p.cost)}</dd></dl></div>
      </div>
    </div>
    <div class="box"><div class="box-h"><h2>Başlık</h2><span class="muted">${p.title.length} karakter</span></div><p class="pt">${esc(p.title)}</p></div>
    <div class="box"><div class="box-h"><h2>Açıklama</h2></div><p>${esc(p.desc)}</p></div>
    <div class="box"><div class="box-h"><h2>Özellikler</h2></div><dl class="kv2 wide">${p.attrs.map(a => `<dt>${esc(a[0])}</dt><dd>${esc(a[1])}</dd>`).join('')}<dt>Barkod</dt><dd>${p.barkod ? esc(p.barkod) : '<span style="color:var(--red)">Eksik</span>'}</dd><dt>Stok kodu</dt><dd class="mono">${esc(p.sku)}</dd></dl></div>`;
  };

  // questions
  let qf = 'Tümü', qs = '';
  V.sorular = () => `
    <div class="vh"><div><h1>Sorular</h1><p>Trendyol ve Hepsiburada müşteri soruları</p></div></div>
    <div class="filters"><label class="skip" for="q-s">Ara</label><input id="q-s" placeholder="Soru veya ürün ara" value="${esc(qs)}"><div class="seg" role="group" aria-label="Durum">${['Tümü','Taslak hazır','Bilgi çelişiyor','Gönderildi'].map(m => `<button type="button" aria-pressed="${m===qf}" data-qf="${m}">${m}</button>`).join('')}</div></div>
    <div class="tbl-wrap"><table><thead><tr><th>Soru</th><th>Pazaryeri</th><th>Ürün</th><th>Durum</th><th class="r">Zaman</th></tr></thead><tbody id="q-rows">${qRows()}</tbody></table></div>`;
  function qRows(only){
    const rows = Q.filter(x => (!only || x.mp === only) && (only || qf === 'Tümü' || ST[x.st][1].startsWith(qf.split(' ')[0])) && (only || !qs || (x.q + x.p).toLocaleLowerCase('tr-TR').includes(qs.toLocaleLowerCase('tr-TR'))));
    if (!rows.length) return '<tr><td colspan="5" class="empty">Bu filtrede soru yok.</td></tr>';
    return rows.map(x => `<tr class="click" data-q="${x.id}" tabindex="0"><td class="wrap">${esc(x.q)}</td><td>${mp(x.mp)}</td><td class="muted">${esc(x.p)}</td><td>${bd(...ST[x.st])}</td><td class="r mono muted">${esc(x.t)}</td></tr>`).join('');
  }

  // price alarms
  V.fiyat = () => `
    <div class="vh"><div><h1>Fiyat alarmları</h1><p>Buybox ve rakip fiyat değişiklikleri</p></div></div>
    <div class="tbl-wrap"><table><thead><tr><th>Ürün</th><th>Pazaryeri</th><th class="r">Senin fiyatın</th><th class="r">Buybox fiyatı</th><th class="r">Alt sınır</th><th class="r">Öneri</th><th></th></tr></thead><tbody>
      ${F.map(f => { const p = findP(f.sku), mine = f.mp === 'Trendyol' ? p.ty : p.hb, won = f.ok || (f.rec && mine <= f.rec); return `<tr id="row-${f.id}"><td>${esc(p.n)}</td><td>${mp(f.mp)}</td><td class="r">${tl(mine)}</td><td class="r">${tl(f.bb)}</td><td class="r">${tl(f.min)}</td><td class="r">${won ? bd('ok','Buybox sende') : f.rec ? tl(f.rec) : 'Bekle'}</td><td class="r">${won ? '' : f.rec ? `<button class="btn pri" type="button" data-apply="${f.id}">Uygula</button>` : `<button class="btn" type="button" data-why="${f.id}">Neden?</button>`}</td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="ai" style="margin-top:14px" id="why"><b>Calfa notu</b><br>Ranforce nevresimde 1.225 TL'ye inersen Hepsiburada buybox'ı geri gelir. Bu fiyatta komisyon, kargo ve KDV sonrası birim net kârın 227 TL kalır; 150 TL'lik alt sınırının üstündesin. Rakip 1.104 TL'nin altına inerse takip etmem, sana sorarım.</div>`;

  // profit
  const segPress = b => { b.closest('.seg').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  let kMode = 'Tümü';
  const kRows = () => { const list = S.filter(s => kMode === 'Tümü' || (kMode === 'API' ? s.src === 'api' : s.src === 'manual')); return list.map(s => { const p = findP(s.sku), c = calcSale(s); return `<tr><td class="mono">${esc(s.d)}</td><td><span class="pc">${cover(p, 'cov sm')}${esc(p.n)}</span></td><td>${mp(s.ch)}</td><td class="r">${s.q}</td><td class="r">${tl0(c.ciro)}</td><td class="r">${tl0(c.net)}</td><td>${s.src === 'api' ? bd('info','API') : bd('wait','Elle')}</td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Satış yok.</td></tr>'; };
  V.kar = () => {
    const t = sum(S), list = S.filter(s => kMode === 'Tümü' || (kMode === 'API' ? s.src === 'api' : s.src === 'manual'));
    const parts = [['Ürün maliyeti', t.mal, 'c1'], ['Komisyon', t.kom, 'c2'], ['Kargo', t.kargo, 'c3'], ['Ödenecek KDV', t.kdv, 'c4'], ['Net kâr', t.net, 'c5']];
    return `
    <div class="vh"><div><h1>Kâr hesabı</h1><p>Ürününü kaydet, satışlar API'den ya da elle gelsin, gerçek kârını gör</p></div></div>
    <div class="box"><div class="box-h"><h2>Hesapla ve kaydet</h2><span class="muted">Tutarları KDV dahil gir</span></div>
    <form class="calc" id="calc" novalidate>
      <div class="in">
        <label class="full">Ürün adı<input id="c-ad" placeholder="Örneğin: Keten yastık kılıfı, 2'li" autocomplete="off"></label>
        <div class="full ph-in"><span class="lbl">Fotoğraf</span><span class="ph-pick"><span id="c-prev" class="cov sm"></span><label class="btn">Fotoğraf seç<input type="file" accept="image/*" id="c-foto" class="skip"></label></span></div>
        ${[['fiyat','Satış fiyatı (TL)',499],['maliyet','Ürün maliyeti (TL)',210],['kom','Komisyon (%)',21],['kargo','Kargo (TL)',45]].map(x => `<label>${x[1]}<input id="c-${x[0]}" type="number" inputmode="decimal" value="${x[2]}" min="0"></label>`).join('')}
        <label class="full">KDV (%)<span class="kdv-row"><input id="c-kdv" type="number" inputmode="decimal" value="20" min="0"><button class="btn pri" type="submit" id="c-go">Hesapla <kbd>Enter ↵</kbd></button></span></label>
      </div>
      <div aria-live="polite"><p class="muted">Ürün başına net kâr</p><p class="big" id="c-net"></p><div class="brk" id="c-br"></div><button class="btn" type="button" id="c-save" style="margin-top:14px">Ürünü kaydet</button><p class="muted" id="c-msg" style="margin-top:8px;min-height:1lh"></p></div>
    </form></div>
    <div class="box"><div class="box-h"><h2>Satış toplamı</h2><span class="muted">${S.length} satış, ${S.reduce((a, s) => a + s.q, 0)} adet</span></div>
      <div class="tot">${[['Ciro', t.ciro, '']].concat(parts).map(([n, v, c]) => `<div class="tc ${c}"><small>${n}</small><b>${tl0(v)}</b><span>${c ? pc(v, t.ciro) + ' ciro' : '%100'}</span></div>`).join('')}</div>
      <div class="stack" role="img" aria-label="Cironun dağılımı: maliyet ${pc(t.mal, t.ciro)}, komisyon ${pc(t.kom, t.ciro)}, kargo ${pc(t.kargo, t.ciro)}, KDV ${pc(t.kdv, t.ciro)}, net kâr ${pc(t.net, t.ciro)}">${parts.map(p => `<i class="${p[2]}" style="flex:${Math.max(p[1], 0)}"></i>`).join('')}</div>
    </div>
    <div class="two k1">
      <div><div class="box-h"><h2>Satışlar</h2><div class="acts"><div class="seg" role="group" aria-label="Kaynak">${['Tümü','API','Elle'].map(m => `<button type="button" aria-pressed="${m===kMode}" data-km="${m}">${m}</button>`).join('')}</div><button class="btn pri" type="button" data-m="sale">Satış ekle</button></div></div>
      <div class="tbl-wrap"><table><thead><tr><th>Tarih</th><th>Ürün</th><th>Kanal</th><th class="r">Adet</th><th class="r">Ciro</th><th class="r">Net kâr</th><th>Kaynak</th></tr></thead><tbody id="k-rows">
      ${kRows()}
      </tbody></table></div></div>
      <div><div class="box-h"><h2>Kayıtlı ürünler</h2></div><div class="tbl-wrap"><table><thead><tr><th>Ürün</th><th class="r">Birim net</th><th></th></tr></thead><tbody>
      ${P.map(p => { const c = calcSale({sku:p.sku, ch:'Trendyol', q:1, price:p.ty}); return `<tr><td><span class="pc">${cover(p, 'cov sm')}${esc(p.n)}</span></td><td class="r">${tl0(c.net)}</td><td class="r"><button class="btn" type="button" data-m="sale" data-sku="${esc(p.sku)}">Satış ekle</button></td></tr>`; }).join('')}
      </tbody></table></div><p class="muted" style="margin-top:8px">Birim net, Trendyol fiyatı ve komisyonuyla hesaplanır.</p></div>
    </div>`;
  };

  // marketplace pages
  const MPD = {
    trendyol: {n:'Trendyol', k:'ty', id:'847219', score:'9,3', prev:'9,5', rating:'4,6', reviews:'1.284', ciro:228460, net:35140, orders:497, qtime:'34 dk', qcount:158,
      api:[['Mağaza adı','Ayşe Tekstil'],['Satıcı ID','847219'],['API Key','tY7k••••••••••••Qm2'],['API Secret','••••••••••••••••••••'],['Entegrasyon referans kodu','a91f••••-••••-2c07'],['İzinler','ürün, fiyat ve stok, sipariş, soru-cevap'],['Son eşitleme','2 dk önce']],
      dist:[[5,71],[4,17],[3,6],[2,3],[1,3]], rev:[['Keten gömlek, bej',5,'Kumaşı çok güzel, yazın terletmiyor. L aldım tam oldu.','9 Ara'],['Ranforce nevresim',4,'Kaliteli ama çarşaf lastikli sanmıştım, açıklamayı okumamışım.','8 Ara'],['Keten gömlek, haki',2,'Renk fotoğraftakinden daha koyu geldi.','6 Ara'],['Müslin battaniye',5,'Yıkadıkça yumuşuyor, hediye paketi de çok şıktı.','5 Ara']]},
    hepsiburada: {n:'Hepsiburada', k:'hb', id:'a3f2••••-••••-91c0', score:'9,1', prev:'9,1', rating:'4,5', reviews:'402', ciro:84020, net:13396, orders:187, qtime:'46 dk', qcount:56,
      api:[['Mağaza adı','Ayşe Tekstil'],['Merchant ID','a3f2••••-••••-91c0'],['Kullanıcı adı','aysetekstil_api'],['Şifre / Secret','••••••••••••••••'],['İzinler','ürün, fiyat ve stok, sipariş, soru-cevap'],['Son eşitleme','4 dk önce']],
      dist:[[5,66],[4,19],[3,7],[2,4],[1,4]], rev:[['Ranforce nevresim',5,'Ölçüler yazdığı gibi, kumaşı kalın.','9 Ara'],['Keten gömlek, bej',3,'Güzel ama bir beden küçük geldi.','7 Ara'],['Havlu seti',5,'Çok emici, renkleri solmadı.','4 Ara']]}
  };
  let mpTab = 'Genel';
  const mpPage = key => {
    const m = MPD[key], prods = P.filter(p => key === 'trendyol' ? p.ty != null : p.hb != null), sales = S.filter(s => s.ch === m.n), t = sum(sales);
    const tabs = ['Genel','Ürünler','Satışlar','Yorumlar','Soru-cevap','API bilgileri'];
    let body = '';
    if (mpTab === 'Genel') body = `
      <div class="cards">
        <div class="card"><p class="l">Satıcı puanı</p><p class="v">${m.score}</p><p class="c${m.prev !== m.score ? ' down' : ''}">${m.prev !== m.score ? 'Geçen hafta ' + m.prev : 'Değişmedi'}</p></div>
        <div class="card"><p class="l">Ürün yorumları</p><p class="v">${m.rating} / 5</p><p class="c">${m.reviews} yorum</p></div>
        <div class="card"><p class="l">Ciro, 30 gün</p><p class="v">${tl0(m.ciro)}</p><p class="c">${m.orders} sipariş</p></div>
        <div class="card"><p class="l">Net kâr, 30 gün</p><p class="v">${tl0(m.net)}</p><p class="c">Cironun ${pc(m.net, m.ciro)}'i</p></div>
      </div>
      <div class="two"><div><div class="box-h"><h2>En çok satanlar</h2></div><div class="tbl-wrap"><table><thead><tr><th>Ürün</th><th class="r">30 gün</th><th>Buybox</th></tr></thead><tbody>${prods.slice().sort((a, b) => b.sold[m.k] - a.sold[m.k]).slice(0, 5).map(p => `<tr class="click" data-go="urun/${esc(p.sku)}"><td><span class="pc">${cover(p, 'cov sm')}${esc(p.n)}</span></td><td class="r">${p.sold[m.k]} adet</td><td>${bbBadge(p)}</td></tr>`).join('')}</tbody></table></div></div>
      <div><div class="box-h"><h2>Soru-cevap</h2></div><div class="box" style="margin:0"><p class="big">${m.qtime}</p><p class="muted" style="margin-top:6px">Ortalama cevap süresi, bu ay ${m.qcount} soru. ${Q.filter(q => q.mp === m.n && (q.st === 'wait' || q.st === 'bad')).length} soru onayını bekliyor.</p><button class="btn" type="button" data-mt="Soru-cevap" style="margin-top:12px">Sorulara git</button></div></div></div>`;
    if (mpTab === 'Ürünler') body = `<div class="tbl-wrap"><table><thead><tr><th>Ürün</th><th class="r">Fiyat</th><th class="r">Stok</th><th class="r">30 gün satış</th><th>Buybox</th></tr></thead><tbody>${prods.map(p => `<tr class="click" data-go="urun/${esc(p.sku)}"><td><span class="pc">${cover(p, 'cov sm')}${esc(p.n)}</span></td><td class="r">${tl(key === 'trendyol' ? p.ty : p.hb)}</td><td class="r">${p.stock}</td><td class="r">${p.sold[m.k]}</td><td>${bbBadge(p)}</td></tr>`).join('')}</tbody></table></div>`;
    if (mpTab === 'Satışlar') body = `<div class="tbl-wrap"><table><thead><tr><th>Tarih</th><th>Ürün</th><th class="r">Adet</th><th class="r">Ciro</th><th class="r">Komisyon</th><th class="r">Kargo</th><th class="r">Net kâr</th></tr></thead><tbody>${sales.map(s => { const c = calcSale(s), p = findP(s.sku); return `<tr><td class="mono">${esc(s.d)}</td><td>${esc(p.n)}</td><td class="r">${s.q}</td><td class="r">${tl0(c.ciro)}</td><td class="r">${tl0(c.kom)}</td><td class="r">${tl0(c.kargo)}</td><td class="r">${tl0(c.net)}</td></tr>`; }).join('')}<tr class="sumrow"><td colspan="3">Toplam</td><td class="r">${tl0(t.ciro)}</td><td class="r">${tl0(t.kom)}</td><td class="r">${tl0(t.kargo)}</td><td class="r">${tl0(t.net)}</td></tr></tbody></table></div><p class="muted" style="margin-top:8px">Satışlar ${m.n} API'sinden otomatik gelir.</p>`;
    if (mpTab === 'Yorumlar') body = `<div class="two"><div class="box" style="margin:0"><p class="big">${m.rating}</p><p class="muted">${m.reviews} yorum</p><ul class="dist">${m.dist.map(([s, p]) => `<li><span>${s} yıldız</span><i style="--w:${p}%"></i><b>%${p}</b></li>`).join('')}</ul></div>
      <div><ul class="revs">${m.rev.map(r => `<li><div><b>${esc(r[0])}</b><span class="stars" aria-label="${r[1]} yıldız">${'★'.repeat(r[1])}${'☆'.repeat(5 - r[1])}</span><span class="muted mono">${esc(r[3])}</span></div><p>${esc(r[2])}</p></li>`).join('')}</ul>
      <div class="ai" style="margin-top:12px"><b>Calfa özeti</b><br>Olumsuz yorumların çoğu beden ve renkle ilgili. Keten gömleğin beden tablosuna cm ölçüsü ekle, haki rengin fotoğrafını gün ışığında yeniden çek. Nevresimde "lastikli sandım" yorumu için başlığa "lastiksiz çarşaf" ekle.</div></div></div>`;
    if (mpTab === 'Soru-cevap') body = `<div class="tbl-wrap"><table><thead><tr><th>Soru</th><th>Pazaryeri</th><th>Ürün</th><th>Durum</th><th class="r">Zaman</th></tr></thead><tbody>${qRows(m.n)}</tbody></table></div>`;
    if (mpTab === 'API bilgileri') body = `<div class="box"><div class="box-h"><h2>Bağlantı</h2>${bd('ok','Bağlı')}</div><dl class="kv2 wide">${m.api.map(a => `<dt>${esc(a[0])}</dt><dd class="mono">${esc(a[1])}</dd>`).join('')}</dl>
      <div class="acts" style="margin-top:16px"><button class="btn" type="button" data-test>Bağlantıyı test et</button><button class="btn" type="button" data-m="api" data-mpk="${key}">Bilgileri güncelle</button><button class="btn danger" type="button" data-m="revoke" data-mpk="${key}">Erişimi kaldır</button></div></div>
      <p class="muted">API bilgileri şifreli saklanır, ekranda maskeli gösterilir. ${m.n} satıcı panelindeki entegrasyon bilgileri sayfasından alırsın.</p>`;
    return `
    <div class="vh"><div class="mph"><span class="mk ${m.k} lg" aria-hidden="true">${m.k === 'ty' ? 't' : 'h'}</span><div><h1>${m.n} mağazası</h1><p>${esc(curStore().name)}, satıcı ID ${esc(m.id)}, son eşitleme ${key === 'trendyol' ? '2' : '4'} dk önce</p></div></div>${bd('ok','Bağlı')}</div>
    ${freshNote()}
    <div class="tabs" role="tablist" aria-label="${m.n} bölümleri">${tabs.map(x => `<button type="button" role="tab" aria-selected="${x === mpTab}" data-mt="${x}">${x}</button>`).join('')}</div>
    <div class="tabp">${body}</div>`;
  };
  V.trendyol = () => mpPage('trendyol');
  V.hepsiburada = () => mpPage('hepsiburada');


  // ---------- yeni araçlar ve tam demo entegrasyonu
  const tg2 = (k, t) => bd(k, t);
  const tbl = (head, rows, id = '') => `<div class="tbl-wrap"><table><thead><tr>${head.map(h => `<th${h[0] === '>' ? ' class="r"' : ''}>${h.replace(/^>/, '')}</th>`).join('')}</tr></thead><tbody${id ? ` id="${id}"` : ''}>${rows.join('')}</tbody></table></div>`;
  const DS = (() => { try { return JSON.parse(store.get('calfa-ds') || '{}'); } catch (e) { return {}; } })();
  const dsave = () => store.set('calfa-ds', JSON.stringify(DS));
  const cards = list => `<div class="cards">${list.map(([l, v, c, dn]) => `<div class="card"><p class="l">${l}</p><p class="v">${v}</p><p class="c${dn ? ' down' : ''}">${c}</p></div>`).join('')}</div>`;
  const note = (h, t, id = '') => `<div class="ai" style="margin-top:14px"${id ? ` id="${id}"` : ''}><b>${h}</b><br>${t}</div>`;
  const pick = (attr, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, n]) => `<button type="button" aria-pressed="${k === cur}" ${attr}="${esc(k)}">${esc(n)}</button>`).join('')}</div>`;
  const short = p => p.n.replace(/, .*$/, '').replace(' takımı', '');

  // İlan yazarı
  const SUG = {
    'AT-KTN-BEJ': {t:'Ayşe Tekstil Erkek %100 Keten Gömlek Regular Fit Uzun Kollu Yazlık Bej', d:'%100 keten kumaştan, nefes alan yazlık erkek gömlek. Regular fit kalıp, uzun kol, klasik yaka. Beden tablosu: S göğüs 104 cm, M 108 cm, L 112 cm, XL 116 cm. Arada kalırsan bir büyük beden al. Modelin boyu 1.82 m, üzerindeki beden L. 30 derecede yıkayın, ilk yıkamada %2-3 çekme olabilir.'},
    'AT-KTN-HAK': {t:'Ayşe Tekstil Erkek %100 Keten Gömlek Regular Fit Uzun Kollu Haki', d:'%100 keten kumaştan erkek gömlek, haki renk. Regular fit kalıp, uzun kol, klasik yaka. Renk gün ışığında çekilen fotoğraftaki gibidir; ekran ayarına göre biraz daha açık görünebilir. 30 derecede yıkayın, orta ısıda ütüleyin.'},
    'AT-NVR-RNF': {t:'Ayşe Tekstil %100 Pamuk Ranforce Çift Kişilik Nevresim Takımı 200x220 Mavi Çizgili', d:'%100 pamuk ranforce. Set içeriği: 1 nevresim 200 x 220 cm, 1 düz çarşaf 240 x 260 cm (lastiksiz), 2 yastık kılıfı 50 x 70 cm. 160 x 200 ve 180 x 200 yataklara uygundur. 40 derecede yıkanabilir, çekmez.'},
    'AT-BBK-MSL': {t:'Ayşe Tekstil 4 Katlı %100 Pamuk Müslin Bebek Battaniyesi 90x110 cm Pudra', d:'4 kat %100 pamuk müslin, 90 x 110 cm. Nefes alır, her yıkamada daha da yumuşar. Hediye paketine uygundur. 30 derecede yıkayın. İade süresi 14 gündür.'},
    'AT-HVL-4LU': {t:'Ayşe Tekstil %100 Pamuk 4\'lü Havlu Seti 500 gr/m² 2 Banyo 2 El Havlusu Bej', d:'%100 pamuk, 500 gr/m². 2 banyo havlusu 70 x 140 cm, 2 el havlusu 50 x 90 cm. İlk yıkamadan sonra emiciliği artar. 40 derecede yıkayın, yumuşatıcı kullanmayın.'},
    'AT-MSO-KTN': {t:'Ayşe Tekstil Keten Masa Örtüsü 150x220 cm 6 Kişilik Doğal', d:'Keten karışımlı masa örtüsü, 150 x 220 cm, 6 kişilik masaya uygun. Leke tutmayan dokuma. 30 derecede yıkayın, ters yüzünden ütüleyin.'}
  };
  let ilSku = 'AT-KTN-BEJ', ilMode = 'yeni';
  const ilSug = p => SUG[p.sku] || {t:'Ayşe Tekstil ' + p.title.replace(/^Ayşe Tekstil /, ''), d:p.desc + ' Ölçü ve bakım bilgisi eklendi.'};
  V.ilan = sku => {
    if (sku && findP(sku)) ilSku = sku;
    const p = findP(ilSku) || P[0], s = ilSug(p), done = p.title === s.t && p.desc === s.d;
    const tt = ilMode === 'yeni' ? s.t : p.title, dd = ilMode === 'yeni' ? s.d : p.desc;
    const kw = (KW[p.sku] || []).filter(k => k.fit);
    return `
    <div class="vh"><div><h1>İlan yazarı</h1><p>Başlık ve açıklamayı arananlara ve pazaryeri kurallarına göre yeniden yazar</p></div><a class="btn" href="#kelime/${esc(p.sku)}">Anahtar kelimeler</a></div>
    <div class="filters"><label class="lbl-in">Ürün<select id="il-sku">${P.map(x => `<option value="${esc(x.sku)}"${x.sku === p.sku ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label>${pick('data-ilm', [['eski','Şimdiki ilan'],['yeni','Calfa önerisi']], ilMode, 'Görünüm')}</div>
    <div class="two">
      <div class="box" style="margin:0"><div class="box-h"><h2>${ilMode === 'yeni' ? 'Önerilen başlık' : 'Şimdiki başlık'}</h2><span class="muted">${tt.length} / 100 karakter</span></div><p class="pt">${esc(tt)}</p>
        <div class="box-h" style="margin-top:16px"><h2>${ilMode === 'yeni' ? 'Önerilen açıklama' : 'Şimdiki açıklama'}</h2></div><p>${esc(dd)}</p>
        <div class="acts" style="margin-top:16px">${done ? bd('ok','Öneri uygulandı') : `<button class="btn pri" type="button" data-act="ilApply">Öneriyi ilana uygula</button>`}<a class="btn" href="#urun/${esc(p.sku)}">Ürün sayfası</a></div></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Kontroller</h2></div><ul class="cks">
        <li class="ck ${/^Ayşe Tekstil/.test(tt) ? 'ok' : 'warn'}"><i aria-hidden="true">${/^Ayşe Tekstil/.test(tt) ? '✓' : '!'}</i><span>Marka başlığın başında</span></li>
        <li class="ck ${tt.length <= 100 ? 'ok' : 'bad'}"><i aria-hidden="true">${tt.length <= 100 ? '✓' : '!'}</i><span>Başlık 100 karakteri geçmiyor</span></li>
        <li class="ck ok"><i aria-hidden="true">✓</i><span>"En ucuz", "en kaliteli" gibi yasaklı kıyaslama yok</span></li>
        <li class="ck ${/cm|gr|%/.test(dd) ? 'ok' : 'warn'}"><i aria-hidden="true">${/cm|gr|%/.test(dd) ? '✓' : '!'}</i><span>Ölçü ya da kumaş oranı açıklamada</span></li>
        <li class="ck ${/yıka/i.test(dd) ? 'ok' : 'warn'}"><i aria-hidden="true">${/yıka/i.test(dd) ? '✓' : '!'}</i><span>Bakım bilgisi var</span></li>
      </ul>
      ${kw.length ? `<div class="box-h" style="margin-top:16px"><h2>Aranan kelimeler</h2></div><div class="kw-chips">${kw.map(k => `<span class="${kwIn(tt + ' ' + dd, k.k) ? 'on' : ''}">${esc(k.k)}</span>`).join('')}</div>` : ''}</div>
    </div>
    ${note('Calfa notu', p.sku === 'AT-KTN-BEJ' ? '"Yazlık" kelimesini başlığa ekledim, ilk sayfadaki 20 ürünün 14\'ünde var. Beden tablosunu cm ile açıklamaya yazdım; "kalıp küçük" iadelerinin %38\'i buradan geliyor.' : 'Başlığı marka, ürün tipi, ölçü ve renk sırasına koydum. Açıklamaya ölçü ve bakım bilgisini ekledim; uydurma özellik yazmadım, hepsi ürün kartındaki alanlardan geliyor.')}`;
  };

  // Mağaza puanı
  let puMp = 'Trendyol';
  const PU = {
    Trendyol: {s:'9,3', prev:'9,5', hist:[9.6,9.6,9.5,9.5,9.4,9.5,9.3], rows:[['Soru cevaplama süresi','38 dk','12 saat içinde','ok','İyi'],['Kargoya veriş süresi','4 geç sipariş','48 saat içinde','bad','Zayıf'],['Sipariş iptal oranı','%0,4','%2 altında','ok','İyi'],['İade oranı','%3,1','%3 altında','wait','Orta'],['Ürün yorum ortalaması','4,6 / 5','4,3 üstü','ok','İyi']]},
    Hepsiburada: {s:'4,7', prev:'4,7', hist:[4.6,4.6,4.7,4.7,4.7,4.7,4.7], rows:[['Soru cevaplama süresi','1 sa 12 dk','24 saat içinde','ok','İyi'],['Zamanında kargo','%96','%95 üstü','ok','İyi'],['İptal oranı','%0,8','%2 altında','ok','İyi'],['İade oranı','%2,4','%3 altında','ok','İyi'],['Mağaza puanı','4,7 / 5','4,5 üstü','ok','İyi']]}
  };
  DS.puTodo = DS.puTodo || {};
  const PU_TODO = [['kesim','Cumartesi kargo kesim saatini 12:00\'ye çek','kargo'],['sure','Cumartesi 12:00 sonrası siparişlerde teslim süresini 2 gün göster','kargo'],['beden','Keten gömleğe cm\'li beden tablosu ekle (iade oranı için)','ilan/AT-KTN-BEJ']];
  V.puan = () => {
    const d = PU[puMp], mx = Math.max(...d.hist), mn = Math.min(...d.hist) - .2;
    return `
    <div class="vh"><div><h1>Mağaza puanı</h1><p>Satıcı puanındaki ölçütler, her gün güncellenir</p></div>${pick('data-pum', [['Trendyol','Trendyol'],['Hepsiburada','Hepsiburada']], puMp, 'Pazaryeri')}</div>
    <div class="two">
      <div class="box" style="margin:0"><p class="big">${d.s}</p><p class="muted" style="margin-top:6px">${puMp} satıcı puanı, geçen hafta ${d.prev}</p>
        <div class="pu-bars" role="img" aria-label="Son 7 haftanın puanı: ${d.hist.join(', ')}">${d.hist.map((v, i) => `<span style="--h:${Math.round((v - mn) / (mx - mn) * 80 + 20)}%"${i === d.hist.length - 1 ? ' class="now"' : ''}><i>${String(v).replace('.', ',')}</i></span>`).join('')}</div><p class="muted" style="font-size:13px;margin-top:6px">Son 7 hafta</p></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Yapılacaklar</h2>${bd(PU_TODO.every(t => DS.puTodo[t[0]]) ? 'ok' : 'wait', PU_TODO.filter(t => DS.puTodo[t[0]]).length + ' / ' + PU_TODO.length)}</div>
        ${PU_TODO.map(([k, t, go]) => `<div class="todo"><label class="chk"><input type="checkbox" data-putodo="${k}"${DS.puTodo[k] ? ' checked' : ''}> <span>${t}</span></label><a class="link" href="#${go}">Aç</a></div>`).join('')}</div>
    </div>
    ${tbl(['Ölçüt','>Şimdi','Hedef','Durum'], d.rows.map(r => `<tr${r[3] === 'bad' ? ' class="click" data-go="kargo"' : ''}><td>${r[0]}</td><td class="r">${r[1]}</td><td class="muted">${r[2]}</td><td>${bd(r[3], r[4])}</td></tr>`))}
    ${puMp === 'Trendyol' ? note('Calfa notu', 'Puanın kargoya veriş süresi yüzünden düştü. Son 7 günde 4 sipariş 48 saati geçti ve dördü de cumartesi öğleden sonra gelmişti. Yukarıdaki iki kargo işini yaparsan bu ölçüt bir hafta içinde toparlanır.') : note('Calfa notu', 'Hepsiburada\'da bütün ölçütler hedefin üstünde. Sadece iade oranı %3 sınırına yaklaşıyor; keten gömlekteki beden tablosu düzeltmesi buraya da yarar.')}`;
  };

  // Yorum ve iade
  let yoSku = 'AT-KTN-BEJ';
  const YO = {
    'AT-KTN-BEJ': {n:214, r:31, th:[['Kalıp küçük',38,'ilan/AT-KTN-BEJ','Beden tablosunu düzelt'],['Kumaş ince',22,'',''],['Renk fotoğraftan farklı',17,'studyo','Stüdyo\'da yeniden çek'],['Kargoda hasar',13,'kargo','Kargoyu incele'],['Diğer',10,'','']], rv:[[2,'Normalde L giyerim, L dar geldi. Bir beden büyük alın.','3 Ara'],[5,'Kumaşı çok güzel, yazın terletmiyor.','2 Ara'],[3,'Rengi fotoğraftakinden daha koyu.','29 Kas'],[5,'Hızlı kargo, ütüsüz bile düzgün duruyor.','27 Kas']]},
    'AT-NVR-RNF': {n:96, r:6, th:[['Çarşaf ölçüsü',41,'ilan/AT-NVR-RNF','Ölçüyü açıklamaya yaz'],['Renk soluyor',24,'',''],['Paket ezik',20,'kargo','Kargoyu incele'],['Diğer',15,'','']], rv:[[4,'Kumaşı iyi ama çarşaf lastikli sanmıştım.','5 Ara'],[5,'Yıkamadan sonra da yumuşak kaldı.','1 Ara']]},
    'AT-BBK-MSL': {n:134, r:5, th:[['İade süresi karışık',44,'ilan/AT-BBK-MSL','İade süresini eşitle'],['Hediye paketi yok',31,'',''],['Diğer',25,'','']], rv:[[5,'Çok yumuşak, hediye için aldım.','4 Ara'],[3,'İade süresi ilanda 30 gün yazıyordu ama 14 gün dediler.','30 Kas']]}
  };
  const stars = n => `<span class="stars" aria-label="${n} yıldız">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
  V.yorum = () => {
    const y = YO[yoSku], p = findP(yoSku);
    return `
    <div class="vh"><div><h1>Yorum ve iade</h1><p>Son 90 gün, iki pazaryerinden yorumlar ve iade nedenleri</p></div>${pick('data-yos', Object.keys(YO).map(k => [k, short(findP(k))]), yoSku, 'Ürün')}</div>
    ${cards([['Yorum', y.n, 'Son 90 gün'], ['İade', y.r, '%' + (y.r / (p.sold.ty + p.sold.hb) * 100).toLocaleString('tr-TR', {maximumFractionDigits:1}) + ' iade oranı', y.r > 20], ['En sık şikâyet', y.th[0][0], '%' + y.th[0][1] + ' pay', true], ['Ortalama puan', yoSku === 'AT-BBK-MSL' ? '4,7' : yoSku === 'AT-NVR-RNF' ? '4,5' : '4,3', '5 üzerinden']])}
    <div class="two">
      <div class="box" style="margin:0"><div class="box-h"><h2>Şikâyet konuları</h2></div><ul class="dist yo-d">${y.th.map(([n, v, go, a]) => `<li><span>${n}</span><i style="--w:${v * 2}%"></i><b>%${v}</b>${go ? `<a class="btn sm" href="#${go}">${a}</a>` : '<span></span>'}</li>`).join('')}</ul></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Son yorumlar</h2></div><ul class="rv-list">${y.rv.map(([s, t, d]) => `<li>${stars(s)}<p>${esc(t)}</p><small class="muted">${d}</small></li>`).join('')}</ul></div>
    </div>
    ${note('Calfa notu', yoSku === 'AT-KTN-BEJ' ? 'Şikâyet ve iadelerin %38\'i "kalıp küçük". Beden tablosunda cm ölçüsü yok. İlan yazarında öneriyi uygularsan tablo açıklamaya eklenir. "Renk farklı" şikâyetleri haki renkte toplanıyor; o rengi gün ışığında yeniden çek.' : yoSku === 'AT-NVR-RNF' ? 'Müşteriler çarşafın lastikli olduğunu sanıyor. Açıklamaya "lastiksiz düz çarşaf" ve ölçüsünü yazmak bu şikâyeti keser.' : 'İade süresi ilanda 30, mağaza bilgisinde 14 gün. Birini seç ve ikisini eşitle; soru-cevap da bu yüzden bu soruyu sana bırakıyor.')}
    <p class="muted" style="margin-top:10px">Calfa yorum üretmez, yorum satın almaz ve yorumlara senin adına cevap yazmaz.</p>`;
  };

  // Kampanya hesaplayıcı
  const KM = [
    {id:'k1', n:'Sepette %20', sku:'AT-KTN-BEJ', mp:'Trendyol', from:549, to:439, pr:41, rec:'ok', end:'14 Ara', why:'İndirimden sonra birim kârın 41 TL. Geçen yılki benzer kampanyada satış 2,1 katına çıktı; toplam kâr artar.'},
    {id:'k2', n:'2. ürüne %50', sku:'AT-HVL-4LU', mp:'Trendyol', from:449, to:337, pr:-12, rec:'bad', end:'12 Ara', why:'İkinci adet maliyetin altına iniyor; her sepette 12 TL zarar edersin. Katılmamanı öneririm.'},
    {id:'k3', n:'Flaş indirim', sku:'AT-NVR-RNF', mp:'Hepsiburada', from:1249, to:1099, pr:118, rec:'ok', end:'11 Ara', why:'Birim kâr 118 TL kalıyor ve buybox\'ı geri almana da yardım eder.'},
    {id:'k4', n:'Kupon 50 TL', sku:'AT-BBK-MSL', mp:'Trendyol', from:329, to:279, pr:9, rec:'wait', end:'20 Ara', why:'Kupon sonrası birim kârın 9 TL. Satış hızın iki katına çıkmazsa katılmaya değmez.'}
  ];
  DS.km = DS.km || {};
  const kmProfit = k => k.pr;
  let kmSel = 'k1';
  V.kampanya = () => {
    const open = KM.filter(k => !DS.km[k.id]), joined = KM.filter(k => DS.km[k.id] === 'join');
    const sel = KM.find(k => k.id === kmSel) || KM[0];
    return `
    <div class="vh"><div><h1>Kampanya hesaplayıcı</h1><p>Pazaryeri kampanya davetleri ve katılırsan kalan kârın</p></div></div>
    ${cards([['Karar bekleyen', open.length, open.filter(k => ['11 Ara','12 Ara','14 Ara'].includes(k.end)).length + '\'i bu hafta bitiyor'], ['Katıldığın', joined.length, joined.length ? joined.map(k => k.n).join(', ') : 'Henüz yok'], ['Zarar ettiren', KM.filter(k => kmProfit(k) < 0).length, 'Havlu seti, 2. ürüne %50', true], ['Kampanyalı ciro, geçen ay', '41.300 TL', 'Toplam cironun %13\'ü']])}
    ${tbl(['Kampanya','Ürün','Pazaryeri','>Fiyat','>Birim kâr','Öneri','Bitiş',''], KM.map(k => { const st = DS.km[k.id], pr = kmProfit(k); return `<tr class="click${k.id === kmSel ? ' sel' : ''}" data-kms="${k.id}"><td>${k.n}</td><td>${esc(short(findP(k.sku)))}</td><td>${mp(k.mp)}</td><td class="r">${tl0(k.from)} → ${tl0(k.to)}</td><td class="r"${pr < 0 ? ' style="color:var(--red)"' : ''}>${tl0(pr)}</td><td>${tg2(k.rec, {ok:'Katıl', bad:'Katılma', wait:'Şartlı'}[k.rec])}</td><td class="mono muted">${k.end}</td><td class="r nowrap">${st ? `${bd(st === 'join' ? 'ok' : 'info', st === 'join' ? 'Katıldın' : 'Geçtin')} <button class="btn sm" type="button" data-act="kmUndo" data-id="${k.id}">Geri al</button>` : `<button class="btn sm${k.rec === 'ok' ? ' pri' : ''}" type="button" data-act="kmJoin" data-id="${k.id}">Katıl</button> <button class="btn sm" type="button" data-act="kmSkip" data-id="${k.id}">Geç</button>`}</td></tr>`; }))}
    ${note(sel.n + ', ' + short(findP(sel.sku)), `${tl0(sel.from)} yerine ${tl0(sel.to)}${sel.n === '2. ürüne %50' ? ' (iki adetin ortalaması)' : ''}. ${sel.why}`, 'km-note')}`;
  };

  // Stok ve sipariş tahmini
  const DAILY = {'AT-KTN-BEJ':6.2, 'AT-KTN-HAK':3.2, 'AT-NVR-RNF':5.8, 'AT-BBK-MSL':7.1, 'AT-HVL-4LU':2.9, 'AT-MSO-KTN':0.6};
  DS.lead = DS.lead || {'AT-KTN-BEJ':14, 'AT-KTN-HAK':14, 'AT-NVR-RNF':12, 'AT-BBK-MSL':10, 'AT-HVL-4LU':7, 'AT-MSO-KTN':20};
  DS.ord = DS.ord || [];
  const stk = p => { const d = DAILY[p.sku] || 0.5, lead = DS.lead[p.sku] || 10, left = d ? Math.floor(p.stock / d) : 99, need = left <= lead + 3 ? Math.max(0, Math.ceil(d * (lead + 21) - p.stock)) : 0; return {d, lead, left, need}; };
  const stRows = () => P.map(p => { const s = stk(p), inOrd = DS.ord.find(o => o.sku === p.sku); return `<tr><td>${esc(p.n)}</td><td class="r">${p.stock}</td><td class="r">${s.d.toLocaleString('tr-TR')}</td><td class="r">${p.stock === 0 ? tg2('bad','Bitti') : tg2(s.left <= s.lead ? 'bad' : s.left <= s.lead + 7 ? 'wait' : 'ok', s.left + ' gün')}</td><td class="r"><label class="skip" for="ld-${esc(p.sku)}">${esc(p.n)} tedarik süresi</label><input class="num-in" id="ld-${esc(p.sku)}" type="number" min="1" max="90" value="${s.lead}" data-lead="${esc(p.sku)}"> gün</td><td>${s.need ? `Bugün ${s.need} adet` : '<span class="muted">Gerek yok</span>'}</td><td class="r">${s.need ? (inOrd ? bd('ok','Listede') : `<button class="btn sm" type="button" data-act="ordAdd" data-sku="${esc(p.sku)}">Listeye ekle</button>`) : ''}</td></tr>`; }).join('');
  const ordBox = () => DS.ord.length ? `<div class="box" style="margin-top:14px"><div class="box-h"><h2>Sipariş listesi</h2><div class="acts"><button class="btn sm" type="button" data-act="ordCopy">Listeyi kopyala</button><button class="btn sm" type="button" data-act="ordClear">Temizle</button></div></div><ul class="ord">${DS.ord.map(o => `<li><span>${esc(findP(o.sku).n)}</span><b>${o.q} adet</b><button class="btn sm" type="button" data-act="ordDel" data-sku="${esc(o.sku)}" aria-label="${esc(findP(o.sku).n)} sil">Sil</button></li>`).join('')}</ul></div>` : '';
  V.stok = () => {
    const out = P.filter(p => p.stock === 0), soon = P.filter(p => p.stock && stk(p).left <= 7), need = P.filter(p => stk(p).need);
    return `
    <div class="vh"><div><h1>Stok ve sipariş tahmini</h1><p>Son 30 günün satış hızına göre kalan gün. Tedarik sürelerini tablodan değiştirebilirsin.</p></div><a class="btn" href="#depo">Akıllı Stok Dağıtımı →</a></div>
    ${cards([['Stoğu biten', out.length, out.map(p => p.n).join(', ') || 'Yok', out.length], ['7 gün içinde bitecek', soon.length, soon.map(p => p.n).join(', ') || 'Yok', soon.length], ['Sipariş verilmeli', need.length + ' ürün', 'Tedarik süresine göre'], ['Stok değeri', tl0(P.reduce((a, p) => a + p.stock * p.cost, 0)), 'Maliyet fiyatıyla']])}
    <div class="tbl-wrap"><table><thead><tr><th>Ürün</th><th class="r">Stok</th><th class="r">Günlük satış</th><th class="r">Kalan</th><th class="r">Tedarik</th><th>Öneri</th><th></th></tr></thead><tbody id="st-rows">${stRows()}</tbody></table></div>
    <div id="st-ord">${ordBox()}</div>
    ${note('Calfa notu', 'Önerilen adet, tedarik süresi boyunca ve sonrasında 3 hafta yetecek kadar hesaplanır. Toplu düzenleme ya da elle stok değişikliği yaptığında tablo kendini günceller.')}`;
  };

  // Rakip takibi
  DS.rk = DS.rk || [{n:'Pamuk Dünyası', u:412, x:'+3 yeni ürün bu hafta'}, {n:'Evim Tekstil', u:188, x:'Keten gömlekte fiyat indirdi'}, {n:'LinenHouse', u:96, x:'+86 yorum bu hafta'}];
  const RK_LIM = {'Başlangıç':1, 'Pro':3, 'İşletme':10};
  const RK_EV = [['Evim Tekstil','Keten gömlek 529 → 499 TL, buybox onda','bad','Fiyat','Salı'],['Pamuk Dünyası','3 yeni nevresim takımı, 1.149 TL\'den başlıyor','ok','Yeni ürün','Pazartesi'],['Pamuk Dünyası','Sepette %15 kampanyası, tüm ev tekstili','wait','Kampanya','Perşembe'],['LinenHouse','Keten gömlek yorumları 412 → 498','info','Yorum','Bu hafta']];
  let rkSel = 'Tümü';
  V.rakip = () => {
    const lim = RK_LIM[A.plan], ev = RK_EV.filter(e => DS.rk.some(r => r.n === e[0]) && (rkSel === 'Tümü' || e[0] === rkSel));
    return `
    <div class="vh"><div><h1>Rakip takibi</h1><p>${DS.rk.length} / ${lim} rakip takip ediliyor (${A.plan} paketi)</p></div><button class="btn pri" type="button" data-act="rkAdd">Rakip ekle</button></div>
    <div class="cards">${DS.rk.map(r => `<div class="card rk"><p class="l">${esc(r.n)}</p><p class="v">${r.u} ürün</p><p class="c">${esc(r.x)}</p><button class="btn sm" type="button" data-act="rkDel" data-n="${esc(r.n)}">Takibi bırak</button></div>`).join('') || '<p class="muted">Takip ettiğin rakip yok.</p>'}</div>
    <div class="filters">${pick('data-rks', [['Tümü','Tümü'], ...DS.rk.map(r => [r.n, r.n])], rkSel, 'Rakip')}</div>
    ${tbl(['Rakip','Değişiklik','Tür','>Ne zaman'], ev.length ? ev.map(r => `<tr${r[3] === 'Fiyat' ? ' class="click" data-go="fiyat"' : ''}><td>${esc(r[0])}</td><td>${r[1]}</td><td>${tg2(r[2], r[3])}</td><td class="r mono">${r[4]}</td></tr>`) : ['<tr><td colspan="4" class="empty">Bu hafta değişiklik yok. Yeni eklenen rakipler ilk taramadan sonra burada görünür.</td></tr>'])}
    ${note('Haftalık özet', 'Evim Tekstil keten gömleği 499 TL\'ye indirdi ve buybox\'ı aldı. Senin alt sınırın 520 TL olduğu için fiyat önermedim; bu hafta görselleri ve beden tablosunu güçlendirmek daha çok işe yarar. Calfa sadece herkese açık bilgileri okur.')}`;
  };
  M.rkAdd = () => {
    const lim = RK_LIM[A.plan];
    if (DS.rk.length >= lim) return openM(`${mHead('Rakip ekle')}<div class="m-body"><p class="flag">${A.plan} paketinde ${lim} rakip takip edebilirsin ve ${DS.rk.length} rakibin var.</p><p>Birini bırak ya da paketini yükselt: İşletme paketi 10 rakibe kadar izin verir.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="button" data-set="Faturalandırma">Paketi yükselt</button></div>`, 'sm');
    openM(`${mHead('Rakip ekle')}<form id="m-rk" novalidate><div class="m-body">${field('Mağaza adı ya da mağaza linki','n','text','Örneğin: Keten Evi')}<label>Pazaryeri<select name="mp"><option>Trendyol</option><option>Hepsiburada</option></select></label><p class="muted">Calfa bu mağazanın herkese açık ürünlerini, fiyatlarını ve yorum sayısını günde bir kez tarar.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Takibe al</button></div></form>`, 'sm');
  };

  // Kargo ve iade
  const KG = [
    {id:'T-48213', p:'Keten gömlek, bej · L', mp:'Trendyol', st:'late', t:'41 sa'},
    {id:'H-77120', p:'Ranforce nevresim', mp:'Hepsiburada', st:'delay', t:'2 gün', msg:'Merhaba, siparişiniz kargo firmasının aktarma merkezinde bekliyor. Takip numaranız 7812 3301; yarın teslim edilmesi bekleniyor. Gecikme için özür dileriz.'},
    {id:'T-48190', p:'Keten gömlek, bej · M', mp:'Trendyol', st:'iade', t:'1 gün', why:'Beden küçük geldi', ok:true},
    {id:'T-48201', p:'Müslin battaniye', mp:'Trendyol', st:'iade', t:'5 sa', why:'Renk farklı', ok:true},
    {id:'T-48177', p:'Havlu seti, 4\'lü', mp:'Trendyol', st:'ship', t:'—'}
  ];
  const KGS = {late:['bad','Kargoya verilmedi'], label:['wait','Etiket hazır'], ship:['ok','Kargoda'], delay:['wait','Teslim gecikti'], sent:['ok','Müşteriye yazıldı'], iade:['info','İade talebi'], iok:['ok','İade onaylandı'], irej:['bad','İade reddedildi']};
  const kgAct = o => ({late:['kgLabel','Kargo etiketi'], label:['kgShip','Kargoya verdim'], delay:['kgMsg','Mesaj taslağı'], iade:['kgIade','İadeyi incele']})[o.st];
  const kgRows = () => KG.map(o => { const a = kgAct(o); return `<tr><td class="mono">${o.id}</td><td>${esc(o.p)}</td><td>${mp(o.mp)}</td><td>${bd(...KGS[o.st])}${o.why ? `<small class="muted" style="display:block">${esc(o.why)}</small>` : ''}</td><td class="r mono">${o.t}</td><td class="r">${a ? `<button class="btn sm${o.st === 'late' ? ' pri' : ''}" type="button" data-act="${a[0]}" data-id="${o.id}">${a[1]}</button>` : ''}</td></tr>`; }).join('');
  const returnDemo=()=>{
    if(!window.calfaReturns)return '<div data-return-pending></div>';
    const item=(i,variant,reason,accepted)=>({
      product:['Keten gömlek','Müslin battaniye','Seramik kupa'][i],
      category:['Giyim','Ev tekstili','Mutfak'][i],variant,reason,accepted
    });
    const past=Array.from({length:8},(_,i)=>i<4?item(0,i<3?'Keten gömlek · M':'Keten gömlek · L','Beden küçük geldi',true):i<6?item(1,'Müslin battaniye · Bej','Renk farklı',true):item(2,'Seramik kupa · Mavi','Kırık geldi',true));
    const active=KG.filter(o=>['iade','iok'].includes(o.st)).map(o=>item(o.id==='T-48190'?0:1,o.id==='T-48190'?'Keten gömlek · M':'Müslin battaniye · Bej',o.why,o.st==='iok'));
    return window.calfaReturns([...past,...active],true);
  };
  V.kargo = () => `
    <div class="vh"><div><h1>Kargo ve iade</h1><p>Süresi en az kalan en üstte</p></div></div>
    ${cards([['Kargoya verilmeyi bekleyen', KG.filter(o => o.st === 'late' || o.st === 'label').length, KG.some(o => o.st === 'late') ? '1\'i 48 saate yaklaşıyor' : 'Hepsi zamanında', KG.some(o => o.st === 'late')], ['Teslimi geciken', KG.filter(o => o.st === 'delay').length, 'Hepsiburada', KG.some(o => o.st === 'delay')], ['Açık iade talebi', KG.filter(o => o.st === 'iade').length, 'Beden ve renk'], ['Ortalama kargoya veriş', '19 sa', 'Geçen hafta 23 sa']])}
    ${tbl(['Sipariş','Ürün','Pazaryeri','Durum','>Süre',''], [kgRows()], 'kg-rows')}
    ${returnDemo()}
    ${note('Calfa notu', 'T-48213 cumartesi 15:40\'ta geldi; 7 saat içinde kargoya vermezsen 48 saati geçer ve mağaza puanına yansır. İade taleplerinin ikisi de yorum ve iade ekranındaki konularla aynı: beden ve renk.')}`;
  M.kgMsg = id => { const o = KG.find(x => x.id === id); openM(`${mHead('Müşteriye mesaj, ' + id)}<form id="m-kg" data-id="${id}" novalidate><div class="m-body"><label>Mesaj<textarea name="t" rows="5" required>${esc(o.msg)}</textarea><span class="help"></span></label><p class="muted">Mesaj ${o.mp} sipariş mesajlaşmasından gider. Önizlemede gönderilmez.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Onayla ve gönder</button></div></form>`, 'sm'); };
  M.kgIade = id => { const o = KG.find(x => x.id === id); openM(`${mHead('İade talebi, ' + id)}<div class="m-body"><dl class="kv2"><dt>Ürün</dt><dd>${esc(o.p)}</dd><dt>Neden</dt><dd>${esc(o.why)}</dd><dt>Süre</dt><dd>14 günlük iade süresi içinde</dd></dl><div class="ai" style="margin-top:12px"><b>Calfa notu</b><br>Talep iade süresi içinde ve neden ürün açıklamasıyla çelişmiyor. Onaylamanı öneririm.</div></div><div class="m-foot"><button class="btn" type="button" data-act="kgIrej" data-id="${id}">Reddet</button><button class="btn pri" type="button" data-act="kgIok" data-id="${id}">İadeyi onayla</button></div>`, 'sm'); };

  // Anahtar kelime bulucu
  const KW = {
    'AT-KTN-BEJ': [{k:'keten gömlek erkek', i:'Yüksek', f:20, fit:1}, {k:'yazlık gömlek', i:'Yüksek', f:14, fit:1, w:'t'}, {k:'nefes alan', i:'Orta', f:6, fit:1, w:'d'}, {k:'uzun kollu', i:'Orta', f:9, fit:1}, {k:'oversize keten gömlek', i:'Orta', f:5, fit:0}],
    'AT-NVR-RNF': [{k:'ranforce nevresim', i:'Yüksek', f:20, fit:1}, {k:'çift kişilik nevresim takımı', i:'Yüksek', f:18, fit:1}, {k:'200x220', i:'Orta', f:11, fit:1, w:'t'}, {k:'lastiksiz çarşaf', i:'Düşük', f:4, fit:1, w:'d'}, {k:'saten nevresim', i:'Yüksek', f:3, fit:0}],
    'AT-BBK-MSL': [{k:'müslin battaniye', i:'Yüksek', f:20, fit:1}, {k:'bebek battaniyesi', i:'Yüksek', f:17, fit:1}, {k:'90x110', i:'Orta', f:8, fit:1, w:'t'}, {k:'hediye', i:'Orta', f:7, fit:1, w:'d'}, {k:'polar battaniye', i:'Yüksek', f:2, fit:0}]
  };
  let kwSku = 'AT-KTN-BEJ';
  const kwIn = (txt, k) => { const t = txt.toLocaleLowerCase('tr-TR'); return k.split(' ').every(w => t.includes(w)); };
  const hasKw = (p, k, w) => kwIn(w === 't' ? p.title : p.title + ' ' + p.desc, k);
  V.kelime = sku => {
    if (sku && KW[sku]) kwSku = sku;
    const p = findP(kwSku), list = KW[kwSku];
    return `
    <div class="vh"><div><h1>Anahtar kelime bulucu</h1><p>${esc(p.n)} · Trendyol arama önerileri ve ilk sayfa</p></div><a class="btn pri" href="#ilan/${esc(p.sku)}">İlan yazarında aç</a></div>
    <div class="filters">${pick('data-kws', Object.keys(KW).map(k => [k, short(findP(k))]), kwSku, 'Ürün')}</div>
    ${tbl(['Kelime','İlgi','İlk sayfada','Senin ilanında',''], list.map(k => { const on = hasKw(p, k.k, k.w); return `<tr><td>${esc(k.k)}</td><td>${k.i}</td><td class="mono">${k.f} / 20</td><td>${!k.fit ? tg2('info','Uygun değil') : on ? tg2('ok','Var') : tg2(k.f >= 10 ? 'bad' : 'wait','Eksik')}</td><td class="r">${k.fit && !on ? `<button class="btn sm" type="button" data-act="kwAdd" data-k="${esc(k.k)}" data-w="${k.w || 't'}">${(k.w || 't') === 't' ? 'Başlığa ekle' : 'Açıklamaya ekle'}</button>` : ''}</td></tr>`; }))}
    <div class="box" style="margin-top:14px"><div class="box-h"><h2>Şimdiki başlık</h2><span class="muted">${p.title.length} / 100 karakter</span></div><p class="pt" id="kw-t">${esc(p.title)}</p></div>
    ${note('Calfa notu', 'Uygun olmayan kelimeleri önermiyorum: ürünün kalıbı ya da kumaşı farklıysa yanlış beklenti iade getirir. Eklediğin kelimeler ilana ve ürün sayfasına hemen yansır.')}`;
  };

  // Toplu ilan düzenleme
  let tpPct = 5; const tpSel = new Set(P.filter(p => p.ty != null).map(p => p.sku));
  const tpNew = p => Math.max(9, Math.round(p.ty * (1 + tpPct / 100) / 10) * 10 - 1);
  const tpMin = p => Math.round(p.cost + p.kargo + p.ty * p.kom / 100 + 40);
  const tpRows = () => P.filter(p => p.ty != null).map(p => { const n = tpNew(p), m = tpMin(p), on = tpSel.has(p.sku); return `<tr><td><label class="chk"><input type="checkbox" data-tps="${esc(p.sku)}"${on ? ' checked' : ''}> <span>${esc(p.n)}</span></label></td><td class="r">${tl(p.ty)}</td><td class="r">${on ? `<b>${tl(n)}</b>` : '<span class="muted">Değişmez</span>'}</td><td class="r">${tl(m)}</td><td>${!on ? '' : n < m ? bd('bad','Alt sınırın altında') : bd('ok','Hazır')}</td></tr>`; }).join('');
  const tpCount = () => { const l = P.filter(p => tpSel.has(p.sku) && p.ty != null), bad = l.filter(p => tpNew(p) < tpMin(p)).length; return `${l.length} ürün seçili, fiyatlar 9 ile biter${bad ? `. ${bad} ürün alt sınırın altında kalır ve gönderilmez.` : ''}`; };
  V.toplu = () => `
    <div class="vh"><div><h1>Toplu ilan düzenleme</h1><p>Seçtiğin ürünlere tek seferde fiyat değişikliği</p></div><button class="btn" type="button" data-act="tpCsv">CSV olarak indir</button></div>
    <div class="filters"><div class="seg" role="group" aria-label="Fiyat değişikliği">${[-10, -5, 5, 10].map(n => `<button type="button" aria-pressed="${n === tpPct}" data-tp="${n}">${n > 0 ? '+' : ''}%${n}</button>`).join('')}</div><span class="muted" id="tp-cnt">${tpCount()}</span></div>
    <div class="tbl-wrap"><table><thead><tr><th>Ürün</th><th class="r">Şimdi</th><th class="r">Yeni</th><th class="r">Alt sınır</th><th>Durum</th></tr></thead><tbody id="tp-rows">${tpRows()}</tbody></table></div>
    <div style="display:flex;gap:10px;margin-top:14px;justify-content:flex-end"><button class="btn pri" type="button" data-act="tpSend">Değişiklikleri uygula</button></div>
    ${note('Calfa notu', 'Alt sınır maliyet, kargo, komisyon ve 40 TL en düşük kârdan hesaplanır. Uyguladığın fiyatlar Ürünler, Kâr hesabı ve Kampanya ekranlarına hemen yansır; 8 saniye içinde geri alabilirsin.')}`;

  // Haftalık rapor
  DS.rp = DS.rp || {w:1, m:0, a:1};
  V.rapor = () => `
    <div class="vh"><div><h1>Haftalık rapor</h1><p>Her pazartesi 08:00'de e-postana gelir</p></div><button class="btn pri" type="button" data-act="rpPrev">Raporu önizle</button></div>
    <div class="two">
      <div class="box" style="margin:0"><div class="box-h"><h2>Geçen hafta, 2-8 Aralık</h2></div>
        <div class="cards c3">
          <div class="card"><p class="l">Ciro</p><p class="v">74.120 TL</p><p class="c">+%9</p></div>
          <div class="card"><p class="l">Net kâr</p><p class="v">11.480 TL</p><p class="c">+%6</p></div>
          <div class="card"><p class="l">Buybox</p><p class="v">4 / 6</p><p class="c down">-1 ürün</p></div>
        </div>
        <ul class="kv-list"><li>Cevap süresi ortalama 38 dk, 12 saat sınırının çok altında</li><li>Ranforce nevresim satışları %22 arttı</li><li>Mağaza puanı 9,5 → 9,3, kargoya veriş süresi yüzünden</li><li>${KM.filter(k => !DS.km[k.id]).length} kampanya daveti karar bekliyor</li></ul>
        <div class="ai" style="margin-top:14px"><b>Bu haftanın işi</b><br>Cumartesi kargo kesim saatini 12:00'ye çek. <a class="link" href="#puan">Mağaza puanı</a></div>
      </div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Gönderim</h2></div>
        <label class="chk"><input type="checkbox" data-rp="w"${DS.rp.w ? ' checked' : ''}> Haftalık özet, pazartesi 08:00</label>
        <label class="chk"><input type="checkbox" data-rp="m"${DS.rp.m ? ' checked' : ''}> Aylık kâr raporu, ayın 1'i</label>
        <label class="chk"><input type="checkbox" data-rp="a"${DS.rp.a ? ' checked' : ''}> Buybox ve puan düşüşleri ayrıca</label>
        <p class="muted" style="margin-top:12px">Alıcılar: hesabının e-posta adresi. Ekip üyesi eklemek için <button class="textbtn link" type="button" data-set="Hesap">Ayarlar, Hesap</button>.</p>
      </div>
    </div>`;
  M.rpPrev = () => openM(`${mHead('Rapor önizlemesi')}<div class="m-body"><div class="mail-prev"><div class="mp-h"><b>Calfa</b><span>Ayşe Tekstil, haftalık özet: 2-8 Aralık</span></div><p>Merhaba, geçen hafta ciron 74.120 TL oldu (+%9), net kârın 11.480 TL.</p><ul class="kv-list"><li>Buybox: 4 / 6 ürün</li><li>Cevap süresi: 38 dk</li><li>Mağaza puanı: 9,3</li></ul><p><b>Bu haftanın işi:</b> Cumartesi kargo kesim saatini 12:00'ye çek.</p></div><p class="muted" style="margin-top:10px">Önizleme: e-posta gönderilmedi.</p></div><div class="m-foot"><button class="btn pri" type="button" data-mclose>Kapat</button></div>`);

  // WhatsApp bildirimleri
  const BL = [['bb','Buybox kaybı'],['q9','12 saate yaklaşan soru'],['stk','Stok bitişi'],['kg','Geciken kargo'],['pu','Mağaza puanı düşüşü'],['km','Yeni kampanya daveti']];
  DS.bl = DS.bl || {bb:[1,1], q9:[1,0], stk:[1,1], kg:[1,0], pu:[0,1], km:[0,1]};
  DS.quiet = DS.quiet || ['22:00','08:00'];
  const BLMSG = {bb:'Buybox kaybedildi: Ranforce nevresim, Hepsiburada. Önerim 1.225 TL.', q9:'2 soru 7 saattir cevapsız. Taslaklar hazır.', stk:'Stok uyarısı: Müslin battaniyesi 6 gün içinde bitecek.', kg:'T-48213 kargoya verilmedi, 7 saat kaldı.', pu:'Trendyol puanın 9,5 → 9,3.', km:'Yeni kampanya daveti: Kupon 50 TL, 20 Aralık\'a kadar.'};
  const hrs = Array.from({length:24}, (_, i) => String(i).padStart(2, '0') + ':00');
  V.bildirim = () => `
    <div class="vh"><div><h1>WhatsApp bildirimleri</h1><p>Hangi olayın nereye geleceğini seç</p></div><button class="btn pri" type="button" data-act="blTest">Test mesajı gönder</button></div>
    <div class="two">
      <div class="tbl-wrap"><table><thead><tr><th>Olay</th><th>WhatsApp</th><th>E-posta</th></tr></thead><tbody>
        ${BL.map(([k, n]) => `<tr><td>${n}</td><td><label class="chk"><input type="checkbox" data-bl="${k}" data-i="0"${DS.bl[k][0] ? ' checked' : ''} aria-label="${n} WhatsApp"></label></td><td><label class="chk"><input type="checkbox" data-bl="${k}" data-i="1"${DS.bl[k][1] ? ' checked' : ''} aria-label="${n} e-posta"></label></td></tr>`).join('')}
      </tbody></table></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Telefon ve sessiz saatler</h2></div>
        <p class="muted">Bildirimler kayıtlı telefonuna gelir: 05•• ••• •• 12</p>
        <div class="f2" style="margin-top:12px"><label>Sessiz başlangıç<select id="q-from">${hrs.map(h => `<option${h === DS.quiet[0] ? ' selected' : ''}>${h}</option>`).join('')}</select></label><label>Sessiz bitiş<select id="q-to">${hrs.map(h => `<option${h === DS.quiet[1] ? ' selected' : ''}>${h}</option>`).join('')}</select></label></div>
        <p class="muted" style="margin-top:6px">Bu saatlerde gelen olaylar sabah tek mesajda özetlenir. Fiyat değişikliği gibi işlemler WhatsApp'tan değil, panelden onaylanır.</p>
        <div id="wa-test"></div>
      </div>
    </div>`;

  // aksiyonlar
  const reV = () => { const y = scrollY; show(); scrollTo(0, y); };
  const ACT = {
    ilApply: () => { const p = findP(ilSku), s = ilSug(p), o = [p.title, p.desc]; p.title = s.t; p.desc = s.d; p.checks = p.checks.map(c => /beden|açıklama|başlık/i.test(c[1]) && c[0] !== 'ok' ? ['ok', c[1].replace(/;.*$/, '') + ' (düzeltildi)'] : c); reV(); showUndo(p.n + ': yeni başlık ve açıklama uygulandı.', () => { p.title = o[0]; p.desc = o[1]; if (curV === 'ilan') reV(); toast('İlan eski haline döndü'); }); },
    kmJoin: b => { DS.km[b.dataset.id] = 'join'; kmSel = b.dataset.id; dsave(); reV(); toast('Kampanyaya katıldın. Önizleme: pazaryerine gönderilmedi.'); },
    kmSkip: b => { DS.km[b.dataset.id] = 'skip'; kmSel = b.dataset.id; dsave(); reV(); },
    kmUndo: b => { delete DS.km[b.dataset.id]; dsave(); reV(); },
    ordAdd: b => { const p = findP(b.dataset.sku); DS.ord.push({sku:p.sku, q:stk(p).need}); dsave(); $('st-rows').innerHTML = stRows(); $('st-ord').innerHTML = ordBox(); },
    ordDel: b => { DS.ord = DS.ord.filter(o => o.sku !== b.dataset.sku); dsave(); $('st-rows').innerHTML = stRows(); $('st-ord').innerHTML = ordBox(); },
    ordClear: () => { DS.ord = []; dsave(); $('st-rows').innerHTML = stRows(); $('st-ord').innerHTML = ordBox(); },
    ordCopy: () => { const t = 'Ayşe Tekstil sipariş listesi\n' + DS.ord.map(o => `- ${findP(o.sku).n}: ${o.q} adet`).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Liste panoya kopyalandı'), () => toast('Kopyalanamadı, listeyi elle seç')); },
    rkAdd: () => M.rkAdd(),
    rkDel: b => { const n = b.dataset.n, i = DS.rk.findIndex(r => r.n === n), r = DS.rk[i]; DS.rk.splice(i, 1); if (rkSel === n) rkSel = 'Tümü'; dsave(); reV(); showUndo(n + ' takipten çıkarıldı.', () => { DS.rk.splice(i, 0, r); dsave(); if (curV === 'rakip') reV(); }); },
    kgLabel: b => { const o = KG.find(x => x.id === b.dataset.id); o.st = 'label'; $('kg-rows').innerHTML = kgRows(); toast('Kargo etiketi hazır. Önizleme: yazdırılmadı.'); },
    kgShip: b => { const o = KG.find(x => x.id === b.dataset.id); o.st = 'ship'; o.t = '—'; reV(); toast(o.id + ' kargoda olarak işaretlendi'); },
    kgMsg: b => M.kgMsg(b.dataset.id),
    kgIade: b => M.kgIade(b.dataset.id),
    kgIok: b => { KG.find(x => x.id === b.dataset.id).st = 'iok'; closeM(); reV(); toast('İade onaylandı. Önizleme: pazaryerine gönderilmedi.'); },
    kgIrej: b => { KG.find(x => x.id === b.dataset.id).st = 'irej'; closeM(); reV(); toast('İade reddedildi. Önizleme: pazaryerine gönderilmedi.'); },
    kwAdd: b => { const p = findP(kwSku), k = b.dataset.k, o = [p.title, p.desc]; if (b.dataset.w === 't') { const add = k.replace(/(^|\s)\S/g, m => m.toLocaleUpperCase('tr-TR')); p.title = (p.title + ' ' + add).slice(0, 100); } else p.desc = p.desc.replace(/\.?\s*$/, '. ') + (k === 'hediye' ? 'Hediye için uygundur.' : k === 'lastiksiz çarşaf' ? 'Çarşaf lastiksiz düz çarşaftır.' : 'Nefes alan kumaşı sayesinde yazın terletmez.'); reV(); showUndo('"' + k + '" ilana eklendi.', () => { p.title = o[0]; p.desc = o[1]; if (curV === 'kelime') reV(); }); },
    tpSend: () => { const l = P.filter(p => tpSel.has(p.sku) && p.ty != null && tpNew(p) >= tpMin(p)); if (!l.length) return toast('Gönderilecek ürün yok'); const old = l.map(p => [p, p.ty]); l.forEach(p => { p.ty = tpNew(p); }); reV(); showUndo(l.length + ' ürünün fiyatı değişti.', () => { old.forEach(([p, v]) => { p.ty = v; }); if (curV === 'toplu') reV(); toast('Fiyatlar geri alındı'); }); },
    tpCsv: () => { const rows = [['Stok kodu','Ürün','Şimdiki fiyat','Yeni fiyat']].concat(P.filter(p => p.ty != null && tpSel.has(p.sku)).map(p => [p.sku, p.n, p.ty, tpNew(p)])); const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'})); a.download = 'toplu-fiyat.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
    rpPrev: () => M.rpPrev(),
    blTest: () => { const on = BL.filter(([k]) => DS.bl[k][0]); $('wa-test').innerHTML = `<div class="wa-dash">${on.length ? on.slice(0, 3).map(([k]) => `<p>${esc(BLMSG[k])}<small>şimdi</small></p>`).join('') : '<p>WhatsApp için hiçbir olay seçili değil.</p>'}</div><p class="muted" style="font-size:13px">Önizleme: telefonuna mesaj gönderilmedi.</p>`; }
  };
  const SEL = {
    ilm: v => { ilMode = v; reV(); }, pum: v => { puMp = v; reV(); }, yos: v => { yoSku = v; reV(); },
    rks: v => { rkSel = v; reV(); }, kws: v => { location.hash = 'kelime/' + v; }
  };

  // ---------- 9 üst seviye araç
  const sw = (attr, on, label) => `<label class="sw"><input type="checkbox" ${attr}${on ? ' checked' : ''} aria-label="${esc(label)}"><i aria-hidden="true"></i></label>`;
  const csvDl = (name, rows) => { const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };

  // Calfa'ya sor
  const CH = [];
  const AQ = [
    {re:/zarar/, go:'kampanya', src:'Kâr hesabı, Kampanya hesaplayıcı', a:() => `<b>Pamuklu havlu seti, 4'lü.</b> "2. ürüne %50" kampanyasında her sepette 12 TL zarar ediyorsun. Bu kampanyaya ${DS.km.k2 === 'skip' ? 'katılmamaya karar verdin, iyi ki.' : 'hâlâ karar vermedin; katılmamanı öneririm.'}`},
    {re:/fiyat.*(art|yüksel|zam)|artır|(^|\s)zam(\s|$)/, go:'fiyat', src:'Fiyat alarmları, Rakip takibi', a:() => { const p = findP('AT-KTN-BEJ'); return `<b>${esc(p.n)}.</b> Buybox sende ve en yakın rakip 579 TL. Şu an ${tl(p.ty)}; 569 TL'ye çıkarsan buybox'ta kalırsın.`; }},
    {re:/stok|bit(ecek|iyor)|sipariş ver/, go:'stok', src:'Stok tahmini', a:() => { const l = P.filter(p => stk(p).need); return l.length ? `${l.length} ürün için sipariş vermelisin: ${l.map(p => `<b>${esc(p.n)}</b> (${stk(p).need} adet)`).join(', ')}.` : 'Şu an sipariş vermen gereken ürün yok.'; }},
    {re:/soru|cevap/, go:'sorular', src:'Sorular', a:() => { const w = Q.filter(x => x.st === 'wait').length, b = Q.filter(x => x.st === 'bad').length; return `${w} soru taslağı onayını bekliyor${b ? `, ${b} soruda bilgi çelişiyor ve cevabı senin yazman gerekiyor` : ''}. Ortalama cevap süren 38 dk.`; }},
    {re:/en çok sat|çok satan|hangi ürün.*sat/, go:'urunler', src:'Ürünler, son 30 gün', a:() => { const l = P.slice().sort((a, b) => (b.sold.ty + b.sold.hb) - (a.sold.ty + a.sold.hb)).slice(0, 3); return 'Son 30 günde en çok satanlar: ' + l.map(p => `<b>${esc(p.n)}</b> ${p.sold.ty + p.sold.hb} adet`).join(', ') + '.'; }},
    {re:/kâr|kar\b|kazan/, go:'kar', src:'Kâr hesabı', a:() => { const t = sum(S); return `Kayıtlı ${S.length} satıştan ciron ${tl0(t.ciro)}, net kârın ${tl0(t.net)} (cironun ${pc(t.net, t.ciro)}'i). Son 30 günün tamamında net kâr 48.536 TL.`; }},
    {re:/reklam/, go:'reklam', src:'Reklam yöneticisi', a:() => { const z = AD.filter(x => x.net < 0 && x.st !== 'stop'); return z.length ? `${z.map(x => `<b>${esc(x.n)}</b>`).join(', ')} reklamı zarar ettiriyor. Durdurursan aylık ${tl0(-z.reduce((a, x) => a + x.net, 0))} kurtarırsın.` : 'Şu an zarar ettiren açık reklamın yok.'; }},
    {re:/puan/, go:'puan', src:'Mağaza puanı', a:() => 'Trendyol puanın 9,3, geçen hafta 9,5. Düşüş kargoya veriş süresinden; cumartesi kesim saatini 12:00\'ye çekmen yeterli.'},
    {re:/kampanya/, go:'kampanya', src:'Kampanya hesaplayıcı', a:() => `${KM.filter(k => !DS.km[k.id]).length} kampanya daveti karar bekliyor. Katılmaya değer olanlar: ${KM.filter(k => k.rec === 'ok').map(k => k.n).join(', ')}.`},
    {re:/kargo|iade/, go:'kargo', src:'Kargo ve iade', a:() => `${KG.filter(o => o.st === 'late').length} sipariş kargoya verilmeyi bekliyor, ${KG.filter(o => o.st === 'iade').length} iade talebi açık.`}
  ];
  const SUGQ = ['Geçen ay en çok hangi üründen zarar ettim?', 'Fiyatını artırabileceğim ürün var mı?', 'Hangi ürünlerin stoğu bitecek?', 'Reklamlarım kâr ediyor mu?', 'Kaç soru cevap bekliyor?'];
  const chatHtml = () => CH.length ? CH.map(m => m.me ? `<div class="cb me">${esc(m.t)}</div>` : `<div class="cb">${m.t}${m.src ? `<small>Kaynak: ${m.src}${m.go ? ` · <a class="link" href="#${m.go}">Aç</a>` : ''}</small>` : ''}</div>`).join('') : '<p class="muted cb-empty">Mağazan hakkında bir şey sor. Calfa sadece panelindeki veriye bakar; veri yoksa bilmiyorum der.</p>';
  V.asistan = () => `
    <div class="vh"><div><h1>Calfa'ya sor</h1><p>Bütün araçların verisinden, kaynağıyla cevap</p></div>${CH.length ? '<button class="btn" type="button" data-act="chClear">Sohbeti temizle</button>' : ''}</div>
    <div class="chat"><div class="chat-log" id="chat-log" aria-live="polite">${chatHtml()}</div>
      <div class="chat-sug">${SUGQ.map(q => `<button class="btn sm" type="button" data-act="chAsk" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <form class="chat-in" id="ask-f"><label class="skip" for="ask-in">Sorun</label><input id="ask-in" placeholder="Örneğin: bu hafta neye odaklanmalıyım?" autocomplete="off"><button class="btn pri" type="submit">Sor</button></form></div>`;
  const askCalfa = q => {
    q = q.trim(); if (!q) return; CH.push({me:1, t:q}); const log = $('chat-log'); if (log) { log.innerHTML = chatHtml() + '<div class="cb typing"><i></i><i></i><i></i></div>'; log.scrollTop = 1e6; }
    const l = q.toLocaleLowerCase('tr-TR'), m = AQ.find(x => x.re.test(l));
    setTimeout(() => { CH.push(m ? {t:m.a(), src:m.src, go:m.go} : {t:'Bu soruyu cevaplayacak veri panelde yok, tahmin yürütmek istemem. Kâr, satış, stok, soru, kampanya, reklam, kargo ya da mağaza puanı hakkında sorabilirsin.'}); if (curV === 'asistan') { reV(); const lg = $('chat-log'); if (lg) lg.scrollTop = 1e6; const i = $('ask-in'); if (i) i.focus(); } }, 650);
  };

  // Otomatik kurallar
  const R_EV = {bb:'Buybox giderse', stk:'Stok şu sayının altına inerse', km:'Kampanya birim kârı şu tutarın altındaysa', q:'Soru şu kadar saattir cevapsızsa'};
  const R_AC = {down:'Fiyatı 10 TL düşür', notify:'WhatsApp ve e-postayla haber ver', reject:'Kampanyaya katılma', draft:'Taslağı öne al ve haber ver'};
  DS.rules = DS.rules || [{ev:'bb', v:60, ac:'down', on:1, n:3}, {ev:'stk', v:20, ac:'notify', on:1, n:1}, {ev:'km', v:30, ac:'reject', on:1, n:2}, {ev:'q', v:6, ac:'draft', on:0, n:0}];
  const RLOG = [['Bugün 10:42', 'Buybox giderse fiyatı 10 TL düşür', 'Ranforce nevresim 1.249 → 1.239 TL, birim kâr 236 TL'], ['Dün 16:03', 'Stok 20\'nin altına inerse haber ver', 'Müslin battaniye için WhatsApp gönderildi'], ['8 Ara', 'Kampanya birim kârı 30 TL altındaysa katılma', '"2. ürüne %50" reddedildi, öneri olarak işaretlendi']];
  const rTxt = r => `${R_EV[r.ev].replace('şu sayının', r.v).replace('şu tutarın', r.v + ' TL').replace('şu kadar', r.v)}${r.ev === 'bb' ? ` ve birim kâr ${r.v} TL üstündeyse` : ''}, ${/^WhatsApp/.test(R_AC[r.ac]) ? R_AC[r.ac] : R_AC[r.ac][0].toLocaleLowerCase('tr-TR') + R_AC[r.ac].slice(1)}`;
  V.kural = () => `
    <div class="vh"><div><h1>Otomatik kurallar</h1><p>${DS.rules.filter(r => r.on).length} kural açık · ${A.plan} paketinde ${A.plan === 'Başlangıç' ? '0' : A.plan === 'Pro' ? '10' : 'sınırsız'} kural</p></div><button class="btn pri" type="button" data-act="ruAdd">Kural ekle</button></div>
    <div class="rules">${DS.rules.map((r, i) => `<div class="rule${r.on ? '' : ' off'}"><span class="ni-b" aria-hidden="true">⚡</span><div><b>${esc(rTxt(r))}</b><small>${r.n ? `Bu ay ${r.n} kez çalıştı` : 'Henüz çalışmadı'} · günde en fazla 3 kez</small></div>${sw(`data-ru="${i}"`, r.on, 'Kuralı aç ya da kapat')}<button class="btn sm" type="button" data-act="ruDel" data-i="${i}">Sil</button></div>`).join('') || '<p class="muted">Kural yok.</p>'}</div>
    <div class="box-h" style="margin-top:20px"><h2>Son çalışanlar</h2></div>
    ${tbl(['Zaman','Kural','Ne yaptı'], RLOG.map(r => `<tr><td class="mono muted">${r[0]}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`))}
    ${note('Güvenlik', 'Hiçbir kural fiyatı alt sınırının altına indiremez ve bir kural günde en fazla 3 kez çalışır. Her otomatik fiyat değişikliğinden sonra 8 saniye geri alma süresi olur ve sana bildirim gelir.')}`;
  M.ruAdd = () => openM(`${mHead('Kural ekle')}<form id="m-ru" novalidate><div class="m-body">
      <label>Eğer<select name="ev">${Object.entries(R_EV).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      ${field('Sınır (TL, adet ya da saat)', 'v', 'number', '60')}
      <label>O zaman<select name="ac">${Object.entries(R_AC).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <p class="muted">Kural kaydedilince hemen açılır. İstediğin an kapatabilirsin.</p></div>
      <div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Kuralı kaydet</button></div></form>`, 'sm');

  // Reklam yöneticisi
  const AD = [
    {id:'a1', n:'Keten gömlek, bej', mp:'Trendyol', spend:1840, ciro:14270, net:2960, bud:80, rec:'up'},
    {id:'a2', n:'Ranforce nevresim', mp:'Hepsiburada', spend:2210, ciro:16240, net:1140, bud:100, rec:'keep'},
    {id:'a3', n:'Pamuklu havlu seti, 4\'lü', mp:'Trendyol', spend:960, ciro:4490, net:-410, bud:40, rec:'stop'},
    {id:'a4', n:'Keten masa örtüsü', mp:'Trendyol', spend:480, ciro:1950, net:-95, bud:20, rec:'low'}
  ];
  const AD_R = {up:['ok','Bütçe artır'], keep:['info','Sürdür'], stop:['bad','Durdur'], low:['wait','Teklif düşür']};
  DS.adCap = DS.adCap || 300;
  const adRows = () => AD.map(a => `<tr><td>${esc(a.n)}</td><td>${mp(a.mp)}</td><td class="r">${tl0(a.spend)}</td><td class="r">${tl0(a.ciro)}</td><td class="r"${a.net < 0 ? ' style="color:var(--red)"' : ''}>${tl0(a.net)}</td><td class="r">${a.st === 'stop' ? '<span class="muted">Durdu</span>' : tl0(a.bud) + ' / gün'}</td><td>${a.st ? bd(a.st === 'stop' ? 'info' : 'ok', a.st === 'stop' ? 'Durduruldu' : a.st === 'up' ? 'Bütçe artırıldı' : 'Teklif düşürüldü') : bd(...AD_R[a.rec])}</td><td class="r nowrap">${a.st ? `<button class="btn sm" type="button" data-act="adUndo" data-id="${a.id}">Geri al</button>` : a.rec === 'keep' ? '' : `<button class="btn sm${a.rec === 'stop' ? ' pri' : ''}" type="button" data-act="adDo" data-id="${a.id}">${AD_R[a.rec][1]}</button>`}</td></tr>`).join('');
  V.reklam = () => {
    const live = AD.filter(a => a.st !== 'stop'), sp = AD.reduce((x, a) => x + a.spend, 0), nt = AD.reduce((x, a) => x + a.net, 0), bud = live.reduce((x, a) => x + a.bud, 0);
    return `
    <div class="vh"><div><h1>Reklam yöneticisi</h1><p>Trendyol ve Hepsiburada ürün reklamları, son 30 gün</p></div></div>
    ${cards([['Reklam harcaması', tl0(sp), 'Son 30 gün'], ['Reklamdan net kâr', tl0(nt), 'Maliyet, komisyon, kargo ve reklam sonrası'], ['Zarar ettiren', AD.filter(a => a.net < 0 && a.st !== 'stop').length, 'Açık reklamlarda', AD.some(a => a.net < 0 && a.st !== 'stop')], ['Günlük bütçe', tl0(bud) + ' / ' + tl0(DS.adCap), bud > DS.adCap ? 'Sınırı aşıyor' : 'Sınırın altında', bud > DS.adCap]])}
    ${(window.calfaAdPlan||(()=>''))(live.map(a=>({name:a.n,net:a.net,spend:a.spend,revenue:a.ciro,days:30,clicks:{a1:800,a2:950,a3:620,a4:250}[a.id],orders:{a1:45,a2:37,a3:12,a4:4}[a.id]})),DS.adCap,'Örnek veriler · Son 30 gün · Açık reklamlar')}
    ${tbl(['Ürün','Pazaryeri','>Harcama','>Ciro','>Net kâr','>Bütçe','Öneri',''], [adRows()], 'ad-rows')}
    <div class="filters" style="margin-top:14px;align-items:center"><label class="lbl-in">Günlük toplam bütçe sınırı<input class="num-in" style="width:90px" type="number" min="0" step="10" id="ad-cap" value="${DS.adCap}"> TL</label></div>
    ${note('Calfa notu', 'Havlu seti reklamı ciro getiriyor ama her şey düştükten sonra 410 TL zarar ettiriyor. Durdurup bu bütçeyi keten gömleğe kaydırırsan aynı harcamayla aylık yaklaşık 1.500 TL daha fazla kâr kalır. Önizlemede değişiklikler pazaryerine gönderilmez.')}`;
  };

  // E-ihracat
  const TRX = {
    'AT-KTN-BEJ': {EN:['Ayşe Tekstil Men\'s 100% Linen Shirt Regular Fit Long Sleeve Beige', '100% linen, breathable summer shirt for men. Regular fit, long sleeves, classic collar. Size chart: S chest 104 cm, M 108 cm, L 112 cm, XL 116 cm. Wash at 30 °C; may shrink 2-3% after the first wash.'], DE:['Ayşe Tekstil Herren Leinenhemd 100% Leinen Regular Fit Langarm Beige', 'Atmungsaktives Sommerhemd aus 100% Leinen. Regular Fit, lange Ärmel, klassischer Kragen. Brustumfang: S 104 cm, M 108 cm, L 112 cm, XL 116 cm. Bei 30 °C waschen; kann beim ersten Waschen 2-3% einlaufen.']},
    'AT-NVR-RNF': {EN:['Ayşe Tekstil 100% Cotton Percale Double Duvet Cover Set 200x220 Blue Stripe', '100% cotton percale. Set: 1 duvet cover 200 x 220 cm, 1 flat sheet 240 x 260 cm (not fitted), 2 pillowcases 50 x 70 cm. Machine washable at 40 °C.'], DE:['Ayşe Tekstil Bettwäsche-Set 100% Baumwolle Perkal Doppelbett 200x220 Blau gestreift', '100% Baumwoll-Perkal. Inhalt: 1 Bettbezug 200 x 220 cm, 1 Betttuch 240 x 260 cm (ohne Gummizug), 2 Kissenbezüge 50 x 70 cm. Waschbar bei 40 °C.']},
    'AT-BBK-MSL': {EN:['Ayşe Tekstil 4-Layer 100% Cotton Muslin Baby Blanket 90x110 cm Powder Pink', '4 layers of 100% cotton muslin, 90 x 110 cm. Breathable and gets softer with every wash. Wash at 30 °C.'], DE:['Ayşe Tekstil 4-lagige Musselin Babydecke 100% Baumwolle 90x110 cm Puder', '4 Lagen 100% Baumwoll-Musselin, 90 x 110 cm. Atmungsaktiv, wird mit jeder Wäsche weicher. Bei 30 °C waschen.']}
  };
  const CTRY = [['Almanya','€','EUR',190,15,19],['Birleşik Krallık','£','GBP',230,15,20],['ABD','$','USD',420,15,0]];
  DS.fx = DS.fx || {EUR:37.2, GBP:44.1, USD:34.6}; DS.ihM = DS.ihM || 350;
  let ihSku = 'AT-KTN-BEJ', ihLang = 'EN';
  const ihRows = () => { const p = findP(ihSku); return CTRY.map(([n, sym, cur, ship, kom, vat]) => { const fx = DS.fx[cur], base = (p.cost + ship + DS.ihM) / (1 - kom / 100), withVat = base * (1 + vat / 100), loc = Math.ceil(withVat / fx) - 0.1, net = loc * fx / (1 + vat / 100) * (1 - kom / 100) - p.cost - ship; return `<tr><td>${n}</td><td class="r mono">${sym} ${loc.toFixed(2).replace('.', ',')}</td><td class="r">${tl0(ship)}</td><td class="r">%${kom}${vat ? ` + KDV %${vat}` : ''}</td><td class="r">${tl0(net)}</td><td>${ship > 300 ? bd('wait','Kargo yüksek') : bd('ok','Kârlı')}</td></tr>`; }).join(''); };
  V.ihracat = () => { const t = TRX[ihSku][ihLang]; return `
    <div class="vh"><div><h1>E-ihracat</h1><p>İlan çevirisi ve yurt dışı fiyatı</p></div>${pick('data-ihl', [['EN','İngilizce'],['DE','Almanca']], ihLang, 'Dil')}</div>
    <div class="filters">${pick('data-ihs', Object.keys(TRX).map(k => [k, short(findP(k))]), ihSku, 'Ürün')}</div>
    <div class="two"><div class="box" style="margin:0"><div class="box-h"><h2>Başlık</h2><span class="muted">${t[0].length} karakter</span></div><p class="pt">${esc(t[0])}</p><div class="box-h" style="margin-top:14px"><h2>Açıklama</h2></div><p>${esc(t[1])}</p>
      <div class="acts" style="margin-top:14px"><button class="btn" type="button" data-act="ihCopy">Metni kopyala</button></div></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Kur ve hedef kâr</h2></div><p class="muted" style="margin-bottom:10px">Örnek kurlar, elle değiştirebilirsin.</p>
        <div class="fx">${Object.keys(DS.fx).map(c => `<label>${c}<input class="num-in" type="number" step="0.1" data-fx="${c}" value="${DS.fx[c]}"> TL</label>`).join('')}<label>Hedef birim kâr<input class="num-in" type="number" step="10" id="ih-m" value="${DS.ihM}"> TL</label></div></div></div>
    <div class="tbl-wrap" style="margin-top:14px"><table><thead><tr><th>Ülke</th><th class="r">Önerilen fiyat</th><th class="r">Kargo</th><th class="r">Komisyon ve vergi</th><th class="r">Birim net kâr</th><th>Durum</th></tr></thead><tbody id="ih-rows">${ihRows()}</tbody></table></div>
    ${note('Calfa notu', 'Fiyat 9 ile biter. ABD\'de kargo maliyeti kârın büyük kısmını götürüyor; önce Avrupa ile başla. Çeviri makine çevirisi değil, pazaryeri başlık kuralına göre yeniden yazıldı; yayınlamadan önce gözden geçir.')}`; };

  // Sezon takvimi
  const SZ = [
    {id:'yb', n:'Yılbaşı alışverişi', d:'15-31 Aralık', days:5, sku:'AT-HVL-4LU', x:2.4, km:'Sepette %20'},
    {id:'sv', n:'Sevgililer Günü', d:'1-14 Şubat', days:53, sku:'AT-NVR-RNF', x:1.8, km:'Flaş indirim'},
    {id:'an', n:'Anneler Günü', d:'Mayıs, ikinci pazar', days:151, sku:'AT-BBK-MSL', x:2.1, km:'Kupon'},
    {id:'yz', n:'Yaz sezonu', d:'Haziran-Ağustos', days:173, sku:'AT-KTN-BEJ', x:1.9, km:'Sepette indirim'},
    {id:'ks', n:'Kasım indirimleri', d:'11.11 ve Kasım sonu', days:336, sku:'AT-NVR-RNF', x:3.1, km:'Flaş indirim'}
  ];
  DS.sz = DS.sz || {yb:1, sv:1};
  let szSel = 'yb';
  V.sezon = () => { const s = SZ.find(x => x.id === szSel), p = findP(s.sku), d = DAILY[p.sku] || 1, dur = s.id === 'yz' ? 60 : 14, need = Math.max(0, Math.ceil(d * s.x * dur - p.stock)); return `
    <div class="vh"><div><h1>Sezon takvimi</h1><p>Önümüzdeki satış dönemleri, senin ürünlerine göre</p></div></div>
    ${tbl(['Dönem','Tarih','>Kalan','Öne çıkan ürün','>Geçen yıl','Hatırlat'], SZ.map(x => `<tr class="click${x.id === szSel ? ' sel' : ''}" data-szs="${x.id}"><td><b>${x.n}</b></td><td class="muted">${x.d}</td><td class="r">${bd(x.days <= 14 ? 'bad' : x.days <= 60 ? 'wait' : 'ok', x.days + ' gün')}</td><td>${esc(findP(x.sku).n)}</td><td class="r">${String(x.x).replace('.', ',')} kat satış</td><td>${sw(`data-sz="${x.id}"`, DS.sz[x.id], x.n + ' hatırlatması')}</td></tr>`))}
    <div class="box" style="margin-top:14px"><div class="box-h"><h2>${s.n} hazırlığı</h2>${bd(s.days <= 14 ? 'bad' : 'info', s.days <= 14 ? 'Bu hafta' : s.days + ' gün var')}</div>
      <ul class="cks"><li class="ck ${need ? 'warn' : 'ok'}"><i aria-hidden="true">${need ? '!' : '✓'}</i><span>${esc(p.n)}: dönem boyunca yaklaşık ${Math.ceil(d * s.x * dur)} adet satış bekleniyor, stoğun ${p.stock}. ${need ? `${need} adet daha hazırla.` : 'Stoğun yeterli.'}</span></li>
      <li class="ck warn"><i aria-hidden="true">!</i><span>"${s.km}" tipi kampanya davetlerini kabul etmeden önce Kampanya hesaplayıcıda kârını kontrol et.</span></li>
      <li class="ck ok"><i aria-hidden="true">✓</i><span>Stüdyo'da dönem için kampanya ve story görseli hazırla.</span></li></ul>
      <div class="acts" style="margin-top:12px"><a class="btn pri" href="#stok">Stok tahminine git</a><a class="btn" href="#kampanya">Kampanyalar</a><a class="btn" href="#studyo">Stüdyo</a></div></div>`; };

  // Muhasebe ve e-fatura
  const INV = [
    {id:'T-48213', t:'E-arşiv', who:'Bireysel alıcı', n:'Keten gömlek, bej', amt:549, st:'ok'},
    {id:'H-77120', t:'E-fatura', who:'Kurumsal alıcı', n:'Ranforce nevresim', amt:1279, st:'wait'},
    {id:'T-48201', t:'E-arşiv', who:'Bireysel alıcı', n:'Müslin battaniye', amt:329, st:'wait'},
    {id:'T-48190', t:'İade faturası', who:'Bireysel alıcı', n:'Keten gömlek, bej', amt:-549, st:'draft'},
    {id:'TY-KOM-12', t:'Komisyon faturası', who:'Trendyol', n:'Kasım komisyonu', amt:4812, st:'match'},
    {id:'HB-KOM-12', t:'Komisyon faturası', who:'Hepsiburada', n:'Kasım komisyonu', amt:2108, st:'match'}
  ];
  const INV_S = {ok:['ok','Kesildi'], wait:['wait','Onay bekliyor'], draft:['info','Taslak'], match:['ok','Eşleşti']};
  DS.acc = DS.acc || '';
  V.muhasebe = () => { const out = INV.filter(i => i.t !== 'Komisyon faturası'), kdv = Math.round(out.filter(i => i.st === 'ok').reduce((a, i) => a + i.amt, 0) * 20 / 120); return `
    <div class="vh"><div><h1>Muhasebe ve e-fatura</h1><p>Aralık 2026</p></div><div class="acts"><button class="btn" type="button" data-act="invCsv">Muhasebe dosyasını indir</button><button class="btn pri" type="button" data-act="invAll"${INV.some(i => i.st === 'wait') ? '' : ' disabled'}>Bekleyenleri onayla</button></div></div>
    ${cards([['Kesilen fatura', INV.filter(i => i.st === 'ok').length, 'Bu ay'], ['Onay bekleyen', INV.filter(i => i.st === 'wait').length, 'Sen ya da muhasebecin onaylar', INV.some(i => i.st === 'wait')], ['Eşleşen komisyon faturası', INV.filter(i => i.st === 'match').length, 'Trendyol ve Hepsiburada'], ['Kesilen faturalarda KDV', tl0(kdv), 'Örnek hesap']])}
    ${tbl(['Belge','Tür','Alıcı','Ürün','>Tutar','Durum',''], INV.map(i => `<tr><td class="mono">${i.id}</td><td>${i.t}</td><td class="muted">${esc(i.who)}</td><td>${esc(i.n)}</td><td class="r">${tl(i.amt)}</td><td>${bd(...INV_S[i.st])}</td><td class="r">${i.st === 'wait' ? `<button class="btn sm pri" type="button" data-act="invOk" data-id="${i.id}">Onayla ve kes</button>` : i.st === 'draft' ? `<button class="btn sm" type="button" data-act="invOk" data-id="${i.id}">Onayla</button>` : ''}</td></tr>`))}
    <div class="box" style="margin-top:14px"><div class="box-h"><h2>Muhasebe bağlantısı</h2>${DS.acc ? bd('ok','Bağlı') : bd('wait','Bağlı değil')}</div><p class="muted">${DS.acc ? esc(DS.acc) + ' ile aktarım açık. Faturalar onaylandıkça aktarılır.' : 'Faturaları muhasebe programına API ile aktarabilir ya da ay sonunda dosya olarak muhasebecine gönderebilirsin.'}</p><div class="acts" style="margin-top:12px"><button class="btn" type="button" data-act="accSet">${DS.acc ? 'Bağlantıyı değiştir' : 'Bağla'}</button></div></div>
    ${note('Önizleme', 'Faturalar gerçekte e-fatura entegratörün üzerinden kesilir. Bu ekranda hiçbir fatura kesilmez ve hiçbir yere gönderilmez.')}`; };
  M.accSet = () => openM(`${mHead('Muhasebe bağlantısı')}<form id="m-acc" novalidate><div class="m-body"><label>Yöntem<select name="m"><option>Muhasebe programına API ile aktarım</option><option>Ay sonunda Excel ve CSV dosyası</option><option>Muhasebecime her ay e-posta</option></select></label><p class="muted">API bilgilerini muhasebe programının entegrasyon ayarlarından alırsın. Önizlemede bilgi istenmez ve kaydedilmez.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Kaydet</button></div></form>`, 'sm');

  // Ekip ve yetkiler
  const ROLES = {Sahip:['Her şey','Paket ve fatura dahil'], Yönetici:['Fiyat, kampanya ve reklam onayı','Paket ve hesap silme hariç'], 'Müşteri hizmetleri':['Sorular, kargo ve iade','Fiyata ve kampanyaya dokunamaz'], İzleyici:['Sadece görüntüleme','Kâr ve fatura dahil, değişiklik yok']};
  DS.team = DS.team || [{n:'Ayşe Yılmaz', e:'sahip@ornek-magaza.com', r:'Sahip', st:'Aktif'}, {n:'Mert Kaya', e:'mert@ornek-magaza.com', r:'Yönetici', st:'Aktif'}, {n:'Zeynep Demir', e:'zeynep@ornek-magaza.com', r:'Müşteri hizmetleri', st:'Aktif'}];
  const TLIM = {'Başlangıç':1, 'Pro':3, 'İşletme':10};
  const TLOG = [['Bugün 15:20','Zeynep Demir','14 soru taslağını onayladı'],['Bugün 11:05','Mert Kaya','Ranforce nevresim fiyatını 1.225 TL yaptı'],['Dün 18:40','Zeynep Demir','T-48190 iade talebini Ayşe\'ye bıraktı']];
  V.ekip = () => `
    <div class="vh"><div><h1>Ekip ve yetkiler</h1><p>${DS.team.length} / ${TLIM[A.plan]} kişi (${A.plan} paketi)</p></div><button class="btn pri" type="button" data-act="tmAdd">Üye davet et</button></div>
    ${tbl(['Kişi','E-posta','Rol','Durum',''], DS.team.map((m, i) => `<tr><td><span class="pc"><span class="av sm">${esc(ini(m.n))}</span>${esc(m.n)}</span></td><td class="muted">${esc(m.e)}</td><td>${m.r === 'Sahip' ? 'Sahip' : `<label class="skip" for="tr-${i}">${esc(m.n)} rolü</label><select id="tr-${i}" data-tmr="${i}">${Object.keys(ROLES).filter(r => r !== 'Sahip').map(r => `<option${r === m.r ? ' selected' : ''}>${r}</option>`).join('')}</select>`}</td><td>${bd(m.st === 'Aktif' ? 'ok' : 'wait', m.st)}</td><td class="r">${m.r === 'Sahip' ? '' : `<button class="btn sm" type="button" data-act="tmDel" data-i="${i}">Çıkar</button>`}</td></tr>`))}
    <div class="two" style="margin-top:14px"><div class="box" style="margin:0"><div class="box-h"><h2>Roller</h2></div><dl class="kv2 wide">${Object.entries(ROLES).map(([r, [a, b]]) => `<dt>${r}</dt><dd>${a}<small class="muted" style="display:block">${b}</small></dd>`).join('')}</dl></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Son işlemler</h2></div><ul class="rv-list">${TLOG.map(l => `<li><b>${esc(l[1])}</b> ${esc(l[2])}<small class="muted" style="display:block">${l[0]}</small></li>`).join('')}</ul></div></div>`;
  M.tmAdd = () => DS.team.length >= TLIM[A.plan] ? openM(`${mHead('Üye davet et')}<div class="m-body"><p class="flag">${A.plan} paketinde ${TLIM[A.plan]} kişi olabilir ve ekibin dolu.</p><p>İşletme paketi 10 kişiye kadar izin verir.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="button" data-set="Faturalandırma">Paketi yükselt</button></div>`, 'sm') : openM(`${mHead('Üye davet et')}<form id="m-tm" novalidate><div class="m-body">${field('Ad soyad', 'n', 'text', 'Örneğin: Can Öztürk')}${field('E-posta', 'e', 'email', 'ornek@magazan.com')}<label>Rol<select name="r">${Object.keys(ROLES).filter(r => r !== 'Sahip').map(r => `<option>${r}</option>`).join('')}</select></label><p class="muted">Önizlemede davet e-postası gönderilmez.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Davet et</button></div></form>`, 'sm');

  // Stüdyo video
  const VQ = [{n:'Keten gömlek, bej', f:'Kare, 10 sn', st:'ok', sku:'AT-KTN-BEJ'}];
  let vSku = 'AT-KTN-BEJ', vFmt = 'sq';
  const VLIM = {'Başlangıç':0, 'Pro':10, 'İşletme':50};
  V.video = () => { const p = findP(vSku), used = VQ.length; return `
    <div class="vh"><div><h1>Stüdyo video</h1><p>Bu ay ${used} / ${VLIM[A.plan]} video</p></div></div>
    <div class="filters"><label class="lbl-in">Ürün<select id="v-sku">${P.map(x => `<option value="${esc(x.sku)}"${x.sku === vSku ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label>${pick('data-vf', [['sq','Kare, 10 sn'],['tall','Story, 9:16']], vFmt, 'Biçim')}</div>
    <div class="two"><div class="box vbox" style="margin:0"><div class="vid-stage ${vFmt}"><span class="vid-prod">${cover(p, 'vid-cov')}</span><i class="vid-sheen"></i><b>${vFmt === 'sq' ? '1080 x 1080 · 10 sn' : '1080 x 1920 · 8 sn'}</b></div></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Hareket</h2></div><ul class="cks"><li class="ck ok"><i aria-hidden="true">✓</i><span>Yavaş yakınlaşma ve hafif dönüş</span></li><li class="ck ok"><i aria-hidden="true">✓</i><span>Işık geçişi, ürün rengi değişmez</span></li><li class="ck ok"><i aria-hidden="true">✓</i><span>Yazı, logo ve müzik yok</span></li></ul>
        <div class="acts" style="margin-top:14px"><button class="btn pri" type="button" data-act="vGen"${used >= VLIM[A.plan] ? ' disabled' : ''}>Video üret</button></div>${used >= VLIM[A.plan] ? '<p class="muted" style="margin-top:8px">Bu ayki video sınırın doldu.</p>' : ''}</div></div>
    <div class="box-h" style="margin-top:20px"><h2>Videolar</h2></div>
    ${tbl(['Ürün','Biçim','Durum',''], VQ.map((v, i) => `<tr><td>${esc(v.n)}</td><td>${v.f}</td><td>${v.st === 'ok' ? bd('ok','Hazır') : bd('wait','Üretiliyor')}</td><td class="r">${v.st === 'ok' ? `<button class="btn sm" type="button" data-toast="Önizleme: video dosyası indirilmedi">İndir</button>` : ''}</td></tr>`))}`; };

  // Mobil uygulama
  DS.push = DS.push || {f:1, q:1, k:0};
  V.mobil = () => { const fq = F.find(f => f.rec && !(findP(f.sku).hb <= f.rec)), qq = Q.find(x => x.st === 'wait'); return `
    <div class="vh"><div><h1>Mobil uygulama</h1><p>Calfa'yı telefonuna kur, onayları bildirimden ver</p></div></div>
    <div class="two"><div class="box" style="margin:0;display:grid;place-items:center"><div class="phone">
        <div class="ph-notch"></div>
        ${fq ? `<div class="ph-card"><small>Calfa · şimdi</small><b>Fiyat önerisi</b><span>${esc(findP(fq.sku).n)} ${tl(fq.rec)}</span><div class="ph-acts"><button type="button" class="ph-b" data-act="mbSkip">Geç</button><button type="button" class="ph-b pri" data-act="mbPrice" data-id="${fq.id}">Onayla</button></div></div>` : '<div class="ph-card"><small>Calfa</small><b>Fiyat önerisi yok</b><span>Buybox\'lar sende.</span></div>'}
        ${qq ? `<div class="ph-card"><small>Calfa · ${esc(qq.t)}</small><b>Soru taslağı</b><span>${esc(qq.q)}</span><div class="ph-acts"><button type="button" class="ph-b pri" data-act="mbQ" data-id="${qq.id}">Onayla ve gönder</button></div></div>` : '<div class="ph-card"><small>Calfa</small><b>Bekleyen soru yok</b></div>'}
      </div><p class="muted" style="margin-top:10px;font-size:13px">Telefondaki onaylar paneldekiyle aynı işi yapar.</p></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Telefona kur</h2></div><ol class="steps-sm"><li>Telefonunda bu paneli aç.</li><li>Tarayıcı menüsünden "Ana ekrana ekle"yi seç.</li><li>Calfa ikonu ana ekranına gelir; yüz ya da parmak iziyle açılır.</li></ol>
        <div class="box-h" style="margin-top:16px"><h2>Bildirimler</h2></div>
        ${[['f','Fiyat önerileri'],['q','Soru taslakları'],['k','Kampanya davetleri']].map(([k, n]) => `<div class="todo"><span>${n}</span>${sw(`data-push="${k}"`, DS.push[k], n + ' bildirimi')}</div>`).join('')}</div></div>`; };

  Object.assign(ACT, {
    chAsk: b => askCalfa(b.dataset.q),
    chClear: () => { CH.length = 0; reV(); },
    ruAdd: () => M.ruAdd(),
    ruDel: b => { const i = +b.dataset.i, r = DS.rules.splice(i, 1)[0]; dsave(); reV(); showUndo('Kural silindi.', () => { DS.rules.splice(i, 0, r); dsave(); if (curV === 'kural') reV(); }); },
    adDo: b => { const a = AD.find(x => x.id === b.dataset.id); a.st = a.rec; if (a.rec === 'up') { a.ob = a.bud; a.bud = Math.round(a.bud * 1.25); } if (a.rec === 'low') { a.ob = a.bud; a.bud = Math.round(a.bud * .7); } reV(); toast('Önizleme: reklam değişikliği pazaryerine gönderilmedi'); },
    adUndo: b => { const a = AD.find(x => x.id === b.dataset.id); if (a.ob) a.bud = a.ob; delete a.st; delete a.ob; reV(); },
    ihCopy: () => { const t = TRX[ihSku][ihLang].join('\n\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Metin panoya kopyalandı'), () => toast('Kopyalanamadı, metni elle seç')); },
    invOk: b => { const i = INV.find(x => x.id === b.dataset.id); i.st = 'ok'; reV(); toast(i.id + ' onaylandı. Önizleme: fatura kesilmedi.'); },
    invAll: () => { const l = INV.filter(i => i.st === 'wait'); l.forEach(i => { i.st = 'ok'; }); reV(); toast(l.length + ' fatura onaylandı. Önizleme: fatura kesilmedi.'); },
    invCsv: () => csvDl('muhasebe-aralik-2026.csv', [['Belge','Tür','Alıcı','Ürün','Tutar','KDV','Durum']].concat(INV.map(i => [i.id, i.t, i.who, i.n, i.amt, Math.round(i.amt * 20 / 120), INV_S[i.st][1]]))),
    accSet: () => M.accSet(),
    tmAdd: () => M.tmAdd(),
    tmDel: b => { const i = +b.dataset.i, m = DS.team.splice(i, 1)[0]; dsave(); reV(); showUndo(m.n + ' ekipten çıkarıldı.', () => { DS.team.splice(i, 0, m); dsave(); if (curV === 'ekip') reV(); }); },
    vGen: () => { const p = findP(vSku), v = {n:p.n, f:vFmt === 'sq' ? 'Kare, 10 sn' : 'Story, 9:16', st:'wait', sku:p.sku}; VQ.unshift(v); reV(); setTimeout(() => { v.st = 'ok'; if (curV === 'video') reV(); toast('Video hazır: ' + p.n); }, 2400); },
    mbSkip: () => toast('Öneri sonraya bırakıldı'),
    mbPrice: b => { const f = F.find(x => x.id === b.dataset.id), p = findP(f.sku), k = f.mp === 'Trendyol' ? 'ty' : 'hb', old = p[k], ob = p.bb; p[k] = f.rec; p.bb = 'ok'; reV(); showUndo(`${p.n}: fiyat ${tl(f.rec)} yapıldı.`, () => { p[k] = old; p.bb = ob; if (curV === 'mobil') reV(); }); },
    mbQ: b => { const x = Q.find(q => q.id === b.dataset.id); x.st = 'ok'; x.t = 'şimdi'; reV(); toast('Cevap gönderildi. Önizleme: pazaryerine gönderilmedi.'); }
  });
  Object.assign(SEL, {
    ihl: v => { ihLang = v; reV(); }, ihs: v => { ihSku = v; reV(); }, szs: v => { szSel = v; reV(); }, vf: v => { vFmt = v; reV(); }
  });

  // ---------- router
  let curV = '', curA = '';
  // Kurulum sihirbazı
  DS.kur = DS.kur || {step:0, mp:'Trendyol', test:false, sss:{}, ch:{wa:true, tg:false, em:true}, mode:'onay', done:false};
  const KSSS = [
    ['kargo', 'Kargoya veriş süresi', 'Siparişler en geç 1 iş günü içinde kargoya verilir.', '12 ilanın 9\'unda ve son 30 günün sipariş verisinde'],
    ['firma', 'Kargo firması', 'Gönderiler Trendyol Express ile yapılır.', 'Son 30 günün siparişlerinde'],
    ['iade', 'İade', 'Ürünü teslim aldıktan sonra 14 gün içinde ücretsiz iade edebilirsiniz.', 'Pazaryeri iade kuralı'],
    ['fatura', 'Fatura', 'Tüm siparişlerde e-arşiv fatura kesilir ve paketle birlikte gönderilir.', 'Muhasebe ayarların'],
    ['beden', 'Beden ve ölçü', 'Beden tabloları her ilanın görsellerinde ve açıklamasında yer alır.', '6 ilanın 5\'inde'],
    ['garanti', 'Üretim hatası', 'Üretim hatası olan ürünleri kargo ücreti bizden olmak üzere değiştiriyoruz.', 'Mağaza açıklaman']
  ];
  const kurDone = () => [DS.kur.mp, DS.kur.test, Object.values(DS.kur.sss).filter(x => x && x.ok).length >= 3, DS.kur.done].filter(Boolean).length;
  const kurBanner = () => DS.kur.done ? '' : `<a class="kur-ban" href="#kurulum"><span class="kur-ban-ic" aria-hidden="true">${kurDone()}/4</span><span><b>Kurulumu tamamla</b><small>Mağazanı bağla, SSS'ini onayla, bildirim kanalını seç. Yaklaşık 5 dakika.</small></span><span class="kur-ban-go" aria-hidden="true">→</span></a>`;
  const KST = ['Pazaryeri', 'API anahtarı', 'Mağaza SSS\'i', 'Bildirim ve mod'];
  V.kurulum = () => {
    const k = DS.kur, st = k.step;
    const bar = `<ol class="kur-steps">${KST.map((n, i) => `<li class="${i < st ? 'done' : i === st ? 'cur' : ''}"><span>${i < st ? '✓' : i + 1}</span>${n}</li>`).join('')}</ol>`;
    let b = '';
    if (st === 0) b = `<h2>Hangi pazaryerinde satıyorsun?</h2><p class="muted">Sonradan diğerini de ekleyebilirsin.</p>
      <div class="kur-pick">${[['Trendyol', 'ty', 't'], ['Hepsiburada', 'hb', 'h'], ['İkisi de', 'both', '']].map(([n, c, l]) => `<button type="button" class="kur-opt${k.mp === n ? ' on' : ''}" data-act="kuMp" data-mp="${n}" aria-pressed="${k.mp === n}"><span class="kur-mks">${l ? `<span class="mk ${c === 'ty' ? 'ty' : 'hb'}">${l}</span>` : '<span class="mk ty">t</span><span class="mk hb">h</span>'}</span><b>${n}</b></button>`).join('')}</div>`;
    if (st === 1) { const hb = k.mp === 'Hepsiburada'; b = `<h2>${hb ? 'Hepsiburada' : 'Trendyol'} API anahtarını bağla</h2>
      <div class="flag kur-warn"><b>Önizleme:</b> buraya gerçek anahtarını yazma. Bu demo bilgileri hiçbir yere göndermez; "Örnek anahtarla dene" ile akışı görebilirsin.</div>
      <ol class="steps-sm"><li>${hb ? 'Hepsiburada satıcı panelinde Entegrasyonlar bölümünü aç.' : 'Trendyol satıcı panelinde Hesap Bilgilerim altından Entegrasyon Bilgileri sayfasını aç.'}</li><li>Satıcı ID, API Key ve API Secret değerlerini kopyala.</li><li>Aşağıya yapıştırıp bağlantıyı test et. Mağaza şifren gerekmez.</li></ol>
      <form id="kur-key" class="kur-form" novalidate>
        <label>Satıcı ID<input name="sid" inputmode="numeric" autocomplete="off" value="${k.test ? '000000' : ''}"><span class="help"></span></label>
        <label>API Key<input name="key" autocomplete="off" value="${k.test ? 'ornek-anahtar' : ''}"><span class="help"></span></label>
        <label>API Secret<input name="sec" type="password" autocomplete="off" value="${k.test ? 'ornek-gizli' : ''}"><span class="help"></span></label>
        <div class="dr-act" style="justify-content:flex-start"><button type="button" class="btn" data-act="kuFill">Örnek anahtarla dene</button><button type="button" class="btn pri" data-act="kuTest" id="kur-test">Bağlantıyı test et</button></div>
      </form>
      <div id="kur-res">${k.test ? kurRes() : ''}</div>`; }
    if (st === 2) { const n = Object.values(k.sss).filter(x => x && x.ok).length; b = `<h2>Mağaza SSS'ini onayla</h2><p class="muted">Calfa ilanlarından ve sipariş verinden bu taslakları çıkardı. Müşteri sorularına sadece senin onayladığın bilgilerle cevap verir. Gerekirse metni düzenle.</p>
      <p class="kur-count">${bd(n >= 3 ? 'ok' : 'wait', n + ' / ' + KSSS.length + ' onaylandı')} <span class="muted">En az 3 onay gerekli</span></p>
      <div class="kur-sss">${KSSS.map(([id, h, t, src]) => { const x = k.sss[id] || {}; if (x.del) return ''; return `<div class="kur-q${x.ok ? ' ok' : ''}"><div class="kur-q-h"><b>${h}</b>${x.ok ? bd('ok', 'Onaylandı') : bd('info', 'AI taslağı')}</div><textarea id="sss-${id}" rows="2" aria-label="${esc(h)}">${esc(x.t || t)}</textarea><div class="kur-q-f"><small class="muted">Kaynak: ${src}</small><span>${x.ok ? `<button type="button" class="btn sm" data-act="kuUn" data-id="${id}">Geri al</button>` : `<button type="button" class="btn sm" data-act="kuDel" data-id="${id}">Kaldır</button><button type="button" class="btn sm pri" data-act="kuOk" data-id="${id}">Onayla</button>`}</span></div></div>`; }).join('')}</div>`; }
    if (st === 3) b = `<h2>Bildirim ve cevap modu</h2>
      <div class="box-h" style="margin-top:6px"><h3>Yeni soru gelince nereden haber verelim?</h3></div>
      ${[['wa', 'WhatsApp'], ['tg', 'Telegram'], ['em', 'E-posta']].map(([c, n]) => `<div class="todo"><span>${n}</span>${sw(`data-kch="${c}"`, k.ch[c], n)}</div>`).join('')}
      <div class="box-h" style="margin-top:16px"><h3>Cevap modu</h3></div>
      <div class="kur-pick two">${[['onay', 'Onaylı mod', 'Her cevap senin onayını bekler. Önerilen.'], ['oto', 'Güvenli sorularda otomatik', 'Kargo, iade ve fatura gibi SSS\'te cevabı olan sorular kendiliğinden gider; diğerleri onay bekler.']].map(([m, n, d]) => `<button type="button" class="kur-opt wide${k.mode === m ? ' on' : ''}" data-act="kuMode" data-m="${m}" aria-pressed="${k.mode === m}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`;
    const nextOk = st === 0 || (st === 1 && k.test) || (st === 2 && Object.values(k.sss).filter(x => x && x.ok).length >= 3) || st === 3;
    return `<div class="vh"><div><h1>Kurulum</h1><p>Mağazanı Calfa'ya bağla. Yaklaşık 5 dakika.</p></div>${k.done ? bd('ok', 'Kurulum tamam') : ''}</div>
      ${bar}<div class="box kur-box">${b}<div class="kur-nav">${st > 0 ? '<button type="button" class="btn" data-act="kuBack">Geri</button>' : '<span></span>'}<button type="button" class="btn pri" data-act="${st === 3 ? 'kuFin' : 'kuNext'}"${nextOk ? '' : ' disabled'}>${st === 3 ? 'Kurulumu bitir' : 'Devam'}</button></div></div>
      <p class="muted" style="font-size:13px;margin-top:10px">Önizleme: hiçbir bilgi pazaryerine ya da başka bir yere gönderilmez.</p>`;
  };
  const kurRes = () => `<ul class="kur-res">${[['ok', 'Soru-cevap servisi', 'Okuma ve cevaplama izni var'], ['ok', 'Ürün bilgileri', 'Okuma izni var, 6 ürün bulundu'], ['info', 'Fiyat ve stok güncelleme', 'Kapalı. Sadece ilgili araçları açarsan istenir.']].map(([s, n, d]) => `<li>${bd(s, s === 'ok' ? 'Hazır' : 'Kapalı')}<span><b>${n}</b><small>${d}</small></span></li>`).join('')}</ul>`;
  Object.assign(ACT, {
    kuMp: b => { DS.kur.mp = b.dataset.mp; dsave(); reV(); },
    kuNext: () => { DS.kur.step = Math.min(3, DS.kur.step + 1); dsave(); reV(); scrollTo(0, 0); },
    kuBack: () => { DS.kur.step = Math.max(0, DS.kur.step - 1); dsave(); reV(); },
    kuFill: () => { const f = $('kur-key'); f.sid.value = '000000'; f.key.value = 'ornek-anahtar'; f.sec.value = 'ornek-gizli'; },
    kuTest: () => { const f = $('kur-key'); let bad = false; [['sid', v => /^\d{3,}$/.test(v), 'Satıcı ID sadece rakamlardan oluşur.'], ['key', v => v.length >= 6, 'API Key eksik görünüyor.'], ['sec', v => v.length >= 6, 'API Secret eksik görünüyor.']].forEach(([n, ok, m]) => { const i = f[n], h = i.parentElement.querySelector('.help'), g = ok(i.value.trim()); i.setAttribute('aria-invalid', !g); h.textContent = g ? '' : m; if (!g) bad = true; }); if (bad) return; const t = $('kur-test'); t.disabled = true; t.textContent = 'Test ediliyor'; setTimeout(() => { DS.kur.test = true; dsave(); reV(); toast('Bağlantı kuruldu. Önizleme: gerçek bir mağazaya bağlanılmadı.'); }, 900); },
    kuOk: b => { const id = b.dataset.id; DS.kur.sss[id] = {ok:true, t:$('sss-' + id).value.trim()}; dsave(); reV(); },
    kuUn: b => { const id = b.dataset.id; DS.kur.sss[id] = {ok:false, t:$('sss-' + id).value.trim()}; dsave(); reV(); },
    kuDel: b => { const id = b.dataset.id, old = DS.kur.sss[id]; DS.kur.sss[id] = {del:true}; dsave(); reV(); showUndo('SSS maddesi kaldırıldı.', () => { DS.kur.sss[id] = old; dsave(); if (curV === 'kurulum') reV(); }); },
    kuMode: b => { DS.kur.mode = b.dataset.m; dsave(); reV(); },
    kuFin: () => { DS.kur.done = true; dsave(); toast('Kurulum tamam. Calfa yeni soruları izlemeye başladı (önizleme).'); location.hash = 'sorular'; }
  });
  const show = () => {
    const h = location.hash.slice(1);
    let v = h.split('/')[0], arg = decodeURIComponent(h.split('/')[1] || '');
    if (!(v in V)) v = 'genel';
    if (v !== curV && (v === 'trendyol' || v === 'hepsiburada')) mpTab = 'Genel';
    if ((v === 'trendyol' || v === 'hepsiburada') && arg && v !== curV) mpTab = arg;
    const changed = v !== curV || arg !== curA;
    curV = v; curA = arg;
    view.innerHTML = V[v](arg);
    if (changed) { view.classList.remove('vin'); void view.offsetWidth; view.classList.add('vin'); }
    const navKey = v === 'urun' ? 'urunler' : v;
    document.querySelectorAll('.sb-nav a').forEach(a => a.dataset.v === navKey ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
    document.querySelectorAll('.sb-more').forEach(sgm => { if (sgm.querySelector('[aria-current]') && sgm.hidden) { sgm.hidden = false; const g = document.querySelector('[aria-controls="' + sgm.id + '"]'); if (g) g.setAttribute('aria-expanded', 'true'); } });
    $('sb').classList.remove('open');
    if (v === 'genel') chart();
    if (v === 'kar') calc();
    if (v === 'studyo') { const o = loadP(); const gm = $('gen-m'); if (gm) { $('gen-p').value = o[gm.value] || ''; genOut(); } }
    $('cnt-q').textContent = Q.filter(x => x.st === 'wait' || x.st === 'bad').length;
    const fc = F.filter(f => { const p = findP(f.sku), mine = f.mp === 'Trendyol' ? p.ty : p.hb; return !f.ok && !(f.rec && mine <= f.rec); }).length;
    $('cnt-f').textContent = fc; $('cnt-f').hidden = !fc;
  };
  addEventListener('hashchange', () => { show(); scrollTo(0, 0); });
  document.querySelectorAll('.sb-grp').forEach(g => g.addEventListener('click', () => { const m = $(g.getAttribute('aria-controls')), o = m.hidden; m.hidden = !o; g.setAttribute('aria-expanded', o); }));

  function chart(){
    const fig = $('chart'); if (!fig) return;
    const ty = Array.from({length:30}, (_, i) => 6200 + Math.round(1500*Math.sin(i/3.1) + 900*Math.sin(i*1.7) + i*40));
    const hb = Array.from({length:30}, (_, i) => 2400 + Math.round(700*Math.sin(i/2.4+1) + 500*Math.sin(i*2.3) + i*25));
    const draw = () => {
      const W = fig.clientWidth, H = fig.clientHeight, pl = 52, pr = 8, pt = 8, pb = 24, max = 10000;
      const x = i => pl + i*(W-pl-pr)/29, y = v => pt + (1 - v/max)*(H-pt-pb);
      const line = (d, c) => `<polyline points="${d.map((v,i) => x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
      const grid = [0,2500,5000,7500,10000].map(v => `<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="var(--muted)">${v/1000}k</text>`).join('');
      const xl = (W < 520 ? [0,14,29] : [0,5,10,15,20,25,29]).map(i => `<text x="${x(i)}" y="${H-6}" text-anchor="middle" font-size="11" fill="var(--muted)">${i+1}</text>`).join('');
      fig.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${grid}${line(ty,'var(--c-ty)')}${line(hb,'var(--c-hb)')}${xl}</svg>`;
    };
    if (ro) ro.disconnect(); ro = new ResizeObserver(draw); ro.observe(fig); draw();
  }
  let cFoto = null;
  function calc(){
    const ids = ['fiyat','maliyet','kom','kargo','kdv'];
    const val = () => ids.map(id => parseFloat($('c-' + id).value) || 0);
    const run = () => {
      const [f, m, k, c, v] = val();
      const kom = f*k/100, gross = f-m-kom-c, kdv = Math.max(gross,0)*v/(100+v), net = gross-kdv;
      const el = $('c-net'); el.textContent = tl2(net); el.classList.toggle('neg', net < 0);
      $('c-br').innerHTML = [['Satış',f],['Maliyet',-m],['Komisyon',-kom],['Kargo',-c],['Ödenecek KDV',-kdv],['Net kâr',net]].map(([a,b]) => `<div${a === 'Net kâr' ? ' class="nt"' : ''}><span>${a}</span><span>${tl2(b)}</span><span class="muted">${f ? pc(Math.abs(b), f) : ''}</span></div>`).join('');
    };
    $('calc').addEventListener('submit', e => { e.preventDefault(); run(); const n = $('c-net'); n.classList.remove('pulse'); void n.offsetWidth; n.classList.add('pulse'); });
    $('c-save').addEventListener('click', () => {
      const ad = $('c-ad').value.trim();
      if (!ad) { $('c-msg').textContent = 'Kaydetmek için ürün adı yaz.'; $('c-ad').focus(); return; }
      const [f, m, k, c] = val();
      const sku = 'AT-' + ad.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '').slice(0, 3).toLocaleUpperCase('tr-TR') + '-' + String(P.length + 1).padStart(3, '0');
      P.push({sku, n:ad, cat:'Kâr hesabından', ty:f, hb:null, stock:0, bb:'ok', cost:m, kargo:c, kom:k, src:'manual', art:'stack', c:'#b9c6b0', bg:'#f3f5f1', cover:cFoto, sold:{ty:0, hb:0}, photos:cFoto ? 0 : 1, uploads:[], title:ad, barkod:'', desc:'Kâr hesabından kaydedildi. Açıklama ekle.', attrs:[], checks:[['warn','Açıklama ve özellikler eksik'],['warn','Barkod eksik'],['ok','Kâr hesabı kayıtlı']]});
      cFoto = null; show(); toast('Ürün kaydedildi: ' + ad + '. Satışlarını buradan ekleyebilirsin.');
    });
    $('c-foto').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; cFoto = URL.createObjectURL(f); $('c-prev').style.backgroundImage = `url('${cFoto}')`; });
    ids.forEach(id => $('c-' + id).addEventListener('input', run)); run();
  }

  // ---------- undo bar
  const undo = $('undo'); let utm;
  const showUndo = (text, back) => {
    clearInterval(utm); let left = 8;
    $('undo-t').textContent = text; $('undo-s').textContent = left;
    undo.hidden = false; undo.classList.remove('run'); void undo.offsetWidth; undo.classList.add('run');
    const close = () => { clearInterval(utm); undo.hidden = true; };
    utm = setInterval(() => { left--; $('undo-s').textContent = left; if (left <= 0) close(); }, 1000);
    $('undo-btn').onclick = () => { close(); back(); };
  };

  // ---------- drawer (questions)
  const drawer = $('drawer'), drb = $('dr-body');
  let lastFocus;
  const openQ = id => {
    const x = Q.find(q => q.id === id); if (!x) return;
    lastFocus = document.activeElement;
    drb.innerHTML = `<div class="box-h"><h2 id="dr-title">Müşteri sorusu</h2><button class="btn" data-close>Kapat</button></div>
      <div class="dr-q">${esc(x.q)}</div>
      <dl class="dr-meta"><dt>Pazaryeri</dt><dd>${mp(x.mp)}</dd><dt>Ürün</dt><dd>${esc(x.p)}</dd><dt>Kimlik</dt><dd class="mono">${esc(x.id)}</dd><dt>Durum</dt><dd>${bd(...ST[x.st])}</dd>${x.s ? `<dt>Kaynak</dt><dd>${esc(x.s)}</dd>` : ''}</dl>
      ${x.flag ? `<p class="flag">${esc(x.flag)}</p>` : ''}
      <label class="muted" for="dr-a">${x.flag ? 'Cevabın' : 'Calfa taslağı'}</label>
      <textarea id="dr-a" ${x.st==='ok'||x.st==='auto' ? 'readonly' : ''}>${esc(x.a)}</textarea>
      <p class="muted" id="dr-n" aria-live="polite" style="min-height:1lh;margin-top:6px"></p>
      <div class="dr-act">${x.st==='ok'||x.st==='auto' ? '' : `<button class="btn pri" data-send="${x.id}">Onayla ve gönder</button>`}</div>`;
    drawer.hidden = false; drb.querySelector('textarea').focus();
  };
  const closeD = () => { drawer.hidden = true; lastFocus && lastFocus.focus(); };

  // ---------- modals
  const modal = $('modal'), min = $('modal-in');
  let mFocus;
  const openM = (html, cls = '') => { if (modal.hidden) mFocus = document.activeElement; min.className = 'modal-in ' + cls; min.innerHTML = html; modal.hidden = false; const f = min.querySelector('input,select,textarea,[data-st][aria-current=true]'); f && f.focus(); };
  const closeM = () => { modal.hidden = true; min.innerHTML = ''; mFocus && mFocus.focus && mFocus.focus(); };
  const mHead = t => `<div class="m-head"><h2 id="m-title">${t}</h2><button class="btn icon" type="button" data-mclose aria-label="Kapat">✕</button></div>`;
  const field = (lbl, name, type = 'text', ph = '', req = true) => `<label>${lbl}<input name="${name}" type="${type}" placeholder="${esc(ph)}" ${req ? 'required' : ''} autocomplete="off"><span class="help"></span></label>`;
  const validM = f => { let ok = true; f.querySelectorAll('[required]').forEach(i => { const bad = !i.value.trim(); i.setAttribute('aria-invalid', bad); const h = i.parentElement.querySelector('.help'); if (h) h.textContent = bad ? 'Bu alanı doldur.' : ''; if (bad) ok = false; }); return ok; };

  const keyFields = m => m === 'Trendyol' ? field('Satıcı ID (cari ID)','sid','text','Örneğin: 847219') + '<div class="f2">' + field('API Key','key') + field('API Secret','sec','password') + '</div>' : field('Merchant ID','sid','text','Örneğin: a3f2…') + '<div class="f2">' + field('Kullanıcı adı','key') + field('Şifre / Secret','sec','password') + '</div>';
  Object.assign(M, {});
  M.addStore = () => {
    const lim = PLANS[A.plan], used = A.stores.length;
    if (used >= lim) return openM(`${mHead('Yeni mağaza')}<div class="m-body"><p class="flag">${A.plan} paketinde ${lim} mağaza ekleyebilirsin ve ${used} mağazan bağlı.</p><p>Daha fazla mağaza için paketini yükselt: İşletme paketi 5 mağazaya kadar izin verir.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="button" data-set="Faturalandırma">Paketi yükselt</button></div>`, 'sm');
    openM(`${mHead('Yeni mağaza')}<form id="m-store" novalidate><div class="m-body"><p class="muted">${A.plan} paketinde ${used} / ${lim} mağaza kullanılıyor.</p>
      <label>Pazaryeri<select name="mp" id="m-mp"><option>Trendyol</option><option>Hepsiburada</option></select></label>
      ${field('Mağaza adı','name','text','Örneğin: Ayşe Home')}
      <div id="m-keys">${keyFields('Trendyol')}</div>
      <p class="muted">API bilgilerini pazaryerinin satıcı panelindeki entegrasyon bilgileri sayfasından alırsın. Mağaza şifren istenmez.</p></div>
      <div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Mağazayı bağla</button></div></form>`);
  };
  M.swap = () => openM(`${mHead('Mağaza değiştir')}<div class="m-body"><ul class="stores">${A.stores.map(s => `<li><button type="button" class="st-row" data-store="${s.id}" aria-current="${s.id === A.cur}"><span class="av">${esc(ini(s.name))}</span><span class="st-n"><b>${esc(s.name)}</b><small>${s.mps.join(', ')}${s.fresh ? ', eşitleniyor' : ''}</small></span>${s.id === A.cur ? bd('ok','Aktif') : ''}</button></li>`).join('')}</ul></div><div class="m-foot"><span class="muted">${A.plan} paketi: ${A.stores.length} / ${PLANS[A.plan]} mağaza</span><button class="btn pri" type="button" data-m="addStore">Mağaza ekle</button></div>`, 'sm');
  M.addp = () => openM(`${mHead('Ürün ekle')}<form id="m-prod" novalidate><div class="m-body"><p class="muted">API ile gelmeyen bir ürünü elle ekle. Sonra pazaryerinde eşleşirse Calfa birleştirmeyi önerir.</p>
      ${field('Ürün adı','n','text','Örneğin: Keten yastık kılıfı, 2\'li')}
      <div class="f2">${field('Stok kodu','sku','text','Örneğin: AT-YST-2LI')}${field('Barkod','barkod','text','',false)}</div>
      <div class="f2"><label>Kategori<select name="cat"><option>Ev tekstili</option><option>Erkek giyim</option><option>Kadın giyim</option><option>Bebek</option><option>Mutfak</option></select></label>${field('Stok','stock','number','0')}</div>
      <div class="f2">${field('Trendyol fiyatı (TL)','ty','number','')}${field('Hepsiburada fiyatı (TL)','hb','number','',false)}</div>
      <div class="f2">${field('Maliyet (TL)','cost','number','')}${field('Kargo (TL)','kargo','number','45',false)}</div>
      <label>Açıklama<textarea name="desc" rows="3" placeholder="Kumaş, ölçü, bakım bilgisi"></textarea></label>
      <div class="ph-in"><span class="lbl">Fotoğraflar</span><span class="ph-pick"><span id="m-prev" class="cov sm"></span><label class="btn">Fotoğraf seç<input type="file" accept="image/*" multiple id="m-foto" class="skip"></label><span class="muted" id="m-fn">İlk fotoğraf kapak olur</span></span></div>
      </div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Ürünü ekle</button></div></form>`);
  M.sale = sku => openM(`${mHead('Satış ekle')}<form id="m-sale" novalidate><div class="m-body">
      <label>Ürün<select name="sku" id="ms-sku">${P.map(p => `<option value="${esc(p.sku)}"${p.sku === sku ? ' selected' : ''}>${esc(p.n)}</option>`).join('')}</select></label>
      <div class="f2"><label>Kanal<select name="ch" id="ms-ch"><option>Instagram</option><option>Elden satış</option><option>Kendi sitem</option><option>Trendyol</option><option>Hepsiburada</option></select></label>${field('Adet','q','number','1')}</div>
      <div class="f2">${field('Birim fiyat (TL)','price','number', String((findP(sku) || P[0]).ty))}<label>Tarih<input name="d" type="date" value="2026-12-10" required><span class="help"></span></label></div>
      <p class="muted" id="ms-note">API ile gelmeyen satışları buradan ekle. Elle eklenen satışlarda pazaryeri komisyonu düşülmez; maliyet, kargo ve KDV düşülür.</p>
      </div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Satışı ekle</button></div></form>`);
  M.api = key => openM(`${mHead(MPD[key].n + ' API bilgileri')}<form id="m-api" novalidate><div class="m-body">${keyFields(MPD[key].n)}<p class="muted">Yeni bilgiler kaydedilince eski anahtar silinir.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn pri" type="submit">Kaydet</button></div></form>`, 'sm');
  M.revoke = key => openM(`${mHead('Erişimi kaldır')}<div class="m-body"><p>${MPD[key].n} bağlantısı kaldırılırsa sorular, fiyat alarmları ve satışlar bu pazaryerinden gelmez. API bilgileri silinir.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Vazgeç</button><button class="btn danger" type="button" data-revoke-ok>Erişimi kaldır</button></div>`, 'sm');

  // settings
  let setTab = 'Tema';
  const theme = () => ['dark','system'].includes(store.get('calfa-theme')) ? store.get('calfa-theme') : 'light';
  const applyTheme = t => { const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.removeAttribute('data-ct'); if (dark) document.documentElement.setAttribute('data-ct', 'dark'); };
  const SET = {
    'Tema': () => `<h3>Tema</h3><p class="muted">Site ve panelin görünümü. Bu cihazda saklanır.</p><div class="themes" role="radiogroup" aria-label="Tema">${[['light','Açık'],['dark','Koyu'],['system','Sistem']].map(([k, n]) => `<button type="button" role="radio" aria-checked="${theme() === k}" data-theme-set="${k}"><span class="tprev ${k}"><i></i><i></i><i></i></span>${n}</button>`).join('')}</div>`,
    'Faturalandırma': () => `<h3>Faturalandırma</h3><div class="plan-now"><div><small>Mevcut paket</small><b>${A.plan}</b><span>${PRICE[A.plan]} TL / ay, KDV dahil</span></div><div><small>Sonraki ödeme</small><b>10 Ocak 2027</b><span>Kart, son dört hane 4821</span></div></div>
      <p class="lbl2">Paketi değiştir</p><div class="seg" role="group" aria-label="Paket">${Object.keys(PLANS).map(k => `<button type="button" aria-pressed="${k === A.plan}" data-plan="${k}">${k}, ${PLANS[k]} mağaza</button>`).join('')}</div>
      <p class="lbl2">Faturalar</p><div class="tbl-wrap"><table><tbody>${['10 Ara 2026','10 Kas 2026','10 Eki 2026'].map(d => `<tr><td>${d}</td><td>${A.plan} paketi</td><td class="r">${PRICE[A.plan]} TL</td><td>${bd('ok','Ödendi')}</td><td class="r"><button class="btn" type="button" data-inv>İndir</button></td></tr>`).join('')}</tbody></table></div>`,
    'Kullanım': () => { const u = [['Soru taslağı',642,{'Başlangıç':300,'Pro':1500,'İşletme':5000}[A.plan]],['Stüdyo görseli',38,{'Başlangıç':20,'Pro':100,'İşletme':400}[A.plan]],['Ürün araştırması',12,{'Başlangıç':5,'Pro':30,'İşletme':100}[A.plan]],['Mağaza',A.stores.length,PLANS[A.plan]]];
      return `<h3>Kullanım</h3><p class="muted">Dönem: 10 Aralık 2026 - 9 Ocak 2027</p><ul class="usage">${u.map(([n, a, b]) => `<li><div><span>${n}</span><b>${a.toLocaleString('tr-TR')} / ${b.toLocaleString('tr-TR')}</b></div><i class="${a / b >= 1 ? 'full' : a / b > .8 ? 'hi' : ''}" style="--w:${Math.min(100, a / b * 100)}%"></i></li>`).join('')}</ul><p class="muted">Sınır dolarsa ek kredi alabilir ya da paketini yükseltebilirsin.</p>`; },
    'Yardım': () => `<h3>Yardım ve kullanım kılavuzu</h3><div class="guide">${[
      ['Mağazamı nasıl bağlarım?','Sol üstte mağaza adının yanındaki artıya bas, pazaryerini seç ve satıcı panelindeki entegrasyon bilgilerini gir. Eşitleme birkaç dakika sürer.'],
      ['Soru taslakları nasıl çalışır?','Calfa her soruya ilanından ve mağaza bilgilerinden taslak yazar. Varsayılan modda sen onaylamadan hiçbir cevap gitmez. Bilgi çelişirse taslak yazmaz, sana bırakır.'],
      ['Stüdyo görselleri hangi boyutta?','Ana görsel beyaz fonla Trendyol\'un önerdiği 1200 x 1800 px boyutunda hazırlanır. Kampanya görselleri sadece galeri ve reklam içindir.'],
      ['Fiyat alarmında Uygula ne yapar?','Önerilen fiyatı pazaryerine gönderir. 8 saniye içinde Geri al dersen eski fiyat korunur. Alt sınırının altına hiçbir zaman öneri yapılmaz.'],
      ['Kâr hesabı nasıl hesaplar?','Satış fiyatından maliyet, komisyon ve kargo düşülür; kalan tutar üzerinden ödenecek KDV hesaplanır. Elle eklenen satışlarda komisyon düşülmez.']
    ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div><div class="acts" style="margin-top:14px"><button class="btn" type="button" data-help>WhatsApp destek</button><button class="btn" type="button" data-help>E-posta gönder</button></div>`,
    'Hesap': () => `<h3>Hesap</h3><dl class="kv2"><dt>Mağaza</dt><dd>${esc(curStore().name)}</dd><dt>Paket</dt><dd>${A.plan}</dd><dt>Hesap türü</dt><dd>${store.get('calfa-demo') ? 'Demo' : 'Üye'}</dd></dl>
      <div class="acts" style="margin-top:16px"><button class="btn" type="button" data-logout>Çıkış yap</button></div>
      <div class="danger-zone"><b>Hesabı sil</b><p class="muted">Bütün mağaza bağlantıların, API bilgilerin ve verilerin silinir. Bu işlem geri alınamaz.</p><label>Onaylamak için SİL yaz<input id="del-in" autocomplete="off"></label><button class="btn danger" type="button" id="del-btn" disabled>Hesabı kalıcı olarak sil</button></div>`
  };
  const SET_IC = {'Tema':'◐','Faturalandırma':'₺','Kullanım':'▤','Yardım':'?','Hesap':'◉'};
  M.settings = tab => { if (tab) setTab = tab; openM(`${mHead('Ayarlar')}<div class="set"><nav class="set-nav" aria-label="Ayarlar bölümleri">${Object.keys(SET).map(k => `<button type="button" data-st="${k}" aria-current="${k === setTab}"><span aria-hidden="true">${SET_IC[k]}</span>${k === 'Yardım' ? 'Yardım ve kılavuz' : k}</button>`).join('')}<button type="button" data-logout class="set-out"><span aria-hidden="true">↩</span>Çıkış yap</button></nav><div class="set-body" id="set-body">${SET[setTab]()}</div></div>`, 'lg'); };
  const reSet = () => { const b = $('set-body'); if (!b) return; b.innerHTML = SET[setTab](); min.querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-current', x.dataset.st === setTab)); };

  // ---------- events
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!modal.hidden) return closeM(); if (!drawer.hidden) return closeD(); }
    if (e.key === 'Enter' && e.target.dataset && e.target.tagName === 'TR') { if (e.target.dataset.q) openQ(e.target.dataset.q); else if (e.target.dataset.go) location.hash = e.target.dataset.go; }
  });
  document.addEventListener('click', e => {
    const t = e.target, c = s => t.closest(s);
    if (c('[data-close]')) return closeD();
    if (c('[data-mclose]')) return closeM();
    const send = c('[data-send]');
    if (send) {
      const x = Q.find(q => q.id === send.dataset.send), a = $('dr-a').value.trim();
      if (a.length < 10 || a.length > 2000) { $('dr-n').textContent = 'Pazaryerleri 10 ile 2.000 karakter arası cevap kabul ediyor.'; return; }
      x.a = a; x.st = 'ok'; x.t = 'şimdi'; x.flag = ''; closeD(); show(); toast('Cevap gönderildi'); return;
    }
    const qr = c('tr[data-q]'); if (qr) return openQ(qr.dataset.q);
    const qfb = c('[data-qf]'); if (qfb) { qf = qfb.dataset.qf; segPress(qfb); $('q-rows').innerHTML = qRows(); return; }
    const pfb = c('[data-pf]'); if (pfb) { pf = pfb.dataset.pf; segPress(pfb); $('p-rows').innerHTML = pRows(); return; }
    const tpb = c('[data-tp]'); if (tpb) { tpPct = +tpb.dataset.tp; segPress(tpb); $('tp-rows').innerHTML = tpRows(); $('tp-cnt').textContent = tpCount(); return; }
    const tst = c('[data-toast]'); if (tst) { toast(tst.dataset.toast); return; }
    const act = c('[data-act]'); if (act && ACT[act.dataset.act]) { ACT[act.dataset.act](act); return; }
    if (!c('.sw')) for (const k in SEL) { const sb = c('[data-' + k + ']'); if (sb) { SEL[k](sb.dataset[k]); return; } }
    const kms = c('[data-kms]'); if (kms) { kmSel = kms.dataset.kms; reV(); return; }
    const kmb = c('[data-km]'); if (kmb) { kMode = kmb.dataset.km; segPress(kmb); $('k-rows').innerHTML = kRows(); return; }
    const mt = c('[data-mt]'); if (mt) { mpTab = mt.dataset.mt; show(); return; }
    const go = c('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
    const rr = c('[data-r]'); if (rr) { const r = R.find(z => z.id === rr.dataset.r); if (r && r.st === 'ok') $('rs-detail').innerHTML = detailR(r); return; }
    const fb = c('[data-f]'); if (fb) { fb.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === fb)); sf = fb.dataset.f; $('gal').innerHTML = galHtml(); return; }
    const pb = c('[data-sp]'); if (pb) { pb.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === pb)); sp = pb.dataset.sp; $('gal').innerHTML = galHtml(); const gf = document.querySelector('#gen .acts .muted'); if (gf) gf.textContent = SD[sp].name + ' için üretilir'; genOut(); return; }
    const ap = c('[data-apply]');
    if (ap) {
      const f = F.find(x => x.id === ap.dataset.apply), p = findP(f.sku), k = f.mp === 'Trendyol' ? 'ty' : 'hb', old = p[k], oldBb = p.bb;
      p[k] = f.rec; p.bb = 'ok'; show();
      $('why').innerHTML = `<b>Calfa notu</b><br>Fiyat ${tl(f.rec)} oldu, buybox sende. Rakip yeniden düşerse haber veririm; ${tl(f.min)} altına inmem.`;
      showUndo(`${p.n}, ${f.mp}: fiyat ${tl(f.rec)} yapıldı.`, () => { p[k] = old; p.bb = oldBb; if (curV === 'fiyat') show(); toast('Fiyat ' + tl(old) + ' olarak geri alındı'); });
      return;
    }
    const wy = c('[data-why]'); if (wy) { const f = F.find(x => x.id === wy.dataset.why); $('why').innerHTML = `<b>Neden bekle?</b><br>${esc(f.why)}`; return; }
    if (c('[data-test]')) { toast('Bağlantı çalışıyor. Önizleme: gerçek istek gönderilmedi.'); return; }
    if (c('[data-revoke-ok]')) { closeM(); toast('Önizleme: erişim gerçekte kaldırılmadı'); return; }
    const ilb = c('[data-ilan]'); if (ilb) { ilMode = 'yeni'; location.hash = 'ilan/' + ilb.dataset.ilan; return; }
    const mb = c('[data-m]'); if (mb) { const k = mb.dataset.m; if (k === 'sale') M.sale(mb.dataset.sku); else if (k === 'api' || k === 'revoke') M[k](mb.dataset.mpk); else M[k](); return; }
    if (c('#ws-add')) return M.addStore();
    if (c('#ws-swap') || c('#ws')) return A.stores.length > 1 ? M.swap() : M.addStore();
    const sr = c('[data-store]'); if (sr) { A.cur = sr.dataset.store; paintStore(); closeM(); show(); toast(curStore().name + ' açıldı'); return; }
    if (c('#open-set')) { const ic = $('open-set').querySelector('.ni'); ic.classList.remove('play'); void ic.getBoundingClientRect(); ic.classList.add('play'); return M.settings(); }
    const stb = c('[data-st]'); if (stb) { setTab = stb.dataset.st; reSet(); return; }
    const ss = c('[data-set]'); if (ss) { M.settings(ss.dataset.set); return; }
    const th = c('[data-theme-set]'); if (th) { store.set('calfa-theme', th.dataset.themeSet); applyTheme(th.dataset.themeSet); reSet(); return; }
    const pl = c('[data-plan]'); if (pl) { A.plan = pl.dataset.plan; paintStore(); reSet(); toast('Önizleme: paket ' + A.plan + ' olarak gösteriliyor'); return; }
    if (c('[data-inv]')) { toast('Önizleme: fatura indirilmedi'); return; }
    if (c('[data-help]')) { toast('Önizleme: destek talebi gönderilmedi'); return; }
    if (c('[data-logout]')) { store.set('calfa-auth', null); store.set('calfa-demo', null); location.href = 'index.html'; return; }
    if (c('#del-btn')) { store.set('calfa-auth', null); store.set('calfa-demo', null); closeM(); toast('Önizleme: hesap silinmedi, sadece çıkış yapıldı'); setTimeout(() => location.href = 'index.html', 1400); return; }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'q-s') { qs = e.target.value; $('q-rows').innerHTML = qRows(); }
    if (e.target.id === 'del-in') $('del-btn').disabled = e.target.value.trim().toLocaleUpperCase('tr-TR') !== 'SİL';
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset && t.dataset.fx) { DS.fx[t.dataset.fx] = parseFloat(t.value) || DS.fx[t.dataset.fx]; dsave(); const r = $('ih-rows'); if (r) r.innerHTML = ihRows(); }
    if (t.id === 'ih-m') { DS.ihM = parseFloat(t.value) || 0; dsave(); const r = $('ih-rows'); if (r) r.innerHTML = ihRows(); }
    if (e.target.id === 'gen-p') genOut();
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'gen-m') { const o = loadP(); $('gen-p').value = o[e.target.value] || ''; genOut(); }
  });
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'gen') {
      e.preventDefault();
      const id = $('gen-m').value, m = PR.find(x => x.id === id), p = $('gen-p').value.trim();
      const o = loadP(); o[id] = p; saveP(o);
      queued.unshift({sp, name: m.name + (p ? ', özel' : ''), p}); $('gal').innerHTML = galHtml();
      toast(m.name + ' sıraya alındı. Prompt bu mod için kaydedildi.'); return;
    }
    if (f.id === 'rs-new') {
      e.preventDefault();
      const k = $('rs-in').value.trim(); if (!k) return;
      const r = {id:'rs_' + Math.random().toString(16).slice(2,5), k, src:5, price:'-', comp:'-', st:'wait', t:'Şimdi'};
      R.unshift(r); $('rs-rows').innerHTML = R.map(rowR).join('');
      setTimeout(() => { r.st = 'ok'; r.price = 'Örnek'; const rows = $('rs-rows'); if (rows) { rows.innerHTML = R.map(rowR).join(''); $('rs-detail').innerHTML = detailR(r); } toast('Araştırma tamamlandı'); }, 2200);
      return;
    }
    if (f.id === 'm-store') {
      e.preventDefault(); if (!validM(f)) return;
      const s = {id:'s' + (A.stores.length + 1), name:f.elements.name.value.trim(), mps:[f.elements.mp.value], fresh:true};
      A.stores.push(s); paintStore(); closeM(); toast(s.name + ' eklendi. Mağaza değiştir düğmesiyle geçebilirsin.'); return;
    }
    if (f.id === 'm-prod') {
      e.preventDefault(); if (!validM(f)) return;
      const el = f.elements, files = [...($('m-foto').files || [])].map(x => URL.createObjectURL(x));
      const num = n => parseFloat(el[n].value) || 0, desc = el.desc.value.trim(), bk = el.barkod.value.trim();
      P.push({sku:el.sku.value.trim(), n:el.n.value.trim(), cat:el.cat.value, ty:num('ty'), hb:el.hb.value ? num('hb') : null, stock:num('stock'), bb:'ok', cost:num('cost'), kargo:num('kargo') || 45, kom:21, src:'manual', art:'stack', c:'#b9c6b0', bg:'#f3f5f1', cover:files[0] || null, uploads:files.slice(1), sold:{ty:0, hb:0}, photos:files.length ? 0 : 1, title:el.n.value.trim(), barkod:bk, desc:desc || 'Açıklama eklenmedi.', attrs:[['Kategori', el.cat.value]],
        checks:[[bk ? 'ok' : 'bad', bk ? 'Barkod var' : 'Barkod eksik'],[files.length >= 4 ? 'ok' : 'warn', files.length + ' fotoğraf, en az 4 önerilir'],[desc.length > 60 ? 'ok' : 'warn', desc.length > 60 ? 'Açıklama yeterli' : 'Açıklama kısa; kumaş, ölçü ve bakım bilgisi ekle'],['warn','Elle eklendi, stok elle güncellenir']]});
      closeM(); pf = 'Tümü'; if (location.hash === '#urunler') show(); else location.hash = 'urunler'; toast('Ürün eklendi'); return;
    }
    if (f.id === 'm-sale') {
      e.preventDefault(); if (!validM(f)) return;
      const el = f.elements, d = new Date(el.d.value), ay = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
      S.unshift({d: isNaN(d) ? 'Bugün' : d.getDate() + ' ' + ay[d.getMonth()], sku:el.sku.value, ch:el.ch.value, q:Math.max(1, parseInt(el.q.value) || 1), price:parseFloat(el.price.value) || 0, src:'manual'});
      closeM(); show(); toast('Satış eklendi'); return;
    }
    if (f.id === 'ask-f') { e.preventDefault(); const i = $('ask-in'); askCalfa(i.value); i.value = ''; return; }
    if (f.id === 'm-ru') { e.preventDefault(); if (!validM(f)) return; const el = f.elements; DS.rules.unshift({ev:el.ev.value, v:parseFloat(el.v.value) || 0, ac:el.ac.value, on:1, n:0}); dsave(); closeM(); reV(); toast('Kural kaydedildi ve açıldı'); return; }
    if (f.id === 'm-acc') { e.preventDefault(); DS.acc = f.elements.m.value; dsave(); closeM(); reV(); toast('Önizleme: bağlantı kaydedildi, gerçek aktarım yapılmaz'); return; }
    if (f.id === 'm-tm') { e.preventDefault(); if (!validM(f)) return; const el = f.elements; if (!/^\S+@\S+\.\S+$/.test(el.e.value.trim())) { el.e.setAttribute('aria-invalid', 'true'); el.e.parentElement.querySelector('.help').textContent = 'Geçerli bir e-posta yaz.'; return; } DS.team.push({n:el.n.value.trim(), e:el.e.value.trim(), r:el.r.value, st:'Davet edildi'}); dsave(); closeM(); reV(); toast('Davet hazırlandı. Önizleme: e-posta gönderilmedi.'); return; }
    if (f.id === 'm-rk') { e.preventDefault(); if (!validM(f)) return; const n = f.elements.n.value.trim().replace(/^https?:\/\/\S+\/(magaza|store)\/?/i, '').replace(/[-_]/g, ' ').slice(0, 40) || 'Yeni rakip'; DS.rk.push({n, u:0, x:'İlk tarama sürüyor, ' + f.elements.mp.value}); dsave(); closeM(); reV(); toast(n + ' takibe alındı'); return; }
    if (f.id === 'm-kg') { e.preventDefault(); if (!validM(f)) return; const o = KG.find(x => x.id === f.dataset.id); o.msg = f.elements.t.value; o.st = 'sent'; closeM(); reV(); toast('Mesaj onaylandı. Önizleme: müşteriye gönderilmedi.'); return; }
    if (f.id === 'm-api') { e.preventDefault(); if (!validM(f)) return; closeM(); toast('Önizleme: API bilgileri kaydedilmedi'); return; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'file' && t.files[0]) { uploads.unshift(URL.createObjectURL(t.files[0])); $('gal').innerHTML = galHtml(); toast('Fotoğraf yüklendi, işleme sırasına alındı'); }
    if (t.dataset && t.dataset.pup && t.files[0]) { const p = findP(t.dataset.pup); (p.uploads = p.uploads || []).push(URL.createObjectURL(t.files[0])); show(); toast('Fotoğraf eklendi'); }
    if (t.id === 'm-foto' && t.files.length) { $('m-prev').style.backgroundImage = `url('${URL.createObjectURL(t.files[0])}')`; $('m-fn').textContent = t.files.length + ' fotoğraf seçildi, ilki kapak'; }
    if (t.id === 'm-mp') $('m-keys').innerHTML = keyFields(t.value);
    if (t.id === 'il-sku') { location.hash = 'ilan/' + t.value; }
    if (t.dataset && t.dataset.ru != null) { DS.rules[+t.dataset.ru].on = t.checked ? 1 : 0; dsave(); reV(); toast(t.checked ? 'Kural açıldı' : 'Kural kapatıldı'); }
    if (t.dataset && t.dataset.sz) { DS.sz[t.dataset.sz] = t.checked ? 1 : 0; dsave(); toast(t.checked ? 'Hatırlatma açıldı' : 'Hatırlatma kapatıldı'); }
    if (t.dataset && t.dataset.push) { DS.push[t.dataset.push] = t.checked ? 1 : 0; dsave(); }
    if (t.dataset && t.dataset.kch) { DS.kur.ch[t.dataset.kch] = t.checked; dsave(); }
    if (t.dataset && t.dataset.tmr) { DS.team[+t.dataset.tmr].r = t.value; dsave(); toast(DS.team[+t.dataset.tmr].n + ' artık ' + t.value); }
    if (t.id === 'ad-cap') { DS.adCap = Math.max(0, parseInt(t.value) || 0); dsave(); reV(); }
    if (t.id === 'v-sku') { vSku = t.value; reV(); }
    if (t.dataset && t.dataset.putodo) { DS.puTodo[t.dataset.putodo] = t.checked; dsave(); reV(); }
    if (t.dataset && t.dataset.rp) { DS.rp[t.dataset.rp] = t.checked ? 1 : 0; dsave(); toast(t.checked ? 'Rapor açıldı' : 'Rapor kapatıldı'); }
    if (t.dataset && t.dataset.bl) { DS.bl[t.dataset.bl][+t.dataset.i] = t.checked ? 1 : 0; dsave(); }
    if (t.id === 'q-from' || t.id === 'q-to') { DS.quiet = [$('q-from').value, $('q-to').value]; dsave(); toast('Sessiz saatler ' + DS.quiet.join(' - ') + ' olarak kaydedildi'); }
    if (t.dataset && t.dataset.tps) { t.checked ? tpSel.add(t.dataset.tps) : tpSel.delete(t.dataset.tps); $('tp-rows').innerHTML = tpRows(); $('tp-cnt').textContent = tpCount(); }
    if (t.dataset && t.dataset.lead) { const v = Math.min(90, Math.max(1, parseInt(t.value) || 1)); DS.lead[t.dataset.lead] = v; dsave(); $('st-rows').innerHTML = stRows(); }
    if (t.id === 'ms-sku' || t.id === 'ms-ch') {
      const p = findP($('ms-sku').value), ch = $('ms-ch').value, pr = min.querySelector('[name=price]');
      if (pr) pr.placeholder = String((ch === 'Hepsiburada' && p.hb) || p.ty);
      $('ms-note').textContent = ['Trendyol','Hepsiburada'].includes(ch) ? ch + ' API ile bağlı; satışlar otomatik gelir. Yine de elle eklersen "Elle" olarak işaretlenir ve komisyon düşülür.' : 'API ile gelmeyen satışları buradan ekle. Elle eklenen satışlarda pazaryeri komisyonu düşülmez; maliyet, kargo ve KDV düşülür.';
    }
  });
  document.querySelectorAll('.sb-nav a, .sb-foot a').forEach(a => a.addEventListener('click', () => {
    const ic = a.querySelector('.ni, .mk'); if (!ic) return;
    ic.classList.remove('play'); void ic.getBoundingClientRect(); ic.classList.add('play');
    ic.addEventListener('animationend', () => ic.classList.remove('play'), {once: true});
  }));
  const tg = $('sb-toggle');
  const sbShade = document.createElement('div'); sbShade.className = 'sb-shade'; document.body.appendChild(sbShade);
  const sbSet = o => { $('sb').classList.toggle('open', o); tg.setAttribute('aria-expanded', o); tg.classList.toggle('on', o); tg.setAttribute('aria-label', o ? 'Menüyü kapat' : 'Menüyü aç'); document.documentElement.classList.toggle('sb-lock', o); };
  tg.addEventListener('click', () => sbSet(!$('sb').classList.contains('open')));
  sbShade.addEventListener('click', () => sbSet(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('sb').classList.contains('open')) { sbSet(false); tg.focus(); } });
  new MutationObserver(() => { if (!$('sb').classList.contains('open') && tg.getAttribute('aria-expanded') === 'true') sbSet(false); }).observe($('sb'), {attributes: true, attributeFilter: ['class']});
  if (!store.get('calfa-demo') && store.get('calfa-auth')) $('demo-pill').textContent = 'Önizleme: hesabın açıldı, mağazan bağlanana kadar örnek veriler gösteriliyor.';
  window.CALFA_DASH = { V, ACT, DS, dsave, reV, show, esc, tl, tl0, cards, note, bd, tbl, toast, openM, closeM, mHead, showUndo, $, view };
  (window.CALFA_DASH_EXT || []).forEach((f) => f(window.CALFA_DASH));
  paintStore(); show();
}
