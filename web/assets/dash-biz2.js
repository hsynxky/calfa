// Demo dashboard: sipariş, sektör ve ekip araçlarının çalışan önizlemesi. Veriler örnektir, yalnızca bu tarayıcıda tutulur; hiçbir şey gönderilmez.
(window.CALFA_DASH_EXT = window.CALFA_DASH_EXT || []).push((D) => {
  const B = window.CALFA_BIZ2; if (!B) return;
  const { V, ACT, DS, dsave, reV, esc, cards, note, bd, tbl, toast, $ } = D;
  const tl = (n) => n == null || !isFinite(n) ? '-' : (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
  const today = new Date().toISOString().slice(0, 10);
  const addD = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const vh = (h, p) => `<div class="vh"><div><h1>${h}</h1><p>${p}</p></div><button class="btn sm" type="button" data-act="b2Reset">Örneği sıfırla</button></div>`;
  const demoNote = '<p class="muted" style="margin-top:12px">Önizleme: örnek işletme verisi. Panelde kendi verinle çalışır; kimseye bir şey gönderilmez.</p>';
  const ta = (k, rows = 5, ph = '') => `<textarea data-b2="${k}" rows="${rows}" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:10px" placeholder="${esc(ph)}">${esc(S[k] || '')}</textarea>`;
  const box = (h, body) => `<div class="box" style="margin:0"><div class="box-h"><h2>${h}</h2></div>${body}</div>`;
  const two = (a, b) => `<div class="two">${a}${b}</div>`;
  const run = (label = 'Kontrol et') => `<div class="acts" style="margin-top:10px"><button class="btn pri" type="button" data-act="b2Run">${label}</button></div>`;
  const rows = (s) => String(s || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[;\t]/).map((x) => x.trim()));

  const seed = () => ({
    ver: 1,
    cat: 'K-10;Koli bandı şeffaf;45;12;500\nS-20;Streç film;120;6;4\nMK-07B;Mukavva kutu beyaz küçük;8;1;\nMK-07L;Mukavva kutu beyaz büyük;11;1;',
    ord: 'K-10;Koli bandı;25;40\nS-20;Streç film;6;120\nMK-07 beyaz 10 adet',
    msg: 'Merhaba, salon için 3 metre tül perde fiyatı ne kadar? Cuma günü montaj olur mu? 0532 000 00 00',
    soz: `Cuma 14.00'te ekibi göndereceğiz|T-104|${addD(6)}|${addD(7)}\nPazartesi teslim ederiz|T-103|${addD(3)}|\nSalı montaj mümkün mü?|T-101||`,
    kq: 100, kof: 'A;95;1000;;;7;95;30\nB;99;0;dahil;;10;85;0\nC;3;0;;EUR;14;90;45',
    po: 'X-1;100;10\nX-2;20;55', rec: 'X-1;96\nX-2;20', inv: 'X-1;100;10\nX-2;20;58',
    c1: `G1;40x60;100;${addD(-12)}\nG3;50x70;150;`, c2: 'G1;45x60;100;\nG2;;5;\nG3;50x70;150;',
    rfp: 'Sayfa 1\nÜrünler sipariş tarihinden itibaren 30 gün içinde teslim edilmelidir. Firma tanıtımı ve referanslar ektedir.\nSayfa 3\nISO 9001 sertifikası zorunludur. Ürünler en az 2 yıl garantili olmalıdır.\nSayfa 4\nFiyatlar TL ve KDV hariç verilmelidir.',
    rec2: 'Krep;Un;200;g\nKrep;Yumurta;2;adet\nKrep;Süt;1;bardak\nOmlet;Yumurta;3;adet\nOmlet;Tereyağı;20;g',
    alis: 'Un;30;kg\nYumurta;5;adet\nSüt;40;lt\nTereyağı;400;kg',
    sat: 'Krep;160;420\nOmlet;140;180',
    gmsg: '03.00’te giriş mümkün mü, bebek yatağı hazır olur mu?',
    pol: 'Giriş saati;giriş check-in;Giriş 14.00, geç giriş için resepsiyon 24 saat açık.\nBebek yatağı;bebek yatağı beşik;Bebek yatağı ücretsiz, önceden talep edilir.',
    tk: [{ id: 'S-12', who: 'Örnek Ofis', t: 'Klima su damlatıyor', owner: 'Mert', due: addD(-1), st: 'acik', fix: '' }, { id: 'S-13', who: 'Örnek Ev', t: 'Kombi basınç düşüyor', owner: 'Ece', due: addD(2), st: 'acik', fix: '' }, { id: 'S-11', who: 'Örnek Kafe', t: 'Dondurucu ses yapıyor', owner: 'Mert', due: addD(-4), st: 'cozuldu', fix: 'Fan değişti' }],
    leads: 'K1;05320000001\nK1;05320000001\nK1;05320000002\nK2;05320000003', jobs: '05320000001;bitti;3000\n05320000003;iptal;0', spend: 'K1;1000\nK2;800',
    mem: `Örnek Üye A;${addD(8)};4;\nÖrnek Üye B;${addD(3)};0;\nÖrnek Üye C;${addD(12)};1;Duş suyu soğuk`,
    docs: 'İade kuralı|2|İade süresi: 14 gün\n\nKargo ücreti alıcıya aittir.\n---\nSSS|1|İade süresi: 30 gün\n\nMesai 09.00-18.00',
    gq: 'iade süresi kaç gün',
    sb: [{ t: 'Raf etiketi: Kahve 250 g', price: 50, sub: { photo: 'x', price: 55, at: today } }, { t: 'Açılış temizliği', max_age_days: 1, sub: { photo: 'x', at: addD(-3) } }, { t: 'Vitrin düzeni', sub: {} }, { t: 'Kasa önü kampanya afişi', sub: { photo: 'x', at: today, verified: true } }],
    lot: 'L-7', made: 'L-7;100\nL-8;50', ship: 'L-7;Örnek Market;60;2026-12-01\nL-7;Örnek Kafe;20;2026-12-02\nL-8;Örnek Otel;50;2026-12-03',
    rates: 'Otel A;otel;2027-06-01;2027-06-15;100;EUR;kisi;50;30\nOtel A;otel;2027-06-16;2027-09-30;120;EUR;kisi;50;30\nTransfer;transfer;2027-01-01;2027-12-31;60;EUR;arac;;',
    tp: { start: '2027-06-14', nights: 3, adults: 2, children: 1, eur: 40 },
  });
  const S = DS.bz2 = DS.bz2 && DS.bz2.ver === 1 ? DS.bz2 : seed();
  ACT.b2Reset = () => { DS.bz2 = seed(); dsave(); location.reload(); };
  ACT.b2Run = () => { dsave(); reV(); };
  document.addEventListener('input', (e) => { const t = e.target; const k = t.dataset && t.dataset.b2; if (!k) return; if (k.startsWith('tp.')) S.tp[k.slice(3)] = t.value; else S[k] = t.value; dsave(); });

  // 01 Sipariş Okuyucu
  const excel = window.CALFA_ORDER_EXCEL;
  if (excel) {
    const bindExcel = () => excel.bind(D.view, 'demo-order-excel', (text) => {
      S.ord = text;
      const area = D.view.querySelector('[data-b2="ord"]');
      if (area) area.value = text;
      dsave();
    }, toast);
    new MutationObserver(() => {
      const field = D.view.querySelector('#demo-order-excel');
      if (field && !field.dataset.boundExcel) { field.dataset.boundExcel = 'true'; bindExcel(); }
    }).observe(D.view, { childList: true });
    ACT.b2ExcelSample = () => excel.downloadSample().catch((error) => toast(error.message, true));
  }
  const ORD = { ok: ['ok', 'Hazır'], fiyat: ['bad', 'Fiyat farkı'], koli: ['wait', 'Koli katı'], stok: ['bad', 'Stok yetmez'], belirsiz: ['wait', 'Belirsiz'], yok: ['bad', 'Katalogda yok'], kontrol: ['info', 'Kontrol et'] };
  V.siparis = () => { const cat = rows(S.cat).map(([code, name, price, case_qty, stock]) => ({ code, name, price: B.num(price), case_qty: B.num(case_qty) || 1, stock: stock === '' || stock == null ? null : B.num(stock) }));
    const r = B.readOrder(B.parseOrderText(S.ord), cat);
    return vh('Sipariş Okuyucu', 'Excel dosyanı yükle veya sipariş metnini yapıştır. Satırları fiyat, koli katı ve stokla kontrol et.') +
    cards([['Satır', r.count, 'Belgeden okunan'], ['Hazır', r.ok, 'Sorunsuz'], ['Kontrol', r.check, 'Senin onayını bekler', r.check], ['Tutar', tl(r.total), 'Güncel fiyatla']]) +
    tbl(['Belgedeki satır', 'Eşleşen ürün', '>Adet', '>Tutar', 'Durum', 'Not'], r.lines.map((l) => `<tr><td>${esc(l.src)}</td><td>${l.item ? esc(l.item.code + ' ' + l.item.name) : l.cands ? l.cands.map((c) => esc(c.code)).join(' / ') : '-'}</td><td class="r">${l.qty || '-'}</td><td class="r">${l.total != null ? tl(l.total) : '-'}</td><td>${bd(...ORD[l.status])}</td><td>${esc((l.issues || []).join(' '))}</td></tr>`)) +
    two(box('Gelen sipariş metni', ta('ord', 5) + (excel ? '<div class="acts" style="flex-wrap:wrap">' + excel.fileControl('demo-order-excel') + '<button class="btn sm" type="button" data-act="b2ExcelSample">Örnek Excel indir</button></div>' : '') + run('Siparişi oku')), box('Katalog (kod;ad;fiyat;koli;stok)', ta('cat', 5))) +
    note('Kural', 'Belirsiz satır kendiliğinden eşleşmez; sen seçince Calfa o yazımı bayiye özel öğrenir. Aynı belge ikinci kez gelirse uyarır.') + demoNote; };

  // 02 Mesajdan İşe
  const INT = { teklif: 'Teklif', servis: 'Servis', randevu: 'Randevu', siparis: 'Sipariş', bilgi: 'Bilgi' };
  V.mesaj = () => { const m = B.extractMessage(S.msg || '', new Date());
    return vh('Mesajdan İşe', 'Müşteri mesajını yapıştır; Calfa ne istendiğini, tarihi ve eksik bilgiyi ayırır.') +
    two(box('Müşteri mesajı', ta('msg', 6) + run('Mesajı ayır')),
      box('Çıkan kayıt', `<dl class="kv2"><dt>Tür</dt><dd>${bd('info', INT[m.intent] || m.intent)}</dd><dt>Tarih</dt><dd>${m.date || '-'} ${m.time || ''}</dd><dt>Telefon</dt><dd>${m.phone || '-'}</dd><dt>Miktar</dt><dd>${m.qty ? m.qty + ' ' + (m.unit || '') : '-'}</dd></dl>` +
      (m.missing.length ? note('Sorulacak', m.missing.map(esc).join(', ')) : note('Tamam', 'Eksik bilgi yok.')) +
      `<div class="acts" style="margin-top:10px"><button class="btn pri" type="button" data-act="b2Msg">${esc(INT[m.intent] || 'İş')} kaydı aç</button></div>`)) + demoNote; };
  ACT.b2Msg = () => toast('Kayıt açıldı (önizleme). Panelde ilgili listeye düşer.');

  // 03 Söz Takibi
  const PST = { gecti: ['bad', 'Tarih geçti'], celiski: ['bad', 'Çelişki'], plansiz: ['wait', 'Plan yok'], tarihsiz: ['wait', 'Tarihsiz'], planli: ['ok', 'Planlı'], tamam: ['ok', 'Tutuldu'] };
  V.soz = () => { const list = String(S.soz || '').split('\n').filter(Boolean).map((l) => { const [t, ref, date, job] = l.split('|').map((x) => (x || '').trim()); const c = B.classifyPromise(t); return { t, ref, c, date: date || c.date, job }; });
    const res = list.map((p) => ({ ...p, r: p.c.kind === 'taahhut' ? B.promiseCheck({ date: p.date, ref: p.ref }, p.job ? [{ ref: p.ref, date: p.job }] : [], today) : null }));
    return vh('Söz Takibi', 'Müşteriye yazılan tarih sözlerini iş emri ve takvimle karşılaştırır. Soru olan cümle söz sayılmaz.') +
    cards([['Söz', res.filter((x) => x.r).length, 'Taahhüt olarak ayrılan'], ['Risk', res.filter((x) => x.r && ['gecti', 'celiski', 'plansiz'].includes(x.r.st)).length, 'Bugün bakılacak', 1]]) +
    tbl(['Cümle', 'İş', 'Tür', 'Söz tarihi', 'Durum', 'Not'], res.map((p) => `<tr><td>${esc(p.t)}</td><td class="mono">${esc(p.ref)}</td><td>${p.c.kind === 'taahhut' ? 'Taahhüt' : p.c.kind === 'istek' ? 'Müşteri isteği' : esc(p.c.kind)}</td><td>${p.date || '-'}</td><td>${p.r ? bd(...PST[p.r.st]) : '-'}</td><td>${p.r ? esc(p.r.t) : 'Söz değil, takip edilmez.'}</td></tr>`)) +
    box('Mesajlar (cümle|iş no|söz tarihi|iş emri tarihi)', ta('soz', 4) + run()) + demoNote; };

  // 04 Tedarikçi Kıyas
  V.kiyas = () => { const offers = rows(S.kof).map(([supplier, unit_price, shipping, inc, currency, lead_days, quality, term]) => ({ supplier, unit_price: B.num(unit_price), shipping: B.num(shipping), ship_included: inc === 'dahil', vat_included: false, currency: currency || 'TRY', lead_days, quality, term }));
    const r = B.landed(offers, B.num(S.kq));
    return vh('Tedarikçi Kıyas', 'Kapıya maliyet, teslim süresi, kalite ve ödeme vadesini karşılaştır. Kalite puanını sen verirsin. Peşin ödeme için 0 yaz.') +
    tbl(['Tedarikçi', '>Mal', '>Nakliye', '>Kapıya toplam', '>Birim', 'Teslim', 'Kalite', 'Vade', 'Not'], r.rows.map((o) => `<tr${r.best && o.supplier === r.best.supplier ? ' class="sel"' : ''}><td>${esc(o.supplier)}</td><td class="r">${tl(o.goods)}</td><td class="r">${tl(o.ship)}</td><td class="r"><b>${o.hold ? '-' : tl(o.total)}</b></td><td class="r">${o.hold ? '-' : tl(o.unit_landed)}</td><td>${o.days==null?'—':o.days+' gün'}</td><td>${o.qualityScore==null?'—':o.qualityScore+'/100'}</td><td>${o.termDays==null?'—':o.termDays===0?'Peşin':o.termDays+' gün'}</td><td>${o.hold ? bd('wait', 'Beklet') + ' ' : ''}${esc((o.why || []).join(' '))}</td></tr>`)) +
    (r.insights?.length ? note('Bilgisi tam olan teklifler · En düşük tutara göre fark', r.insights.map(esc).join('<br>')) : '') +
    two(box('Teklifler (tedarikçi;birim;nakliye;dahil?;döviz;teslim günü;kalite 0–100;vade günü)', ta('kof', 4) + run('Yeniden sırala')), box('Miktar', `<input data-b2="kq" value="${esc(S.kq)}" inputmode="decimal" style="width:120px"> adet<p class="muted" style="margin-top:8px">Döviz kuru ya da KDV bilgisi eksik teklif sıralamaya girmez, beklemeye alınır.</p>`)) + B.supplierCards([
      ...(DS.supply_order??[['Örnek Ambalaj',500,320,-2],['Örnek Tekstil',120,0,3],['Örnek Cam',60,60,-4]].map(([title,total,amount,due],id)=>({id,title,data:{total,due:addD(due),events:[{amount,day:addD(-5)}]}}))),
      ...[-45,-20].map((day,i)=>({id:'old'+i,title:'Örnek Ambalaj',data:{total:100,due:addD(day+6),ordered:addD(day),sku:'K-26',unitCents:i?8800:8000,events:[{amount:100,day:addD(day+5+i*3)}]}}))
    ],DS.warehouse?.qc??[{key:'s:0',qty:40,bad:2}],esc,true) + demoNote; };

  // 05 Üçlü Kontrol
  const TST = { ok: ['ok', 'Eşleşti'], acik: ['bad', 'Teslim eksik'], fazla: ['wait', 'Fazla teslim'], eksik_fatura: ['wait', 'Fatura yok'], fiyat: ['bad', 'Fiyat farkı'], siparissiz: ['bad', 'Siparişsiz'] };
  V.uclu = () => { const p = (s) => rows(s).map(([code, qty, price]) => ({ code, qty: B.num(qty), price: price != null && price !== '' ? B.num(price) : null }));
    const r = B.threeWay(p(S.po), p(S.rec), p(S.inv));
    return vh('Üçlü Kontrol', 'Sipariş, teslim ve faturayı satır satır eşleştirir; ödeme öncesi farkı gösterir.') +
    cards([['Açık satır', r.open, 'Ödemeden önce bak', r.open], ['Açık adet', r.open_units, 'Teslim alınmadan faturalanan'], ['Açık tutar', tl(r.open_amount), 'Tedarikçiye sorulacak']]) +
    tbl(['Kod', '>Sipariş', '>Teslim', '>Fatura', 'Durum', 'Not'], r.lines.map((l) => `<tr><td class="mono">${esc(l.code)}</td><td class="r">${l.po}</td><td class="r">${l.rec}</td><td class="r">${l.inv}</td><td>${bd(...TST[l.st])}</td><td>${esc(l.notes.join(' '))}</td></tr>`)) +
    `<div class="two" style="margin-top:14px">${box('Sipariş (kod;adet;fiyat)', ta('po', 3))}${box('Teslim (kod;adet)', ta('rec', 3))}</div>` + box('Fatura (kod;adet;fiyat)', ta('inv', 3) + run()) + demoNote; };

  // 06 Katalog Denetimi
  V.katalog = () => { const src = (name, s) => ({ name, rows: rows(s).map(([code, size, price, price_until]) => ({ code, size, price: price === '' ? null : B.num(price), price_until })) });
    const r = B.catalogDiff([src('Site', S.c1), src('Pazaryeri', S.c2)], today);
    const K = { celiski: ['bad', 'Çelişki'], tarih: ['wait', 'Süresi geçmiş'], bos: ['info', 'Boş alan'], eksik: ['wait', 'Eksik'] };
    return vh('Katalog Denetimi', 'Aynı ürünün kanallardaki bilgisini karşılaştırır: fiyat, ölçü, eksik ürün, geçerliliği bitmiş fiyat.') +
    cards([['Ürün', r.products, 'İki dosyada toplam'], ['Çelişki', r.byKind.celiski || 0, 'Müşteri iki farklı bilgi görür', r.byKind.celiski], ['Eksik', r.byKind.eksik || 0, 'Bir kanalda yok'], ['Süresi geçmiş', r.byKind.tarih || 0, 'Fiyat geçerliliği bitmiş']]) +
    tbl(['Kod', 'Tür', 'Bulgu'], r.issues.map((i) => `<tr><td class="mono">${esc(i.code)}</td><td>${bd(...(K[i.kind] || ['info', i.kind]))}</td><td>${esc(i.t)}</td></tr>`)) +
    two(box('Site (kod;ölçü;fiyat;geçerlilik)', ta('c1', 3)), box('Pazaryeri (kod;ölçü;fiyat;geçerlilik)', ta('c2', 3) + run('Karşılaştır'))) + demoNote; };

  // 07 Şartname Asistanı
  V.sartname = () => { const r = B.splitRfp(S.rfp || '');
    return vh('Şartname Asistanı', 'Kurumsal teklif talebini maddelere ayırır; her maddeye kanıt ve sorumlu yazılır.') +
    cards([['Madde', r.length, 'Ayrılan'], ['Zorunlu', r.filter((x) => x.must).length, 'Kanıt ister']]) +
    tbl(['Sayfa', 'Konu', 'Madde', 'Zorunlu'], r.map((x) => `<tr><td>${x.page || '-'}</td><td>${esc(x.cat)}</td><td>${esc(x.text)}</td><td>${x.must ? bd('bad', 'Zorunlu') : bd('info', 'Bilgi')}</td></tr>`)) +
    box('Şartname metni (PDF\'ten kopyala yapıştır)', ta('rfp', 7) + run('Maddelere ayır')) + note('Sınır', 'Calfa uygunluk kararı vermez; hangi maddenin karşılanmadığını sen işaretlersin.') + demoNote; };

  // 08 Menü Kârı
  const MG = { yildiz: ['ok', 'Yıldız'], is_ati: ['info', 'İş atı'], bilmece: ['wait', 'Bilmece'], zayif: ['bad', 'Zayıf'] };
  V.menu = () => { const prices = {}; rows(S.alis).forEach(([n, p, u]) => prices[B.norm(n)] = { price: B.num(p), unit: u });
    const rec = {}; rows(S.rec2).forEach(([dish, item, qty, unit]) => (rec[dish] = rec[dish] || []).push({ item, qty: B.num(qty), unit }));
    const items = rows(S.sat).map(([name, price, sold]) => B.menuItem({ name, price: B.num(price), sold: B.num(sold), vat: 10 }, rec[name] || [], prices));
    const m = B.menuMatrix(items);
    return vh('Menü Kârı', 'Reçete ve alış fiyatından porsiyon maliyetini, katkıyı ve menüdeki yerini hesaplar.') +
    tbl(['Ürün', '>Maliyet', '>Katkı', 'Maliyet %', '>Aylık katkı', 'Grup', 'Eksik'], m.map((i) => `<tr><td>${esc(i.name)}</td><td class="r">${tl(i.cost)}</td><td class="r">${tl(i.contrib)}</td><td>%${i.food_pct != null ? i.food_pct.toLocaleString('tr-TR') : '-'}</td><td class="r">${tl(i.monthly)}</td><td>${bd(...MG[i.grp])}</td><td>${esc((i.miss || []).join(', ') || '-')}</td></tr>`)) +
    `<div class="two" style="margin-top:14px">${box('Reçete (ürün;malzeme;miktar;birim)', ta('rec2', 5))}${box('Alış fiyatı (malzeme;fiyat;birim)', ta('alis', 5))}</div>` + box('Satış (ürün;fiyat;aylık adet)', ta('sat', 2) + run('Hesapla')) + demoNote; };

  // 09 Misafir Masası
  V.misafir = () => { const pol = rows(S.pol).map(([topic, keys, text]) => ({ topic, keys, text })); const r = B.guestSplit(S.gmsg || '', pol);
    return vh('Misafir Masası', 'Misafir mesajına otel kurallarından cevap taslağı ve departman görevi hazırlar.') +
    two(box('Misafir mesajı', ta('gmsg', 3) + run('Ayır')), box('Çıkan', `<p>Dil: <b>${r.lang === 'en' ? 'İngilizce' : 'Türkçe'}</b></p><p style="margin-top:6px">Görevler: ${r.tasks.map((t) => bd('info', t.deptName || t.dept)).join(' ')}</p>` + (r.policies.length ? `<ul class="kv-list" style="margin-top:8px">${r.policies.map((p) => `<li><b>${esc(p.topic)}:</b> ${esc(p.text)}</li>`).join('')}</ul>` : '<p class="muted">Kural bulunamadı, resepsiyon cevaplar.</p>') + (r.needsConfirm ? note('Onay', 'Kat ya da transfer görevi var; cevap ekip onayından sonra gider.') : ''))) +
    box('Otel kuralları (konu;anahtar kelimeler;metin)', ta('pol', 3)) + demoNote; };

  // 10 Servis Masası
  V.servis = () => { const late = S.tk.filter((t) => t.st !== 'cozuldu' && t.due < today);
    return vh('Servis Masası', 'Her servis talebinin bir sorumlusu ve tarihi olur; çözüm notu yazılmadan kapanmaz.') +
    cards([['Açık', S.tk.filter((t) => t.st !== 'cozuldu').length, 'Talep'], ['Geciken', late.length, 'Tarihi geçti', late.length], ['Çözülen', S.tk.filter((t) => t.st === 'cozuldu').length, 'Bu ay']]) +
    tbl(['No', 'Müşteri', 'Sorun', 'Sorumlu', 'Tarih', 'Durum', ''], S.tk.map((t, i) => `<tr><td class="mono">${t.id}</td><td>${esc(t.who)}</td><td>${esc(t.t)}</td><td>${esc(t.owner)}</td><td>${t.due}</td><td>${t.st === 'cozuldu' ? bd('ok', 'Çözüldü') : t.due < today ? bd('bad', 'Gecikti') : bd('wait', 'Açık')}</td><td>${t.st === 'cozuldu' ? esc(t.fix) : `<input id="fx-${i}" placeholder="Çözüm notu" style="width:140px"> <button class="btn sm" type="button" data-act="b2Fix" data-i="${i}">Kapat</button>`}</td></tr>`)) + demoNote; };
  ACT.b2Fix = (b) => { const i = +b.dataset.i, v = ($('fx-' + i).value || '').trim(); if (!v) return toast('Önce çözüm notunu yaz'); Object.assign(S.tk[i], { st: 'cozuldu', fix: v }); dsave(); reV(); };

  // 11 Reklamdan Kâra
  V.reklamkar = () => { const leads = rows(S.leads).map(([campaign, phone]) => ({ campaign, phone })); const jobs = rows(S.jobs).map(([phone, status, contrib], i) => ({ id: i + 1, phone, status, contrib: B.num(contrib) }));
    const spends = {}; rows(S.spend).forEach(([c, s]) => spends[c] = B.num(s)); const r = B.adProfit(leads, jobs, spends);
    return vh('Reklamdan Kâra', 'Kampanya formlarını kazanılan işin katkısına bağlar; tıklama değil kâr görünür.') +
    cards([['Başvuru', r.total, 'Tekrar edenler hariç'], ['Tekrar', r.dup, 'Aynı kişi ikinci kez']]) +
    tbl(['Kampanya', '>Başvuru', '>Eşleşen iş', '>Kazanılan', '>Katkı', '>Harcama', '>Net'], r.rows.map((c) => `<tr><td>${esc(c.campaign)}</td><td class="r">${c.leads}</td><td class="r">${c.quotes} (%${c.match})</td><td class="r">${c.won}</td><td class="r">${tl(c.contrib)}</td><td class="r">${tl(c.spend)}</td><td class="r"><b>${tl(c.net)}</b></td></tr>`)) +
    `<div class="two" style="margin-top:14px">${box('Form başvuruları (kampanya;telefon)', ta('leads', 4))}${box('İşler (telefon;durum;katkı)', ta('jobs', 4))}</div>` + box('Harcama (kampanya;TL)', ta('spend', 2) + run('Hesapla')) + demoNote; };

  // 12 Yenileme Takibi
  V.yenileme = () => { const r = B.renewals(rows(S.mem).map(([name, end, left_sessions, complaint]) => ({ name, end, left_sessions: B.num(left_sessions), complaint })), today);
    return vh('Yenileme Takibi', 'Üyelik bitişini kullanılmamış hak ve açık şikâyetle birlikte sıralar; önce sorunu çöz, sonra yenilemeyi konuş.') +
    tbl(['Üye', 'Bitiş', 'Kalan gün', 'Yapılacak'], r.map((m) => `<tr><td>${esc(m.name)}</td><td>${m.end}</td><td>${m.days_left ?? '-'}</td><td>${m.tasks.map((t) => esc(t.t)).join('<br>') || '-'}</td></tr>`)) +
    box('Üyeler (ad;bitiş;kalan hak;şikâyet)', ta('mem', 3) + run('Sırala')) + demoNote; };

  // 13 Ekip Rehberi
  V.rehber = () => { const docs = String(S.docs || '').split(/\n---\n/).map((b) => { const [head, ...rest] = b.split('\n'); const [title, version] = head.split('|'); return { title, version: B.num(version) || 1, body: [head.split('|')[2] || '', ...rest].join('\n').trim() }; });
    const hits = B.guideSearch(S.gq || '', docs); const conf = B.guideConflicts(docs);
    return vh('Ekip Rehberi', 'Çalışanın sorusuna onaylı belgeden, belge adı ve sürümüyle cevap verir; çelişen kuralları gösterir.') +
    two(box('Soru', `<input data-b2="gq" value="${esc(S.gq)}" style="width:100%">` + run('Sor') + (hits.length ? hits.map((h) => `<p style="margin-top:10px"><b>${esc(h.doc)} v${h.version}</b><br>${esc(h.para)}</p>`).join('') : '<p class="muted" style="margin-top:10px">Belgede cevap yok. Calfa tahmin etmez; yöneticiye sorulur.</p>')),
      box('Çelişkiler', conf.length ? conf.map((c) => `<p>${bd(c.k === 'celiski' ? 'bad' : 'wait', c.k === 'celiski' ? 'Çelişki' : 'Süre')} ${esc(c.t)}</p>`).join('') : '<p class="muted">Çelişki yok.</p>')) +
    box('Belgeler (başlık|sürüm|ilk satır, belgeler arasında ---)', ta('docs', 7)) + demoNote; };

  // 14 Şube Kontrolü
  const BST = { tamam: ['ok', 'Doğrulandı'], bekliyor: ['info', 'Bakılacak'], duzelt: ['bad', 'Düzelt'], eski: ['wait', 'Eski kanıt'], eksik: ['bad', 'Kanıt yok'] };
  V.sube = () => { const subs = {}; S.sb.forEach((it, i) => subs[i] = it.sub); const r = B.branchStatus({ items: S.sb }, subs, today);
    return vh('Şube Kontrolü', 'Şubeye bağlantı gider; çalışan fotoğraf ve raf fiyatı ekler, merkez eksik ve farkı görür.') +
    cards([['Madde', r.length, 'Örnek Şube Kadıköy'], ['Sorunlu', r.filter((x) => ['duzelt', 'eski', 'eksik'].includes(x.st)).length, 'Bugün', 1]]) +
    tbl(['Madde', 'Durum', 'Neden', ''], r.map((x) => `<tr><td>${esc(x.t)}</td><td>${bd(...BST[x.st])}</td><td>${esc(x.why)}</td><td>${x.st === 'bekliyor' ? `<button class="btn sm" type="button" data-act="b2Ver" data-i="${x.idx}">Doğrula</button>` : x.st === 'eksik' ? `<button class="btn sm" type="button" data-act="b2Sub" data-i="${x.idx}">Şube gönderdi (örnek)</button>` : ''}</td></tr>`)) + demoNote; };
  ACT.b2Ver = (b) => { S.sb[+b.dataset.i].sub.verified = true; dsave(); reV(); };
  ACT.b2Sub = (b) => { S.sb[+b.dataset.i].sub = { photo: 'x', at: today }; dsave(); reV(); toast('Fotoğraf geldi (önizleme)'); };

  // 15 Parti Takibi
  V.parti = () => { const lots = rows(S.made).map(([lot, qty]) => ({ lot, qty: B.num(qty) })); const sh = rows(S.ship).map(([lot, buyer, qty, date]) => ({ lot, buyer, qty: B.num(qty), date }));
    const r = B.lotTrace(S.lot, lots, sh);
    return vh('Parti Takibi', 'Bir lot numarasını yaz; hangi alıcıya ne kadar gittiğini ve kayıp kalan miktarı gösterir.') +
    cards([['Üretilen', r.made ?? '-', 'Lot ' + esc(S.lot)], ['Sevk edilen', r.shipped, 'Kayıtlı'], ['Kapsama', r.coverage != null ? '%' + r.coverage : '-', r.gap ? r.gap + ' birim kayıtsız' : 'Tamamı izlenebilir', r.gap > 0]]) +
    tbl(['Alıcı', '>Adet', 'Tarih'], r.buyers.map((b) => `<tr><td>${esc(b.buyer)}</td><td class="r">${b.qty}</td><td>${esc((b.dates || []).join(', ') || b.date || '-')}</td></tr>`)) +
    two(box('Lot', `<input data-b2="lot" value="${esc(S.lot)}" style="width:120px">` + run('Bul')), box('Sevkiyat (lot;alıcı;adet;tarih)', ta('ship', 4))) + demoNote; };

  // 16 Tur Paketleyici
  V.tur = () => { const rates = rows(S.rates).map(([service, type, from, to, price, currency, per, child_pct, single_supp]) => ({ service, type, from, to, price: B.num(price), currency, per, child_pct: B.num(child_pct), single_supp: B.num(single_supp) }));
    const t = S.tp, plan = (items) => ({ start: t.start, nights: B.num(t.nights), adults: B.num(t.adults), children: B.num(t.children), singles: 0, items, fx_date: today });
    const a = B.tourQuote(rates, plan([{ service: 'Otel A' }]), { EUR: B.num(t.eur) }), b = B.tourQuote(rates, plan([{ service: 'Otel A' }, { service: 'Transfer' }]), { EUR: B.num(t.eur) });
    const q = (n, r) => box(n, tbl(['Hizmet', '>Döviz', '>TL'], r.lines.map((l) => `<tr><td>${esc(l.service)}</td><td class="r">${l.total_cur} ${esc(l.cur)}</td><td class="r">${tl(l.total)}</td></tr>`)) + `<p style="margin-top:8px">Toplam <b>${tl(r.total)}</b> · kişi başı ${tl(r.per_person)}</p>` + (r.warn.length ? note('Uyarı', r.warn.map(esc).join(' ')) : ''));
    return vh('Tur Paketleyici', 'Sezon fiyatlarından gün gün hesaplar; sezon değişen gecede iki fiyatı ayrı yazar.') +
    `<div class="f2" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">${[['start', 'Başlangıç'], ['nights', 'Gece'], ['adults', 'Yetişkin'], ['children', 'Çocuk'], ['eur', 'EUR kuru']].map(([k, l]) => `<label style="display:grid;gap:4px;font-size:13px;color:var(--muted)">${l}<input data-b2="tp.${k}" value="${esc(t[k])}" style="width:120px"></label>`).join('')}</div>` + run('Hesapla') +
    `<div class="two" style="margin-top:12px">${q('Seçenek A: sadece otel', a)}${q('Seçenek B: otel + transfer', b)}</div>` +
    box('Fiyat listesi (hizmet;tür;başlangıç;bitiş;fiyat;döviz;birim;çocuk %;tek kişi farkı %)', ta('rates', 4)) + note('Sınır', 'Kapasite ve fiyat tedarikçi teyidiyle kesinleşir; Calfa rezervasyon yapmaz.') + demoNote; };
});
