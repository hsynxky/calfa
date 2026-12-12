// Calfa işletme araçlarının hesapları (yan etkisiz). Panel, müşteri sayfası ve testler aynı kodu kullanır.
(function (g) {
  const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
  const r2 = (n) => Math.round(n * 100) / 100;
  const total = (lines) => r2((lines || []).reduce((a, l) => a + num(l.qty) * num(l.price), 0));
  const cost = (lines) => r2((lines || []).reduce((a, l) => a + num(l.qty) * num(l.cost), 0));
  const margin = (price, c) => price > 0 ? (price - c) / price : null;
  // Hedef katkı marjı için fiyat: maliyet / (1 - marj). Maliyete marj eklemek aynı sonucu vermez.
  const targetPrice = (c, m) => m >= 1 || m < 0 ? null : r2(c / (1 - m));

  const key = (l) => (l.code || l.item || '').trim().toLocaleLowerCase('tr-TR');
  function optionDiff(a, b) {
    const A = new Map((a?.lines || []).map((l) => [key(l), l])), B = new Map((b?.lines || []).map((l) => [key(l), l]));
    const added = [], removed = [], changed = [];
    for (const [k, l] of B) { const o = A.get(k); if (!o) added.push(l); else for (const f of ['qty', 'price', 'cost', 'unit', 'item']) if (String(o[f] ?? '') !== String(l[f] ?? '') && !(f !== 'unit' && f !== 'item' && num(o[f]) === num(l[f]))) changed.push({ item: l.item || l.code, field: f, from: o[f], to: l[f] }); }
    for (const [k, l] of A) if (!B.has(k)) removed.push(l);
    return { added, removed, changed, totalFrom: total(a?.lines), totalTo: total(b?.lines), costFrom: cost(a?.lines), costTo: cost(b?.lines), daysFrom: a?.days ?? null, daysTo: b?.days ?? null };
  }
  // Değişikliğin fiyata yansıyıp yansımadığını söyler (PDF'teki örnek uyarı).
  function changeWarning(d, m) {
    const dc = r2(d.costTo - d.costFrom); if (Math.abs(dc) < 0.01) return null;
    const keep = margin(d.totalFrom, d.costTo), now = margin(d.totalTo, d.costTo), tp = targetPrice(d.costTo, m);
    const pctS = (x) => '%' + (x * 100).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const tl = (x) => Math.round(x).toLocaleString('tr-TR') + ' TL';
    const need = tp == null ? null : r2(tp - d.totalFrom);
    let t = `Değişiklik ${tl(Math.abs(dc))} ${dc > 0 ? 'ek maliyet getiriyor' : 'maliyeti düşürüyor'}.`;
    if (dc > 0 && keep != null) t += ` Eski fiyatı korursan katkı marjın ${pctS(keep)} olur.`;
    if (dc > 0 && need != null && need > 0) t += ` ${pctS(m)} hedefini korumak için fiyatı ${tl(need)} artırman gerekiyor.`;
    if (now != null && d.totalTo !== d.totalFrom) t += ` Yeni teklifte marj ${pctS(now)}.`;
    return { text: t, extraCost: dc, keepMargin: keep, newMargin: now, targetPrice: tp, under: now != null && now < m - 0.0005 };
  }

  // Teklif öncesi sorulacak eksik bilgiler. Kurallar araştırmadaki şikâyet örneklerinden.
  function missingQuestions(sector, note, known) {
    const t = String(note || '').toLocaleLowerCase('tr-TR'); const k = known || {}; const out = [];
    const has = (re) => re.test(t);
    const dims = /\d+\s*(cm|m|mt|metre|x|×)/.test(t);
    if (sector === 'perde') {
      if (!dims && !k.width) out.push({ id: 'en', q: 'Pencerenin (ya da kornişin) eni ve yüksekliği kaç cm? Yaklaşık da olur; kesin ölçüyü keşifte alırız.' });
      out.push({ id: 'kumas-eni', q: 'Ölçü, kumaşın eni mi yoksa mekanizma dahil toplam en mi? Teklifte ikisini ayrı yazacağız.' });
      if (!has(/tül|stor|fon|zebra|jaluzi|güneşlik/)) out.push({ id: 'tur', q: 'Tül, stor, zebra ya da fon perdeden hangisini istiyorsun?' });
      if (!has(/montaj|takma|kurulum/)) out.push({ id: 'montaj', q: 'Montajı biz mi yapalım? Hangi gün uygun?' });
      if (has(/renk|krem|beyaz|gri|bej|foto/)) out.push({ id: 'numune', q: 'Beğendiğin rengin ürün kodunu numune fotoğrafıyla göndereceğiz; onaylar mısın?' });
    } else if (sector === 'mobilya') {
      if (!dims) out.push({ id: 'olcu', q: 'Mobilyanın konacağı alanın eni, derinliği ve yüksekliği kaç cm?' });
      out.push({ id: 'model', q: 'Seçtiğin model kodunu ve kumaş/renk kodunu numune fotoğrafıyla onaylar mısın?' });
      out.push({ id: 'kat', q: 'Teslimat adresi kaçıncı kat? Asansör var mı, varsa iç ölçüsü nedir?' });
      if (!has(/montaj|kurulum/)) out.push({ id: 'montaj', q: 'Kurulumu bizim ekibimiz mi yapsın?' });
    } else if (sector === 'tadilat') {
      if (!dims && !has(/m2|metrekare/)) out.push({ id: 'alan', q: 'İş yapılacak alan yaklaşık kaç metrekare?' });
      out.push({ id: 'kesif', q: 'Keşif için hangi gün ve saat aralığı uygun?' });
      if (!has(/malzeme/)) out.push({ id: 'malzeme', q: 'Malzemeyi biz mi alalım, sen mi temin edeceksin?' });
    } else {
      if (!dims) out.push({ id: 'olcu', q: 'Ölçü ya da miktar bilgisi verebilir misin?' });
    }
    if (!has(/ilçe|mahalle|semt/) && !k.district) out.push({ id: 'ilce', q: 'Hangi ilçedesin? Teslimat ve montaj ücretini buna göre yazacağız.' });
    if (!has(/kat|asansör/) && sector !== 'mobilya') out.push({ id: 'kat', q: 'Kaçıncı kat, asansör var mı? Taşıma ücreti çıkacaksa fiyat vermeden söyleyelim.' });
    return out;
  }

  // Teslimat provası: ambalaj ölçüsü ile kapı, asansör ve merdiven. "Kesin sığar" denmez.
  function deliveryFit(pkg, a) {
    const L = num(pkg?.l), W = num(pkg?.w), H = num(pkg?.h); const rs = []; let worst = 0; // 0 geçer, 1 belirsiz, 2 geçmez
    const set = (lvl, t) => { worst = Math.max(worst, lvl); rs.push({ lvl, t }); };
    if (!L || !W || !H) return { status: 'belirsiz', reasons: [{ lvl: 1, t: 'Ambalaj ölçüsü eksik.' }] };
    const dims = [L, W, H].sort((x, y) => x - y); const [s1, s2] = dims;
    const door = num(a?.door_w), doorH = num(a?.door_h);
    if (!door) set(1, 'Kapı eni girilmedi.'); else if (s1 + 2 > door) set(2, `En dar ambalaj yüzü (${s1} cm) kapı enine (${door} cm) sığmıyor.`); else if (s1 + 6 > door) set(1, `Kapıda pay çok az (${r2(door - s1)} cm). Kapı kasası sökülebilir mi sor.`); else set(0, 'Kapıdan geçmesi beklenir.');
    if (doorH && s2 + 2 > doorH && s1 + 2 > door) set(2, 'Ambalaj kapıdan dik ya da yatık geçmiyor.');
    const floor = num(a?.floor);
    if (floor > 0) {
      if (a?.elevator === 'var') {
        const ew = num(a?.elev_w), ed = num(a?.elev_d), eh = num(a?.elev_h);
        if (!ew || !ed || !eh) set(1, 'Asansör iç ölçüsü eksik.');
        else { const diag = Math.sqrt(ew * ew + ed * ed + eh * eh); const box = [ew, ed, eh].sort((x, y) => x - y);
          if (dims[0] <= box[0] && dims[1] <= box[1] && dims[2] <= box[2]) set(0, 'Asansöre düz sığması beklenir.');
          else if (dims[2] <= diag - 5 && dims[0] <= box[0] && dims[1] <= box[1]) set(1, 'Asansöre ancak eğik sığabilir; ekip yerinde dener.');
          else set(2, 'Asansöre sığmıyor; merdivenden ya da dış cepheden taşıma gerekir.'); }
      } else set(1, `${floor}. kata merdivenden taşıma: ek taşıma ücreti teklife eklenmeli.`);
      if (a?.elevator !== 'var' || worst === 2) {
        const sw = num(a?.stair_w);
        if (!sw) set(1, 'Merdiven genişliği girilmedi.'); else if (s1 + 4 > sw) set(2, `Merdiven (${sw} cm) en dar yüzden (${s1} cm) dar.`); else if (a?.turn === 'dar' && dims[2] > sw * 1.6) set(1, 'Dar merdiven dönüşünde uzun ambalaj takılabilir; fotoğraflı keşif öner.');
      }
    }
    if (a?.area === 'hayir') set(1, 'Montaj alanı hazır değil; teslim gününü teyit et.');
    return { status: ['gecer', 'belirsiz', 'gecmez'][worst], reasons: rs };
  }

  // Tedarikçi fiyat listesi karşılaştırması: yalnızca kod ve birim aynıysa eşleşir.
  function priceListDiff(oldRows, newRows) {
    const k = (r) => String(r.code || '').trim().toUpperCase();
    const O = new Map(oldRows.map((r) => [k(r), r])), out = { changed: [], same: [], unitChanged: [], added: [], removed: [] };
    for (const n of newRows) { const o = O.get(k(n)); if (!k(n)) continue;
      if (!o) out.added.push(n);
      else if (String(o.unit || '').trim().toLocaleLowerCase('tr-TR') !== String(n.unit || '').trim().toLocaleLowerCase('tr-TR')) out.unitChanged.push({ code: k(n), name: n.name || o.name, from: o.unit, to: n.unit, oldPrice: num(o.price), newPrice: num(n.price) });
      else if (num(o.price) !== num(n.price)) out.changed.push({ code: k(n), name: n.name || o.name, unit: n.unit, oldPrice: num(o.price), newPrice: num(n.price), pct: num(o.price) ? (num(n.price) - num(o.price)) / num(o.price) : null });
      else out.same.push(k(n)); }
    const N = new Set(newRows.map(k)); for (const o of oldRows) if (k(o) && !N.has(k(o))) out.removed.push(o);
    return out;
  }
  // Açık tekliflerden yeni maliyetle hedef marjın altına inenler.
  function affectedQuotes(quotes, changed, m) {
    const C = new Map(changed.map((c) => [c.code, c.newPrice])); const res = [];
    for (const qq of quotes) { const v = (qq.data?.versions || []).slice(-1)[0]; if (!v) continue;
      const oi = qq.data?.chosen?.v === v.v ? qq.data.chosen.option : 0; const o = v.options?.[oi]; if (!o) continue;
      const hit = (o.lines || []).filter((l) => C.has(String(l.code || '').trim().toUpperCase())); if (!hit.length) continue;
      const nl = o.lines.map((l) => C.has(String(l.code || '').trim().toUpperCase()) ? { ...l, cost: C.get(String(l.code).trim().toUpperCase()) } : l);
      const before = margin(total(o.lines), cost(o.lines)), after = margin(total(nl), cost(nl));
      res.push({ id: qq.id, title: qq.title, option: o.name, lines: hit.map((l) => l.code), before, after, under: after != null && after < m, extra: r2(cost(nl) - cost(o.lines)) }); }
    return res.sort((a, b) => (b.under - a.under) || (a.after - b.after));
  }

  // İş kârı: planlanan ve gerçekleşen, farkın nedeni.
  function jobResult(planned, actual) {
    const P = r2(planned.reduce((a, x) => a + num(x.planned), 0)), A = r2(actual.reduce((a, x) => a + num(x.actual), 0));
    const by = {}; for (const x of actual) { const d = num(x.actual) - num(x.planned); if (Math.abs(d) < 0.01) continue; const c = x.cause || 'belirsiz'; by[c] = r2((by[c] || 0) + d); }
    return { planned: P, actual: A, diff: r2(A - P), byCause: by };
  }

  // Çekim listesi: emlak odaları ve oto açıları.
  const ROOM_SHOTS = ['Girişten geniş kare', 'Karşı köşeden kare', 'Bir sonraki odaya geçiş', 'Pencere ve ışık (ikinci poz)'];
  const CAR_SHOTS = ['Ön sol köşe', 'Ön sağ köşe', 'Arka sol köşe', 'Arka sağ köşe', 'Sol yan', 'Sağ yan', 'Ön kabin', 'Arka koltuk', 'Gösterge (kilometre görünür)', 'Bagaj', 'Motor bölmesi', 'Lastik ve jant'];
  function shotList(mode, rooms, defects) {
    const out = [];
    if (mode === 'oto') CAR_SHOTS.forEach((s) => out.push({ id: 'car:' + s, room: 'Araç', shot: s }));
    else for (const r of rooms || []) { (ROOM_SHOTS).forEach((s) => out.push({ id: r + ':' + s, room: r, shot: s })); if (/banyo|mutfak|wc/i.test(r)) out.push({ id: r + ':tesisat', room: r, shot: 'Tesisat, zemin ve fayans yakın plan' }); if (/balkon|teras/i.test(r)) out.push({ id: r + ':baglanti', room: r, shot: 'Balkonun hangi odadan açıldığı' }); }
    for (const d of defects || []) out.push({ id: 'kusur:' + d, room: 'Beyan edilen kusur', shot: d + ' (yakın plan)' });
    out.push({ id: 'gizlilik', room: 'Gizlilik', shot: mode === 'oto' ? 'Plaka ve yüzler paylaşım kopyasında maskelendi' : 'Aynada yansıma, aile fotoğrafı, evrak görünmüyor' });
    return out;
  }
  function shotWarnings(mode, list, done, rooms) {
    const miss = list.filter((s) => !done[s.id]); const w = [];
    if (mode !== 'oto') { for (const r of rooms || []) { const m = miss.filter((s) => s.room === r).map((s) => s.shot); if (m.length) w.push(`${r}: ${m.slice(0, 2).join(', ').toLocaleLowerCase('tr-TR')} eksik.`); } }
    else { const m = miss.filter((s) => s.room === 'Araç'); if (m.length) w.push(`Eksik açı: ${m.map((s) => s.shot).join(', ')}.`); }
    const k = miss.filter((s) => s.room === 'Beyan edilen kusur'); if (k.length) w.push('Beyan edilen kusurların yakın planı eksik: ' + k.map((s) => s.shot).join(', ') + '.');
    return w;
  }
  // Gösterim notlarındaki itirazlar.
  const OBJ = [['fiyat', /fiyat|pahalı|bütçe|pazarlık|indirim/], ['plan', /plan|oda|balkon|metrekare|m2|dar|küçük|cephe|kat/], ['ulaşım', /ulaşım|metro|otobüs|yol|trafik|uzak|okul/], ['bina', /aidat|asansör|otopark|site|bina|yaş|deprem|iskan/], ['durum', /rutubet|nem|tadilat|boya|eski|kusur|çatlak|tesisat/], ['ışık', /ışık|karanlık|güneş|manzara/]];
  const objections = (text) => { const t = String(text || '').toLocaleLowerCase('tr-TR'); return OBJ.filter(([, re]) => re.test(t)).map(([k]) => k); };

  // Bayi tekrar siparişi: önceki siparişi güncel fiyat, stok ve koli katına göre yeniden çıkarır.
  function reorder(prev, prices, changes) {
    const P = new Map(prices.map((p) => [String(p.code), p])); const out = [];
    for (const l of prev || []) { const p = P.get(String(l.code)); const want = num(changes?.[l.code] ?? l.qty);
      if (!p) { out.push({ code: l.code, qty: 0, note: 'Listede yok; alternatif öner', flag: 'yok' }); continue; }
      const cq = num(p.case_qty) || 1; const q = Math.ceil(want / cq) * cq; const stockShort = p.stock != null && p.stock !== '' && num(p.stock) < q;
      out.push({ code: l.code, name: p.name, qty: q, price: num(p.price), oldPrice: num(l.price), case_qty: cq, rounded: q !== want, stockShort, line: r2(q * num(p.price)), flag: stockShort ? 'stok' : (num(l.price) && num(l.price) !== num(p.price) ? 'fiyat' : '') }); }
    return out;
  }

  // Takvim çakışması (davet, kiralama, randevu): hazırlık tamponu dahil.
  function conflicts(items, cand, bufMin) {
    const b = (bufMin || 0) * 60000; const s = +new Date(cand.starts_at), e = +new Date(cand.ends_at) + b;
    return items.filter((x) => x.id !== cand.id && x.resource === cand.resource && ['kesin', 'opsiyon'].includes(x.status) && +new Date(x.starts_at) < e && +new Date(x.ends_at) + b > s);
  }

  const LOST = { fiyat: 'Fiyat', teslim: 'Teslim günü', stok: 'Stok yok', guven: 'Güven', olcu: 'Uygunsuz ölçü', yanit: 'Yanıt gelmedi', bilinmiyor: 'Bilinmiyor' };
  const api = { num, r2, total, cost, margin, targetPrice, optionDiff, changeWarning, missingQuestions, deliveryFit, priceListDiff, affectedQuotes, jobResult, shotList, shotWarnings, objections, reorder, conflicts, LOST };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.CALFA_BIZ = api;
})(typeof window !== 'undefined' ? window : globalThis);
