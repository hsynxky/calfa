// Calfa işletme araçları, ikinci grup (küresel araştırma PDF'i): yan etkisiz hesaplar.
// Panel, demo ve testler aynı kodu kullanır. Model metni yorumlar; tutar, adet, tarih ve eşleşme burada kuralla sınanır.
(function (g) {
  const num = (v) => { if (typeof v === 'number') return isFinite(v) ? v : 0; let s = String(v ?? '').trim().replace(/\s|TL|₺|€|\$/gi, ''); if (!s) return 0;
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); else s = s.replace(/,/g, '');
    const n = parseFloat(s); return isFinite(n) ? n : 0; };
  const r2 = (n) => Math.round(n * 100) / 100;
  const tr = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
  const norm = (s) => tr(s).replace(/[\s\-_.\/]/g, '');
  const words = (s) => tr(s).replace(/[^a-z0-9çğıöşü]+/g, ' ').split(' ').filter((w) => w.length > 1);
  const tl = (x) => Math.round(x).toLocaleString('tr-TR') + ' TL';
  const DAY = 864e5;
  const iso = (d) => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

  // Aynı belge ikinci kez gelirse ikinci sipariş açılmasın: boşluk ve büyük/küçük harften bağımsız özet.
  function docHash(text) { const s = tr(text).replace(/\s+/g, ' ').trim(); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + '-' + s.length; }

  // ---------- 01 Sipariş Okuyucu ----------
  // Yapıştırılan tablo ya da serbest satır: "kod; ad; adet; fiyat" ya da "MK-07 beyaz 10 adet 45,00 TL".
  function parseOrderText(text) {
    const rawText = String(text || '');
    const header = 'Ürün Kodu\tÜrün Adı\tAdet\tBirim Fiyat\tBirim';
    if (rawText.startsWith(header + '\n') || rawText.startsWith(header + '\r\n')) {
      const out = [];
      for (const src of rawText.split(/\r?\n/).slice(1)) {
        const [code, name, amount, cost, unit] = src.split('\t').map((cell) => cell.trim());
        if (!code && !name) continue;
        const qty = /^(?:\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,]\d{1,2})?$/.test(amount || '') ? num(amount) : 0;
        const price = /^(?:\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,]\d{1,2})?\s*(?:TL|₺)?$/i.test(cost || '') ? num(cost) : null;
        out.push({ code, name, qty: Number.isSafeInteger(qty) && qty > 0 ? qty : 0,
          price, unit_case: /koli|kutu/i.test(unit || ''), src });
      }
      return out;
    }
    const out = [];
    for (let raw of String(text || '').split(/\r?\n/)) {
      raw = raw.trim(); if (!raw || /^(kod|code|ürün|stok kodu)\b/i.test(raw)) continue;
      const cells = raw.includes('\t') ? raw.split('\t') : raw.includes(';') ? raw.split(';') : null;
      if (cells && cells.length >= 2) {
        const c = cells.map((x) => x.trim());
        const nums = c.map((x, i) => [i, /^[\d.,]+\s*(tl|₺|adet|ad|pk|koli)?$/i.test(x) ? num(x) : null]).filter((x) => x[1] != null);
        const code = c.find((x) => /^[A-Za-zÇĞİÖŞÜçğıöşü]{0,5}[-_ ]?\d[\w-]*$/.test(x) && !/^[\d.,]+$/.test(x)) || '';
        const name = c.filter((x) => x !== code && !/^[\d.,]+\s*(tl|₺|adet|ad|pk|koli)?$/i.test(x)).join(' ');
        const qty = nums.length ? nums[0][1] : 0, price = nums.length > 1 ? nums[1][1] : null;
        if (code || name) out.push({ code, name, qty, price, src: raw });
        continue;
      }
      const codeM = raw.match(/\b([A-Za-zÇĞİÖŞÜ]{1,5}[-_]?\d{1,6}[A-Za-z]?)\b/);
      const qtyM = raw.match(/(\d+(?:[.,]\d+)?)\s*(adet|ad\.?|pk|paket|koli|kutu|rulo|tane)\b/i) || raw.match(/[x×]\s*(\d+)\b/i);
      const priceM = raw.match(/(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(tl|₺)/i);
      let qty = qtyM ? num(qtyM[1]) : 0;
      if (!qtyM) { const ns = raw.replace(codeM ? codeM[0] : '', ' ').replace(priceM ? priceM[0] : '', ' ').match(/\b\d+\b/g); if (ns) qty = num(ns[0]); }
      const unitCase = qtyM && /koli|kutu/i.test(qtyM[2] || '');
      let name = raw; for (const m of [codeM, qtyM, priceM]) if (m) name = name.replace(m[0], ' ');
      name = name.replace(/[,;:|]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (codeM || name) out.push({ code: codeM ? codeM[1] : '', name, qty, price: priceM ? num(priceM[1]) : null, unit_case: !!unitCase, src: raw });
    }
    return out;
  }

  // Katalog satırını bul: önce kod, sonra müşteriye özel kod eşlemesi, sonra ad benzerliği (aday listesi, kendiliğinden seçmez).
  function findItem(line, catalog, aliases) {
    const nc = norm(line.code);
    if (nc) {
      const ex = catalog.filter((p) => norm(p.code) === nc); if (ex.length === 1) return { item: ex[0], how: 'kod' };
      const al = aliases && aliases[nc]; if (al) { const it = catalog.find((p) => norm(p.code) === norm(al)); if (it) return { item: it, how: 'eşleme' }; }
      const pre = catalog.filter((p) => norm(p.code).startsWith(nc) || nc.startsWith(norm(p.code))); if (pre.length === 1) return { item: pre[0], how: 'kod benzer', unsure: true }; if (pre.length > 1) return { cands: pre.slice(0, 4) };
    }
    const lw = words(line.name); if (!lw.length) return {};
    const sc = catalog.map((p) => { const pw = words(p.name + ' ' + (p.code || '')); const hit = lw.filter((w) => pw.some((x) => x === w || (w.length > 3 && x.startsWith(w)))).length; return { p, s: hit / Math.max(lw.length, 1) }; }).filter((x) => x.s >= 0.5).sort((a, b) => b.s - a.s);
    if (!sc.length) return {};
    if (sc.length === 1 || sc[0].s - sc[1].s >= 0.34) return { item: sc[0].p, how: 'ad', unsure: true };
    return { cands: sc.slice(0, 4).map((x) => x.p) };
  }

  // Her satır için sorun listesi. Kendiliğinden yuvarlamaz, kısmi sevk açmaz: alıcı teyidi ister.
  function readOrder(lines, catalog, opt = {}) {
    const res = lines.map((l) => {
      const f = findItem(l, catalog || [], opt.aliases || {}); const issues = []; let st = 'ok';
      if (f.cands) return { ...l, status: 'belirsiz', cands: f.cands, issues: [`${f.cands.length} olası ürün var. Kod ya da görselle seçim iste; yanlış eşleşme kendiliğinden öğrenilmez.`] };
      if (!f.item) return { ...l, status: 'yok', issues: ['Katalogda bulunamadı. Ürün kodunu alıcıdan iste.'] };
      const it = f.item; const cq = Math.max(1, num(it.case_qty) || 1); let qty = num(l.qty); if (l.unit_case && cq > 1) qty = qty * cq;
      const price = num(it.price); const out = { ...l, qty, item: it, how: f.how, unit_price: price, total: r2(qty * price) };
      if (f.unsure) { st = 'kontrol'; issues.push(`Eşleşme ${f.how} üzerinden tahmin edildi; satırı onayla.`); }
      if (!qty) { st = 'kontrol'; issues.push('Adet okunamadı.'); }
      if (l.price != null && l.price !== '' && Math.abs(num(l.price) - price) >= 0.01) { st = 'fiyat'; issues.push(`Belgedeki fiyat ${r2(num(l.price))} TL, güncel fiyat ${r2(price)} TL${it.prices_updated_at ? ` (${new Date(it.prices_updated_at).toLocaleDateString('tr-TR')} güncellemesi)` : ''}. Eski fiyatla gelmiş olabilir.`); out.doc_price = num(l.price); }
      if (qty && cq > 1 && qty % cq) { st = 'koli'; const lo = Math.floor(qty / cq) * cq, hi = lo + cq; out.options = [lo, hi].filter((x) => x > 0).map((q) => ({ qty: q, total: r2(q * price) })); issues.push(`${cq}'li koli. ${out.options.map((o) => `${o.qty} adet ${tl(o.total)}`).join(' ya da ')}. Alıcı teyidini bekle.`); }
      if (it.stock != null && it.stock !== '' && qty > num(it.stock)) { st = 'stok'; issues.push(`Stok ${num(it.stock)}, istenen ${qty}. Yeni sevk tarihi ya da farklı ürün sor; kısmi sevk kendiliğinden açılmaz.`); }
      return { ...out, status: st, issues };
    });
    const sum = (k) => res.filter((x) => x.status === k).length;
    return { lines: res, count: res.length, ok: sum('ok'), check: res.length - sum('ok'), byStatus: { fiyat: sum('fiyat'), koli: sum('koli'), stok: sum('stok'), belirsiz: sum('belirsiz'), yok: sum('yok'), kontrol: sum('kontrol') }, total: r2(res.reduce((a, x) => a + (x.total || 0), 0)) };
  }

  // ---------- 02 Mesajdan İşe ----------
  const WD = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
  function parseWhen(text, now = new Date()) {
    const t = tr(text); let d = null, time = null;
    const tm = t.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b(?![.,]\d)/); if (tm) time = tm[1].padStart(2, '0') + ':' + tm[2];
    const dm = t.match(/\b(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\b/);
    if (dm && !(tm && dm[0].replace('/', '.') === tm[0])) { const y = dm[3] ? (dm[3].length === 2 ? 2000 + +dm[3] : +dm[3]) : now.getFullYear(); const x = new Date(y, +dm[2] - 1, +dm[1]); if (!isNaN(x) && +dm[2] <= 12) d = x; }
    if (!d) { if (/\bbugün\b/.test(t)) d = new Date(now); else if (/\byarın\b/.test(t)) d = new Date(+now + DAY); else if (/\böbür gün\b/.test(t)) d = new Date(+now + 2 * DAY);
      else { const i = WD.findIndex((w) => new RegExp('\\b' + w + '(?:\\b|[\'’]?(?:y[ae]|d[ae]|t[ae]|ya|ye|günü))').test(t) && !(w === 'pazar' && /pazartesi/.test(t) && !/\bpazar\b/.test(t))); if (i >= 0) { const x = new Date(now); let k = (i - x.getDay() + 7) % 7; if (k === 0 && !/bugün/.test(t)) k = 7; if (/haftaya|gelecek hafta/.test(t)) k += 7; d = new Date(+x + k * DAY); } } }
    return { date: d ? iso(d) : null, time };
  }
  const INTENTS = [['servis', /arıza|bozul|çalışmıyor|servis|tamir|garanti|bakım|parça|su akıt|ses yap/], ['randevu', /randevu|müsait|uygun saat|rezervasyon|yer ayır|saat kaçta|gelebilir miyim/], ['siparis', /sipariş|gönderin|yollayın|alacağım|\d+\s*(adet|koli|paket)/], ['teklif', /fiyat|teklif|ne kadar|kaç para|ücret|maliyet|kaç tl/], ['soru', /\?/]];
  const NEED = { teklif: [['urun', 'Ürün ya da hizmet'], ['olcu', 'Ölçü ya da miktar'], ['tarih', 'İstenen tarih'], ['yer', 'Adres ya da ilçe']], servis: [['urun', 'Cihaz ya da model'], ['sorun', 'Sorunun tarifi'], ['tarih', 'Uygun gün'], ['yer', 'Adres ya da ilçe']], randevu: [['urun', 'Hizmet'], ['tarih', 'Gün'], ['saat', 'Saat']], siparis: [['urun', 'Ürün'], ['adet', 'Adet'], ['tarih', 'Teslim tarihi']], soru: [['urun', 'Konu']] };
  function extractMessage(text, now) {
    const t = tr(text); const intent = (INTENTS.find(([, re]) => re.test(t)) || ['soru'])[0];
    const w = parseWhen(text, now); const phone = (String(text).match(/(?:\+?90|0)?\s*5\d{2}\s*\d{3}\s*\d{2}\s*\d{2}/) || [''])[0].replace(/\s/g, '');
    const qtyM = t.match(/(\d+(?:[.,]\d+)?)\s*(adet|koli|paket|kişi|metre|mt|m2|metrekare|cm|oda|gece)\b/);
    const dims = t.match(/\d+\s*(?:x|×|\*)\s*\d+/); const yer = t.match(/\b([a-zçğıöşü]+)(?:'?d[ae]|'?t[ae])\s+(?:oturuyorum|yaşıyorum|adres)|\b(ilçe|mahalle|semt|sokak|cadde|no:)/);
    const found = { urun: text.trim().split(/[.!?\n]/)[0].slice(0, 80), olcu: qtyM || dims ? (dims ? dims[0] : qtyM[0]) : '', adet: qtyM ? qtyM[0] : '', tarih: w.date, saat: w.time, yer: yer ? yer[0] : '', sorun: intent === 'servis' ? text.trim().slice(0, 140) : '' };
    const missing = (NEED[intent] || []).filter(([k]) => !found[k]).map(([, l]) => l);
    return { intent, date: w.date, time: w.time, phone, qty: qtyM ? num(qtyM[1]) : null, unit: qtyM ? qtyM[2] : null, dims: dims ? dims[0] : null, missing, summary: found.urun };
  }
  // Aynı müşterinin açık işi varsa yeni kayıt açmadan önce sorulur. Telefon kesin, ad benzerliği öneri.
  function matchJob(msg, jobs, name) {
    const ph = (msg.phone || '').replace(/\D/g, '').slice(-10); const nw = words(name || '');
    const scored = (jobs || []).filter((j) => !['kapali', 'bitti', 'kayip', 'iptal'].includes(j.status)).map((j) => { const jp = String(j.phone || '').replace(/\D/g, '').slice(-10); let s = 0, why = '';
      if (ph && jp && ph === jp) { s = 1; why = 'aynı telefon'; } else if (nw.length) { const jw = words(j.customer || j.title); const hit = nw.filter((w) => jw.includes(w)).length; if (hit) { s = hit / nw.length * 0.8; why = 'benzer ad'; } }
      return { job: j, s, why }; }).filter((x) => x.s >= 0.5).sort((a, b) => b.s - a.s);
    return scored.slice(0, 3);
  }

  // ---------- 03 Söz Takibi ----------
  // "Cuma montaj mümkün mü?" istek; "Cuma 14.00'te ekibi göndereceğiz" taahhüt.
  function classifyPromise(text) {
    const t = tr(text).trim();
    const ask = /\?|mümkün mü|olur mu|olabilir mi|[ae]bilir mi(siniz)?|yapabilir misiniz|var mı|ister misiniz|uygun mu/.test(t);
    const commit = /(ac|ec)ağız|(ac|ec)eğiz|(ac|ec)ağım|(ac|ec)eğim|\bsöz\b|kesin(likle)?\b|garanti ediyoruz|teslim edilecek|gönderilecek|yapılacak|gelecek(tir)?\b|hazır olacak|planlandı|ayarladık|ayarlandı/.test(t);
    const soft = /deneriz|çalışırız|bakarız|inşallah|muhtemelen|sanırım|gibi|civarı|olabilir/.test(t);
    const w = parseWhen(text);
    let kind = 'bilgi'; if (ask && !commit) kind = 'istek'; else if (commit && !soft) kind = 'taahhut'; else if (commit && soft) kind = 'belirsiz';
    return { kind, date: w.date, time: w.time };
  }
  // Onaylı tarih iş emri ve takvimle karşılaştırılır.
  function promiseCheck(p, plans, today = iso(new Date())) {
    if (!p.date) return { st: 'tarihsiz', t: 'Sözün tarihi yok. Müşteriye net tarih yazılmadan önce sorumlu tarih belirlesin.' };
    const mine = (plans || []).filter((x) => x.ref && p.ref && norm(x.ref) === norm(p.ref));
    if (p.done) return { st: 'tamam', t: 'Tutuldu.' };
    if (p.date < today) return { st: 'gecti', t: `Tarih geçti (${p.date}). Müşteriye yeni tarih ve özür yaz.` };
    if (!mine.length) return { st: 'plansiz', t: 'Bu söz için iş emri ya da takvim kaydı yok.' };
    const best = mine.map((x) => x.date).sort()[0];
    if (best > p.date) return { st: 'celiski', t: `İş emri ${best} tarihli, söz ${p.date}. Sorumluya göster.` };
    return { st: 'planli', t: `İş emri ${best} tarihli; sözle uyumlu.` };
  }

  // ---------- 04 Tedarikçi Kıyas ----------
  // Kapıya maliyet = ürün toplamı + nakliye (dahil değilse) + ek ücret, para birimi kuruyla. Vergi ya da kur eksikse sıralanmaz.
  function landed(offers, qty, fx = {}) {
    const metric = (x,max) => /^\d+$/.test(String(x ?? '').trim()) && +x<=max ? +x : null;
    const rows = (offers || []).map((o) => {
      const why = []; const cur = (o.currency || 'TRY').toUpperCase(); const rate = cur === 'TRY' ? 1 : num(fx[cur]);
      if (rate<=0) why.push(`${cur} kuru yok`);
      if (o.vat_included == null || o.vat_included === '') why.push('KDV dahil mi belli değil');
      const qualityScore = metric(o.quality,100), termDays = metric(o.term,3650);
      if (qualityScore == null && String(o.quality??'').trim()) why.push('Kalite puanı 0–100 arasında tam sayı olmalı');
      if (termDays == null && String(o.term??'').trim()) why.push('Vade 0–3650 arasında tam gün olmalı');
      const invalid = !(qty>0) || num(o.unit_price)<=0 || num(o.shipping)<0 || num(o.min_qty)<0;
      if (invalid) why.push('Adet, fiyat ve nakliyeyi kontrol et');
      const minq = num(o.min_qty); const q = Math.max(qty, minq || 0); if (minq && qty < minq) why.push(`En az alım ${minq}; ${minq} adet üzerinden hesaplandı`);
      const vat = num(o.vat_rate || 20) / 100; const toNet = o.vat_included === true || o.vat_included === 'evet' ? 1 / (1 + vat) : 1;
      const goods = q * num(o.unit_price) * rate * toNet; const ship = o.ship_included === true || o.ship_included === 'evet' ? 0 : num(o.shipping) * rate * toNet; const extra = num(o.extra) * rate * toNet;
      const total = r2(goods + ship + extra); const hold = invalid || why.some((w) => /kuru yok|belli değil/.test(w));
      return { ...o, qualityScore, termDays, qty: q, goods: r2(goods), ship: r2(ship), extra: r2(extra), total, unit_landed: q ? r2(total / q) : 0, days: metric(o.lead_days,3650), why, hold };
    });
    const ok = rows.filter((r) => !r.hold).sort((a, b) => a.total - b.total || (a.days || 99) - (b.days || 99));
    ok.forEach((r, i) => { r.rank = i + 1; r.diff = r2(r.total - ok[0].total); });
    const cheapUnit = [...ok].sort((a, b) => num(a.unit_price) - num(b.unit_price))[0];
    const note = ok.length > 1 && cheapUnit && cheapUnit !== ok[0] ? `Birim fiyatı yüksek görünen ${ok[0].supplier}, toplamda ${tl(cheapUnit.total - ok[0].total)} daha ucuz. Satın alma doğrulanınca tasarruf olarak kaydet.` : null;
    const insights = [];
    for (const [key,label,suffix] of [['days','En hızlı teslim',' gün'],['qualityScore','En yüksek kalite puanı','/100'],['termDays','En uzun vade',' gün']]) {
      const known = ok.filter(o=>o[key]!=null);
      if (known.length<2) continue;
      const best = known.reduce((a,b)=>(key==='days'?b[key]<a[key]:b[key]>a[key])?b:a);
      const winners = known.filter(o=>o[key]===best[key]);
      if (winners.length===known.length) continue;
      insights.push(label+' · '+winners.map(o=>o.supplier+' ('+(o.diff?'+'+tl(o.diff):'en düşük maliyet')+')').join(', ')+' · '+best[key]+suffix);
    }
    return { rows, insights, best: ok[0] || null, held: rows.filter((r) => r.hold), note };
  }

  // ---------- 05 Üçlü Kontrol ----------
  function threeWay(po, rec, inv) {
    const M = new Map(); const add = (arr, k) => (arr || []).forEach((l) => { const key = norm(l.code || l.name); if (!key) return; const m = M.get(key) || { code: l.code || '', name: l.name || '', po: 0, rec: 0, inv: 0, po_price: null, inv_price: null }; m[k] += num(l.qty); if (k === 'po' && l.price != null) m.po_price = num(l.price); if (k === 'inv' && l.price != null) m.inv_price = num(l.price); if (!m.name) m.name = l.name || ''; M.set(key, m); });
    add(po, 'po'); add(rec, 'rec'); add(inv, 'inv');
    const lines = [...M.values()].map((m) => { const notes = []; let st = 'ok';
      if (m.inv > m.rec) { st = 'acik'; notes.push(`${r2(m.inv - m.rec)} birim faturalandı ama teslim alınmadı. İkinci sevkiyat ya da kısmi kabul olabilir; tedarikçiye sor.`); }
      if (m.rec > m.po) { st = 'fazla'; notes.push(`Siparişten ${r2(m.rec - m.po)} fazla teslim alındı.`); }
      if (m.inv < m.rec) { st = st === 'ok' ? 'eksik_fatura' : st; notes.push(`${r2(m.rec - m.inv)} birimin faturası gelmedi.`); }
      if (m.po_price != null && m.inv_price != null && Math.abs(m.po_price - m.inv_price) >= 0.01) { st = 'fiyat'; notes.push(`Fatura fiyatı ${r2(m.inv_price)}, sipariş fiyatı ${r2(m.po_price)}. Fark ${tl((m.inv_price - m.po_price) * m.inv)}.`); }
      if (!m.po && (m.rec || m.inv)) { st = 'siparissiz'; notes.push('Siparişte olmayan kalem.'); }
      const amount = m.inv_price != null ? r2(Math.max(0, m.inv - m.rec) * m.inv_price + (m.po_price != null ? (m.inv_price - m.po_price) * m.inv : 0)) : 0;
      return { ...m, st, notes, open_amount: amount }; });
    return { lines, open: lines.filter((l) => l.st !== 'ok').length, open_units: r2(lines.reduce((a, l) => a + Math.max(0, l.inv - l.rec), 0)), open_amount: r2(lines.reduce((a, l) => a + (l.open_amount > 0 ? l.open_amount : 0), 0)) };
  }

  // ---------- 06 Katalog Denetimi ----------
  const CAT_FIELDS = ['name', 'size', 'color', 'material', 'price', 'barcode'];
  function catalogDiff(sources, today = iso(new Date())) {
    const M = new Map();
    (sources || []).forEach((s, si) => (s.rows || []).forEach((r) => { const k = norm(r.code); if (!k) return; const m = M.get(k) || { code: r.code, by: {} }; m.by[si] = r; M.set(k, m); }));
    const issues = [];
    for (const m of M.values()) {
      const have = Object.keys(m.by).map(Number);
      sources.forEach((s, si) => { if (!have.includes(si)) issues.push({ code: m.code, kind: 'eksik', field: '', t: `${s.name} dosyasında yok.`, src: s.name }); });
      for (const f of CAT_FIELDS) { const vals = have.map((si) => [si, m.by[si][f]]).filter(([, v]) => v != null && String(v).trim() !== '');
        const uniq = [...new Set(vals.map(([, v]) => f === 'price' ? String(r2(num(v))) : norm(v)))];
        if (uniq.length > 1) issues.push({ code: m.code, kind: 'celiski', field: f, t: `${f === 'price' ? 'Fiyat' : f === 'size' ? 'Ölçü/beden' : f === 'color' ? 'Renk' : f === 'material' ? 'Malzeme' : f === 'barcode' ? 'Barkod' : 'Ad'} farklı: ${vals.map(([si, v]) => `${sources[si].name}: ${v}`).join(' · ')}` });
        if (['material', 'size'].includes(f) && vals.length && vals.length < have.length) issues.push({ code: m.code, kind: 'bos', field: f, t: `${f === 'material' ? 'Malzeme' : 'Ölçü'} bazı dosyalarda boş: ${have.filter((si) => !vals.some(([x]) => x === si)).map((si) => sources[si].name).join(', ')}` }); }
      for (const si of have) { const u = m.by[si].price_until; if (u && String(u) < today) issues.push({ code: m.code, kind: 'tarih', field: 'price', t: `${sources[si].name} fiyatının geçerliliği ${u} tarihinde bitmiş.` }); }
    }
    const order = { celiski: 0, tarih: 1, bos: 2, eksik: 3 };
    issues.sort((a, b) => order[a.kind] - order[b.kind] || String(a.code).localeCompare(String(b.code)));
    return { products: M.size, issues, byKind: Object.keys(order).reduce((o, k) => (o[k] = issues.filter((i) => i.kind === k).length, o), {}) };
  }

  // ---------- 07 Şartname Asistanı ----------
  const REQ_CATS = [['teslim', /teslim|termin|süre|gün içinde|tarih/], ['belge', /sertifika|belge|iso|ce\b|tse|rapor|garanti belgesi|referans/], ['teknik', /tolerans|ölçü|malzeme|mm\b|cm\b|kalınlık|standart|dayanım|renk/], ['ambalaj', /ambalaj|paket|etiket|palet/], ['ticari', /fiyat|ödeme|teminat|kdv|döviz|vade|ceza/], ['kalite', /kalite|numune|test|kontrol|muayene/]];
  function splitRfp(text) {
    let page = 1; const out = [];
    const parts = String(text || '').split(/\f|\n(?=\s*(?:sayfa|page)\s*\d+)/i);
    parts.forEach((pt, pi) => { const pm = pt.match(/(?:sayfa|page)\s*(\d+)/i); if (pm) page = +pm[1]; else if (pi) page++;
      pt.split(/\n+|(?<=[.;])\s+(?=[A-ZÇĞİÖŞÜ0-9])/).map((s) => s.trim()).filter((s) => s.length > 12).forEach((s) => {
        const t = tr(s); const must = /zorunlu|mutlaka|[ıiuü]?lmalı|[ae]cak(tır)?\b|gerek(ir|li|mektedir)|şart|istenir|beklenir|sağlanmalı|olmalıdır|edilmelidir|shall|must|required/.test(t);
        if (!must && !/teslim|sertifika|tolerans|ambalaj|numune|garanti/.test(t)) return;
        const cat = (REQ_CATS.find(([, re]) => re.test(t)) || ['genel'])[0];
        out.push({ text: s.slice(0, 400), page, cat, must, evidence: '', owner: '', due: '', status: 'acik' }); }); });
    return out;
  }

  // ---------- 08 Menü Kârı ----------
  const UNIT = { g: ['kg', 0.001], gr: ['kg', 0.001], kg: ['kg', 1], ml: ['l', 0.001], cl: ['l', 0.01], l: ['l', 1], lt: ['l', 1], adet: ['adet', 1], ad: ['adet', 1], tane: ['adet', 1] };
  const toBase = (q, u) => { const x = UNIT[tr(u || 'adet')]; return x ? [num(q) * x[1], x[0]] : [num(q), tr(u)]; };
  // Reçete satırı: malzeme, miktar, birim, verim (%). Fiyat: malzeme -> {price, unit}. Bilinmeyen birim dönüşümü varsayılmaz.
  function recipeCost(lines, prices) {
    const miss = []; let c = 0;
    for (const l of lines || []) { const p = prices[tr(l.item)]; if (!p) { miss.push(`${l.item}: alış fiyatı yok`); continue; }
      const [q, u] = toBase(l.qty, l.unit); const [pq, pu] = toBase(1, p.unit); if (u !== pu) { miss.push(`${l.item}: ${l.unit} ile ${p.unit} dönüştürülemiyor`); continue; }
      const y = num(l.yield) ? num(l.yield) / 100 : 1; c += (q / pq) * num(p.price) / y; }
    return { cost: r2(c), miss };
  }
  function menuItem(it, prices) {
    const rc = recipeCost(it.lines, prices); const vat = num(it.vat ?? 10) / 100; const net = num(it.price) / (1 + vat);
    const ch = num(it.channel_pct) / 100; const pack = num(it.pack); const contrib = r2(net * (1 - ch) - rc.cost - pack);
    return { ...it, cost: rc.cost, miss: rc.miss, net: r2(net), contrib, food_pct: net ? r2(rc.cost / net * 100) : null, monthly: r2(contrib * num(it.sold)) };
  }
  // Popülerlik (pay ≥ ortalama payın %70'i) ve katkı (≥ ağırlıklı ortalama) ile dört grup.
  function menuMatrix(items) {
    const tot = items.reduce((a, i) => a + num(i.sold), 0); if (!tot) return items.map((i) => ({ ...i, grp: null }));
    const avgC = items.reduce((a, i) => a + i.contrib * num(i.sold), 0) / tot; const popT = 0.7 / items.length;
    const G = { yildiz: 'Yıldız: koru', is_ati: 'Çok satan, katkısı düşük: maliyeti ya da fiyatı gözden geçir', bilmece: 'Katkısı yüksek, az satan: öne çıkar', zayif: 'Az satan, katkısı düşük: menüden çıkarmayı düşün' };
    return items.map((i) => { const pop = num(i.sold) / tot >= popT, hi = i.contrib >= avgC; const k = pop && hi ? 'yildiz' : pop ? 'is_ati' : hi ? 'bilmece' : 'zayif'; return { ...i, grp: k, grpText: G[k] }; });
  }
  const costShift = (oldC, newC, qty) => ({ perPortion: r2(newC - oldC), monthly: r2((newC - oldC) * qty), text: `Porsiyon başına malzeme maliyeti ${tl(oldC)}'den ${tl(newC)}'ye ${newC > oldC ? 'yükseldi' : 'düştü'}. Ayda ${qty} porsiyon aynı fiyattan satılırsa kalan katkı ${tl(Math.abs((newC - oldC) * qty))} ${newC > oldC ? 'azalır' : 'artar'}.` });

  // ---------- 09 Misafir Masası ----------
  const DEPTS = [['resepsiyon', 'Resepsiyon / gece vardiyası', /giriş|check[- ]?in|erken|geç çıkış|check[- ]?out|anahtar|gece|varış|arrive|arrival|ankunft|заезд/], ['kat', 'Kat hizmetleri', /bebek yata|beşik|havlu|yastık|temizlik|çarşaf|ekstra yatak|baby cot|crib|towel|kinderbett|кроват/], ['transfer', 'Transfer', /transfer|havaliman|airport|taksi|shuttle|flughafen|трансфер/], ['mutfak', 'Mutfak ve restoran', /kahvaltı|yemek|alerji|glüten|vegan|restoran|breakfast|dinner|frühstück|завтрак/], ['onburo', 'Ön büro ve ödeme', /fatura|ödeme|ücret|fiyat|iptal|iade|kapora|invoice|payment|cancel|stornier|оплат/]];
  const LANG = (t) => /[а-яё]/i.test(t) ? 'ru' : /[؀-ۿ]/.test(t) ? 'ar' : /\b(the|is|can|we|our|room|please|arrive)\b/i.test(t) ? 'en' : /\b(ich|wir|und|bitte|zimmer|ist)\b/i.test(t) ? 'de' : 'tr';
  function guestSplit(text, policies) {
    const t = tr(text); const tasks = DEPTS.filter(([, , re]) => re.test(t)).map(([k, n]) => ({ dept: k, deptName: n }));
    const pol = (policies || []).map((p) => ({ ...p, hit: words(p.topic + ' ' + (p.keys || '')).filter((w) => t.includes(w)).length })).filter((p) => p.hit).sort((a, b) => b.hit - a.hit);
    const w = parseWhen(text);
    return { lang: LANG(text), tasks: tasks.length ? tasks : [{ dept: 'resepsiyon', deptName: 'Resepsiyon / gece vardiyası' }], policies: pol.slice(0, 4), date: w.date, time: w.time, needsConfirm: tasks.some((x) => ['kat', 'transfer'].includes(x.dept)) || /mümkün|olur mu|possible|möglich|можно/.test(t) };
  }

  // ---------- 11 Reklamdan Kâra ----------
  // Harcama sonrası katkı = eşleşen tamamlanmış işlerin değişken katkısı - kampanya harcaması. Aynı iş iki kanalda sayılmaz.
  function adProfit(leads, jobs, spends) {
    const seen = new Set(); const L = []; let dup = 0;
    for (const l of leads || []) { const k = (String(l.phone || '').replace(/\D/g, '').slice(-10)) || tr(l.email || '') || tr(l.name || ''); if (k && seen.has(k)) { dup++; continue; } if (k) seen.add(k); L.push({ ...l, key: k }); }
    const usedJob = new Set();
    const camps = {}; const C = (c) => (camps[c] = camps[c] || { campaign: c, leads: 0, quotes: 0, won: 0, contrib: 0, spend: num((spends || {})[c]), refunds: 0 });
    for (const l of L) { const c = C(l.campaign || 'bilinmiyor'); c.leads++;
      const j = (jobs || []).find((x) => !usedJob.has(x.id ?? x.ref) && ((x.lead_ref && x.lead_ref === l.ref) || (l.key && ((String(x.phone || '').replace(/\D/g, '').slice(-10)) === l.key || tr(x.email || '') === l.key))));
      if (!j) continue; usedJob.add(j.id ?? j.ref); c.quotes++;
      if (['bitti', 'tamam', 'kazanildi'].includes(j.status)) { c.won++; c.contrib += num(j.contrib); }
      if (['iptal', 'iade'].includes(j.status)) { c.refunds++; } }
    Object.keys(spends || {}).forEach(C);
    const rows = Object.values(camps).map((c) => ({ ...c, contrib: r2(c.contrib), net: r2(c.contrib - c.spend), match: c.leads ? r2(c.quotes / c.leads * 100) : 0 }));
    const unknown = rows.find((r) => r.campaign === 'bilinmiyor');
    return { rows: rows.filter((r) => r.campaign !== 'bilinmiyor').sort((a, b) => b.net - a.net), unknown, dup, total: L.length };
  }

  // ---------- 12 Yenileme Takibi ----------
  function renewals(members, today = iso(new Date())) {
    return (members || []).map((m) => { const left = m.end ? Math.round((new Date(m.end) - new Date(today)) / DAY) : null; const unused = num(m.left_sessions); const tasks = [];
      if (m.complaint) tasks.push({ k: 'sorun', t: `Önce açık şikâyeti çöz: ${m.complaint}` });
      if (left != null && left <= 21 && unused >= 3) tasks.push({ k: 'ders', t: `Paket ${left < 0 ? 'bitti' : left + ' gün sonra bitiyor'} ama ${unused} hak kullanılmadı. Telafi ya da dondurma öner, yenilemeyi sonra konuş.` });
      if (left != null && left <= 14 && left >= -7 && !m.complaint && unused < 3) tasks.push({ k: 'yenile', t: `Yenileme görüşmesi: ${left < 0 ? -left + ' gün önce bitti' : left + ' gün kaldı'}.` });
      if (num(m.freeze_left) > 0 && left != null && left <= 21 && unused >= 3) tasks.push({ k: 'dondur', t: `${num(m.freeze_left)} gün dondurma hakkı var.` });
      const pri = tasks.some((x) => x.k === 'sorun') ? 0 : tasks.some((x) => x.k === 'ders') ? 1 : tasks.length ? 2 : 9;
      return { ...m, days_left: left, tasks, pri, consent: !!m.consent }; }).sort((a, b) => a.pri - b.pri || (a.days_left ?? 999) - (b.days_left ?? 999));
  }

  // ---------- 13 Ekip Rehberi ----------
  // Paragraf düzeyinde arama: cevap her zaman belge adı, sürüm ve tarihiyle gelir. Bulamazsa "bilmiyorum" der.
  function guideSearch(q, docs, today = iso(new Date())) {
    const qw = words(q).filter((w) => !['ve', 'ile', 'mi', 'mı', 'mu', 'mü', 'ne', 'nasıl', 'kaç', 'bir', 'bu', 'için', 'var'].includes(w)); if (!qw.length) return [];
    const hits = [];
    for (const d of docs || []) { if (d.status === 'arsiv') continue; String(d.body || '').split(/\n\s*\n|\n(?=[-•*]|\d+[.)])/).forEach((para, i) => { const pw = words(para); const s = qw.filter((w) => pw.some((x) => x === w || (w.length > 3 && x.startsWith(w.slice(0, Math.max(4, w.length - 2)))))).length / qw.length; if (s >= 0.5) hits.push({ doc: d.title, version: d.version || 1, updated: d.updated || '', expired: !!(d.valid_until && d.valid_until < today), para: para.trim().slice(0, 600), s, i }); }); }
    return hits.sort((a, b) => b.s - a.s || (a.expired - b.expired)).slice(0, 3);
  }
  function guideConflicts(docs, today = iso(new Date())) {
    const out = []; const facts = [];
    for (const d of docs || []) { if (d.status === 'arsiv') continue; if (d.valid_until && d.valid_until < today) out.push({ t: `"${d.title}" belgesinin geçerliliği ${d.valid_until} tarihinde bitti.`, k: 'sure' });
      for (const m of String(d.body || '').matchAll(/([A-Za-zÇĞİÖŞÜçğıöşü ]{3,30}?)\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(tl|gün|saat|%|adet)/gi)) facts.push({ key: tr(m[1]).trim(), val: num(m[2]), unit: tr(m[3]), doc: d.title }); }
    const by = {}; for (const f of facts) (by[f.key + '|' + f.unit] = by[f.key + '|' + f.unit] || []).push(f);
    for (const k in by) { const vs = [...new Set(by[k].map((f) => f.val))]; if (vs.length > 1) out.push({ t: `"${by[k][0].key}" için farklı değerler: ${by[k].map((f) => `${f.doc}: ${f.val} ${f.unit}`).join(' · ')}`, k: 'celiski' }); }
    return out;
  }
  // Yanıt testi: beklenen ifade ilk sonuçta geçiyor mu? Kural değişince eski örnekler yeniden çalışır.
  const guideTest = (t, docs) => { const h = guideSearch(t.q, docs)[0]; const ok = t.expect ? !!h && tr(h.para).includes(tr(t.expect)) : !h; return { ...t, ok, got: h ? `${h.doc} v${h.version}` : 'cevap yok' }; };

  // ---------- 14 Şube Kontrolü ----------
  function branchStatus(list, subs, today = iso(new Date())) {
    return (list.items || []).map((it, i) => { const s = (subs || {})[i] || {}; let st = 'eksik', why = 'Kanıt yok.';
      if (s.verified) { st = 'tamam'; why = 'Yönetici doğruladı.'; }
      else if (s.rejected) { st = 'duzelt'; why = 'Düzeltme istendi' + (s.reason ? ': ' + s.reason : '.'); }
      else if (s.photo || s.note) { const age = s.at ? Math.round((new Date(today) - new Date(s.at.slice(0, 10))) / DAY) : 0; if (it.max_age_days && age > num(it.max_age_days)) { st = 'eski'; why = `Kanıt ${age} gün önce eklendi; en fazla ${it.max_age_days} gün olmalı.`; } else { st = 'bekliyor'; why = 'Kanıt geldi, doğrulama bekliyor.'; } }
      if (it.price != null && it.price !== '' && s.price != null && s.price !== '' && Math.abs(num(s.price) - num(it.price)) >= 0.01) { st = 'duzelt'; why = `Raf fiyatı ${num(s.price)} TL, merkez fiyatı ${num(it.price)} TL.`; }
      return { ...it, idx: i, sub: s, st, why }; });
  }

  // ---------- 15 Parti Takibi ----------
  function lotTrace(lot, lots, moves) {
    const L = (lots || []).find((x) => norm(x.lot) === norm(lot)); const out = (moves || []).filter((m) => norm(m.lot) === norm(lot));
    const shipped = out.reduce((a, m) => a + num(m.qty), 0); const made = L ? num(L.qty) : null;
    const buyers = {}; out.forEach((m) => { const k = m.buyer || 'Bilinmeyen alıcı'; buyers[k] = buyers[k] || { buyer: k, qty: 0, dates: [], docs: [] }; buyers[k].qty += num(m.qty); buyers[k].dates.push(m.date); if (m.doc) buyers[k].docs.push(m.doc); });
    const missing = out.filter((m) => !m.buyer || !m.date).length;
    return { lot: L || { lot }, found: !!L, buyers: Object.values(buyers).sort((a, b) => b.qty - a.qty), shipped: r2(shipped), made, coverage: made ? r2(Math.min(1, shipped / made) * 100) : null, gap: made != null ? r2(made - shipped) : null, missing };
  }

  // ---------- 16 Tur Paketleyici ----------
  // Fiyat satırı: hizmet, tür (otel/transfer/rehber/tur/diger), başlangıç, bitiş, fiyat, para birimi, birim (kisi/oda/arac/grup), çocuk %, tek kişi farkı.
  function tourQuote(rates, plan, fx = {}) {
    const nights = Math.max(0, num(plan.nights)); const A = num(plan.adults), Ch = num(plan.children), S = num(plan.singles); const pax = A + Ch; const out = []; const warn = [];
    const start = new Date(plan.start); if (!plan.start || isNaN(start)) return { lines: [], total: 0, per_person: 0, warn: ['Başlangıç tarihini yaz.'], excluded: [], note: '' };
    const dates = []; for (let i = 0; i < Math.max(nights, 1); i++) dates.push(iso(+start + i * DAY));
    for (const sel of plan.items || []) {
      const rs = (rates || []).filter((r) => tr(r.service) === tr(sel.service)); if (!rs.length) { warn.push(`${sel.service}: fiyat tablosunda yok`); continue; }
      const useDates = sel.type === 'otel' || rs[0].type === 'otel' ? dates : [dates[0]];
      let sum = 0; const cur = (rs[0].currency || 'TRY').toUpperCase(); const rate = cur === 'TRY' ? 1 : num(fx[cur]); if (!rate) warn.push(`${sel.service}: ${cur} kuru ve tarihi girilmedi`);
      for (const d of useDates) { const r = rs.find((x) => (!x.from || x.from <= d) && (!x.to || x.to >= d)); if (!r) { warn.push(`${sel.service}: ${d} için geçerli fiyat dönemi yok`); continue; }
        const p = num(r.price); const per = r.per || 'kisi'; let v = 0;
        if (per === 'kisi') v = p * A + p * Ch * (r.child_pct != null && r.child_pct !== '' ? num(r.child_pct) / 100 : 1) + num(r.single_supp) * S;
        else if (per === 'oda') { const rooms = Math.ceil((A - S) / 2) + S; v = p * rooms + num(r.single_supp) * S; if (Ch) warn.push(`${sel.service}: çocuk için oda kuralı tedarikçiye sorulmalı`); }
        else v = p * Math.max(1, num(sel.units) || 1);
        sum += v; }
      out.push({ service: sel.service, cur, total_cur: r2(sum), total: r2(sum * (rate || 0)) });
    }
    const total = r2(out.reduce((a, x) => a + x.total, 0)); const extras = (plan.excluded || []).filter(Boolean);
    const curs = [...new Set(out.map((x) => x.cur).filter((c) => c !== 'TRY'))]; if (curs.length && !plan.fx_date) warn.push('Döviz kuru tarihi yazılmadı; teklif kuru gün içinde değişebilir.');
    return { lines: out, total, per_person: pax ? r2(total / pax) : 0, warn: [...new Set(warn)], excluded: extras, note: 'Kapasite tedarikçi teyidiyle kesinleşir.' };
  }

  function supplierReport(orders,checks,today){
    const norm=s=>String(s||'').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g,' ');
    const grouped=new Map(),inspections=new Map();
    for(const q of checks||[]){
      if(q.qty>0&&q.bad>=0&&q.bad<=q.qty)inspections.set(q.key,(inspections.get(q.key)||[]).concat(q));
    }
    for(const row of orders){
      const d=row.data,name=norm(row.title);
      if(!name||!(d?.total>0)||!d.due)continue;
      if(!grouped.has(name))grouped.set(name,{name:row.title,n:0,late:0,lag:0,total:0,received:0,qty:0,bad:0,pending:0,prices:new Map()});
      const g=grouped.get(name);
      const events=(d.events||[]).filter(e=>e.day&&e.day<=today&&e.amount>0).sort((a,b)=>a.day.localeCompare(b.day));
      let got=0,done='';
      for(const e of events){got+=Number(e.amount);if(got>=d.total){done=e.day;break}}
      if(done||d.due<today){
        g.n++;g.total+=Number(d.total);g.received+=Math.min(got,d.total);
        const lag=Math.max(0,Math.round((Date.parse(done||today)-Date.parse(d.due))/86400000));
        if(lag){g.late++;g.lag+=lag}
      }else g.pending++;
      for(const q of inspections.get('s:'+row.id)||[]){g.qty+=Number(q.qty);g.bad+=Number(q.bad)}
      if(d.unitCents>0&&norm(d.sku)&&d.ordered&&d.ordered<=today){
        const k=norm(d.sku);
        if(!g.prices.has(k))g.prices.set(k,new Map());
        const dates=g.prices.get(k);
        dates.set(d.ordered,(dates.get(d.ordered)||[]).concat(Number(d.unitCents)));
      }
    }
    return [...grouped.values()].map(g=>{
      const changes=[];
      for(const [sku,dates] of g.prices){
        const days=[...dates.keys()].sort().slice(-2);
        if(days.length<2)continue;
        const [from,to]=days.map(day=>dates.get(day).reduce((a,b)=>a+b,0)/dates.get(day).length);
        changes.push({sku,days,from,to,rate:to/from-1});
      }
      const points=[['Zamanında teslim',35,g.n?1-g.late/g.n:null],['Adet karşılama',30,g.total?g.received/g.total:null],
        ['Kusursuz kontrol',25,g.qty?1-g.bad/g.qty:null],['Fiyat istikrarı',10,changes.length?changes.reduce((s,x)=>s+Math.max(0,1-Math.max(0,x.rate)/.2),0)/changes.length:null]];
      const coverage=points.reduce((s,[,w,p])=>s+(p==null?0:w),0);
      const score=g.n?Math.round(points.reduce((s,[,w,p])=>s+w*(p||0),0)*100/coverage):null;
      return {...g,changes,points,score,coverage};
    }).sort((a,b)=>(b.score??-1)-(a.score??-1)||b.n-a.n);
  }
  function supplierCards(orders,checks,esc,demo=false){
    const today=new Date(Date.now()+10800000).toISOString().slice(0,10);
    const data=supplierReport(orders,checks,today);
    const pct=n=>(n*100).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%';
    const cash=c=>(c/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
    return '<section class="crm"><section><h2>Tedarikçi Performans Karnesi</h2><p>'+(demo?'Örnek kayıtlar · ':'')+'Teslimat Takibi ve Kalite Kontrol · Tüm dönemler. Aynı isimle kaydedilen tedarikçiler birlikte değerlendirilir.</p>'+
      '<div class="row"><a href="#teslimtakip">Teslimat Takibi →</a><a href="#kalite">Kalite Kontrol →</a></div>'+
      (data.length?data.map(g=>'<article><div class="row"><b>'+esc(g.name)+'</b><b>'+(g.score==null?'Henüz puan yok':g.score+' / 100')+'</b></div>'+
       '<p>'+g.n+' değerlendirilen sipariş · '+g.pending+' vadesi beklenen · Puan kapsamı %'+g.coverage+(g.n&&g.n<3?' · Az sayıda sipariş':'')+'</p>'+
       '<div class="metrics">'+[['Geciken sipariş',g.n?g.late+' / '+g.n:'—'],['Ortalama gecikme',g.late?(g.lag/g.late).toLocaleString('tr-TR',{maximumFractionDigits:1})+' gün':'—'],['Karşılanan adet',g.total?g.received+' / '+g.total:'—'],['Kusurlu adet oranı',g.qty?pct(g.bad/g.qty)+' · '+g.bad+'/'+g.qty:'Veri yok']].map(([k,v])=>'<article><small>'+k+'</small><b>'+v+'</b></article>').join('')+'</div>'+
       '<details><summary style="cursor:pointer">Puan dağılımı ve fiyat geçmişi</summary>'+g.points.map(([k,w,p])=>'<p>'+k+' · '+(p==null?'Veri yok':(w*p).toLocaleString('tr-TR',{maximumFractionDigits:1})+' / '+w)+'</p>').join('')+
       (g.changes.map(x=>'<p>'+esc(x.sku)+' · '+esc(x.days.join(' → '))+' · '+cash(x.from)+' → '+cash(x.to)+' · '+(x.rate>0?'+':'')+pct(x.rate)+'</p>').join('')||'<p>Fiyat değişimi için aynı ürün koduyla iki ayrı günde birim fiyat gir.</p>')+'</details></article>').join(''):'<p>İlk kaydı Teslimat Takibi ekranından ekle.</p>')+
       '<details><summary style="cursor:pointer">Karne nasıl hesaplanıyor?</summary><p>Tamamlanan veya teslim günü geçmiş siparişler puanlanır. Eksik teslimatlarda gecikme bugüne kadar sayılır. Ortalama yalnız geciken siparişler içindir. Zamanında teslim 35, karşılanan adet oranı 30, kusursuz kontrol oranı 25, fiyat istikrarı 10 puandır. Tekrar kontroller ayrı sayılır.</p><p>Her ürünün son iki sipariş günündeki ortalama birim fiyatları karşılaştırılır. Artış %0 ile %20 arasında puanı doğrusal olarak azaltır. Düşüş tam puandır. Ürünler eşit ağırlıklıdır. Eksik göstergeler hariç tutularak puan 100’e ölçeklenir. Kapsamı ve sipariş sayısını birlikte değerlendir.</p></details></section></section>';
  }

  function demoSupply(DS){const addD=n=>new Date(Date.now()+10800000+n*864e5).toISOString().slice(0,10);return [[
      ...(DS.supply_order??[['Örnek Ambalaj',500,320,-2],['Örnek Tekstil',120,0,3],['Örnek Cam',60,60,-4]].map(([title,total,amount,due],id)=>({id,title,data:{total,due:addD(due),events:[{amount,day:addD(-5)}]}}))),
      ...[-45,-20].map((day,i)=>({id:'old'+i,title:'Örnek Ambalaj',data:{total:100,due:addD(day+6),ordered:addD(day),sku:'K-26',unitCents:i?8800:8000,events:[{amount:100,day:addD(day+5+i*3)}]}}))
    ],DS.warehouse?.qc??[{key:'s:0',qty:40,bad:2}]]}
  g.CALFA_BIZ2 = { demoSupply, supplierReport, supplierCards, num, r2, norm, docHash, parseOrderText, findItem, readOrder, parseWhen, extractMessage, matchJob, classifyPromise, promiseCheck, landed, threeWay, catalogDiff, splitRfp, recipeCost, menuItem, menuMatrix, costShift, guestSplit, adProfit, renewals, guideSearch, guideConflicts, guideTest, branchStatus, lotTrace, tourQuote };
})(typeof window !== 'undefined' ? window : globalThis);
