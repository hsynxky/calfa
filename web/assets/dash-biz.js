// Demo dashboard: işletme araçlarının çalışan önizlemesi. Veriler örnektir ve yalnızca bu tarayıcıda tutulur; hiçbir şey gönderilmez.
(window.CALFA_DASH_EXT = window.CALFA_DASH_EXT || []).push((D) => {
  const B = window.CALFA_BIZ; if (!B) return;
  const { V, ACT, DS, dsave, reV, esc, tl0, cards, note, bd, tbl, toast, openM, closeM, mHead, showUndo, $ } = D;
  const tl = (n) => n == null || !isFinite(n) ? '-' : Math.round(n).toLocaleString('tr-TR') + ' TL';
  const pct = (x) => x == null ? '-' : '%' + (x * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const day = 864e5, now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const dt = (s) => new Date(s).toLocaleString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const dd = (s) => s ? new Date(s).toLocaleDateString('tr-TR') : '-';
  const vh = (h, p, right = '') => `<div class="vh"><div><h1>${h}</h1><p>${p}</p></div>${right}</div>`;
  const demoNote = '<p class="muted" style="margin-top:12px">Önizleme: örnek işletme verisi, müşteriye bir şey gönderilmez.</p>';
  const num = B.num;

  // ---------- örnek veri (ilk açılışta)
  const seed = () => ({
    q: [
      { id: 'T-104', c: 'Deniz Y.', sector: 'perde', note: 'Salon için tül ve stor istiyorum, fotoğraf ekledim. Renk krem.', st: 'gonderildi', m: 0.3, sent: 1, views: 3, chosen: null, next: 'Cuma ara', lastAt: now - 3 * day,
        v: [{ v: 1, opts: [{ name: 'A: keten tül + stor', days: 10, lines: [{ item: 'Keten tül', code: 'KT-01', qty: 12, price: 520, cost: 360 }, { item: 'Stor perde', code: 'ST-10', qty: 2, price: 2100, cost: 1450 }, { item: 'Montaj', code: 'MNT', qty: 1, price: 1360, cost: 950 }] }, { name: 'B: motorlu stor', days: 14, lines: [{ item: 'Keten tül', code: 'KT-01', qty: 12, price: 520, cost: 360 }, { item: 'Motorlu stor', code: 'ST-20', qty: 2, price: 3800, cost: 2750 }, { item: 'Montaj', code: 'MNT', qty: 1, price: 1360, cost: 950 }] }] }] },
      { id: 'T-103', c: 'Ali K.', sector: 'mobilya', note: 'Köşe koltuk, 3. kat', st: 'acik', m: 0.3, sent: 0, views: 0, chosen: null, next: '', lastAt: now - 6 * day,
        v: [{ v: 1, opts: [{ name: 'Köşe koltuk', days: 21, lines: [{ item: 'Köşe koltuk, kadife', code: 'KK-3', qty: 1, price: 22500, cost: 16200 }] }] }] },
      { id: 'T-101', c: 'Ece D.', sector: 'tadilat', note: 'Mutfak dolabı yenileme', st: 'kayip', lost: 'teslim', m: 0.3, sent: 1, views: 2, chosen: null, next: '', lastAt: now - 12 * day,
        v: [{ v: 1, opts: [{ name: 'Mutfak', days: 30, lines: [{ item: 'Dolap gövde', code: 'MD-1', qty: 6, price: 2400, cost: 1700 }] }] }] },
      { id: 'T-099', c: 'Mert A.', sector: 'perde', note: 'Yatak odası stor', st: 'kayip', lost: 'fiyat', m: 0.3, sent: 1, views: 1, chosen: null, next: '', lastAt: now - 20 * day, v: [{ v: 1, opts: [{ name: 'Stor', days: 7, lines: [{ item: 'Stor perde', code: 'ST-10', qty: 1, price: 2100, cost: 1450 }] }] }] },
    ],
    qs: 'T-104',
    prod: { qid: 'T-104', v: 1, sent: false, ok: false, printedV: null, dir: 'Sağdan toplanır', notes: 'Tül pilesi 1/2,5' },
    job: [{ k: 'Keten tül', planned: 4320, actual: 4770, cause: 'fire' }, { k: 'Stor perde', planned: 2900, actual: 2900, cause: '' }, { k: 'Montaj ekibi', planned: 950, actual: 1300, cause: 'ekis' }], jobRule: false,
    plOld: 'KT-01;Keten tül;m;360\nST-10;Stor perde;adet;1450\nST-20;Motorlu stor;adet;2750\nMNT;Montaj;iş;950',
    plNew: 'KT-01;Keten tül;m;410\nST-10;Stor perde;adet;1450\nST-20;Motorlu stor;adet;2600\nMNT;Montaj;saat;320',
    plApplied: false,
    del: { l: 230, w: 95, h: 88, door_w: 90, door_h: 200, floor: 3, elevator: 'var', elev_w: 110, elev_d: 140, elev_h: 210, stair_w: 110, turn: 'dar' },
    site: { tpl: 'perde', head: 'Odanız için perde fiyatı alın', color: '#14532d', region: 'Kadıköy, Ataşehir', on: true, qs: ['Ne istiyorsun?', 'Pencere sayısı', 'Ölçü durumu', 'İlçe', 'Odanın fotoğrafı'] },
    leads: [{ id: 'L1', n: 'Can B.', what: 'Tül', a: 'asansör yok 4. kat, cumartesi montaj olur mu', st: 'yeni', ref: null, at: now - 3600e3 }, { id: 'L2', n: 'Ece D.', what: 'Stor', a: 'Kaçıncı kat önemli mi? asansör var', st: 'arandi', ref: 'R1', at: now - 2 * day }, { id: 'L3', n: 'Selin T.', what: 'Fon perde', a: '3 pencere, ölçü bilmiyorum', st: 'yeni', ref: 'R1', at: now - 5 * day }],
    refs: [{ id: 'R1', t: 'Salon tül + stor', where: 'Kadıköy', cons: { site: true, sosyal: true, kisisel: false }, pub: true, won: 2 }, { id: 'R2', t: 'Çocuk odası zebra', where: 'Ataşehir', cons: { site: false, sosyal: false, kisisel: false }, pub: false, won: 0 }],
    sk: [{ id: 'S1', c: 'Deniz Hanım', until: iso(now + 12 * day), items: [{ n: 'Duvar boyası kum beji', code: 'B-11', price: 1200, hex: '#d8c7a6', off: false }, { n: 'Antrasit', code: 'B-22', price: 1250, hex: '#4a4f52', off: true }, { n: 'Adaçayı yeşili', code: 'B-31', price: 1240, hex: '#9aa88c', off: false }], req: 'numune: B-11' }, { id: 'S2', c: 'Ali Bey', until: iso(now + 5 * day), items: [{ n: 'Laminat meşe', code: 'L-04', price: 690, hex: '#b58b5a', off: false }], req: null }],
    room: { hex: '#d8c7a6' },
    em: { rooms: ['Salon', 'Mutfak', 'Banyo', 'Balkon'], done: { 'Salon:Girişten geniş kare': 1, 'Salon:Karşı köşeden kare': 1, 'Salon:Bir sonraki odaya geçiş': 1, 'Salon:Pencere ve ışık (ikinci poz)': 1, 'Mutfak:Girişten geniş kare': 1, 'Balkon:Girişten geniş kare': 1 },
      facts: [['Aidat', '1.500 TL', 'Yönetim'], ['Otopark', 'Açık otopark', ''], ['Isınma', 'Doğalgaz kombi', 'Mülk sahibi'], ['Tapu', 'Kat mülkiyeti', 'Tapu fotokopisi']],
      shows: [{ at: now - 3 * day, t: 'balkon küçük göründü, aidat yüksek' }, { at: now - 2 * day, t: 'balkon hangi odadan açılıyor, otopark kapalı mı' }, { at: now - day, t: 'fiyat pazarlık, balkon' }] },
    oto: { s: [{ k: 'İlan', at: now - 9 * day, km: 42000, eq: 'navigasyon, geri görüş', n: 13 }, { k: 'Teslim', at: now, km: 42180, eq: 'navigasyon, geri görüş', n: 9 }], defects: ['Arka tampon çizik'] },
    ks: { spaces: [{ n: 'Mutfak', items: [{ t: 'Tezgah sökümü', q: 1, u: 'iş', k: 'kapsam', ok: true }, { t: 'Dolap kapakları değişimi', q: 14, u: 'adet', k: 'kapsam', ok: true }, { t: 'Su tesisatı eski, kontrol et', q: 1, u: 'not', k: 'ic', ok: false }] }, { n: 'Banyo', items: [{ t: 'Fayans', q: 18, u: 'm²', k: 'kapsam', ok: false }, { t: 'Lavabo değişimi', q: 1, u: 'adet', k: 'kapsam', ok: true }] }], recalls: 1, sent: false },
    dv: { buf: 60, cap: 200, res: 'Bahçe salonu', bk: [{ id: 'B1', c: 'Örnek Aile', s: now + 2 * day, h: 4, st: 'opsiyon', opt: now + 20 * 3600e3, n: 150 }, { id: 'B2', c: 'Örnek Çift', s: now + 2 * day + 4.5 * 3600e3, h: 3.5, st: 'kesin', n: 80 }, { id: 'B3', c: 'Kurumsal yemek', s: now + 6 * day, h: 5, st: 'kesin', n: 210 }],
      pk: [{ n: 'Sadece mekân', p: 40000, pp: false, inc: 'Salon, masa, sandalye' }, { n: 'Mekân + menü', p: 900, pp: true, inc: 'Salon, akşam yemeği, servis' }], people: 150 },
    kr: { sets: [{ id: 'K1', n: 'Kına seti', parts: ['Masa örtüsü ×20', 'Mumluk ×12', 'Arka fon', 'Kına tepsisi'], out: { at: now - 2 * day, items: ['Masa örtüsü ×20', 'Mumluk ×12', 'Arka fon', 'Kına tepsisi'] }, back: null, who: 'Örnek Aile' }] },
    bs: { wait: [{ n: 'Örnek Kişi 1', want: 'Hafta sonu sabah' }, { n: 'Örnek Kişi 2', want: 'Pazar öğleden sonra' }], slots: [{ id: 'O1', at: now + day + 10 * 3600e3, st: 'iptal' }, { id: 'O2', at: now - 2 * day, st: 'alindi', who: 'Örnek Kişi 3', came: true }], offers: 1, taken: 1, came: 1 },
    bk: [{ id: 'C1', m: 'Örnek kombi X200', c: 'Örnek Müşteri', inst: '2025-12-20', iv: 12, next: '2026-12-20', log: [] }, { id: 'C2', m: 'Örnek klima K9', c: 'Örnek Ofis', inst: '2026-08-01', iv: 6, next: '2027-02-01', log: [] }, { id: 'C3', m: 'Su arıtma R5', c: 'Örnek Ev', inst: '2026-06-10', iv: 6, next: '2026-12-10', log: [] }],
    by: { prices: [{ code: 'K-10', name: 'Koli bandı', price: 45, case_qty: 12, stock: 240 }, { code: 'K-20', name: 'Streç film', price: 108, case_qty: 6, stock: 4 }, { code: 'K-30', name: 'Kraft kâğıt', price: 260, case_qty: 5, stock: 80 }],
      dealers: [{ n: 'Örnek Bayi A', disc: 10, last: now - 5 * day }, { n: 'Örnek Bayi B', disc: 15, last: now - 41 * day }],
      orders: [{ id: 'SP-31', d: 'Örnek Bayi A', at: now - 3600e3, lines: [{ code: 'K-10', qty: 24 }, { code: 'K-30', qty: 10 }], st: 'yeni', re: true }],
      prev: [{ code: 'K-10', qty: 20, price: 40 }, { code: 'K-20', qty: 6, price: 108 }, { code: 'K-99', qty: 2, price: 30 }] },
  });
  DS.bz = DS.bz && DS.bz.ver === 2 ? DS.bz : { ...seed(), ver: 2 };
  const S = DS.bz; const save = () => dsave();
  ACT.bzReset = () => { DS.bz = { ...seed(), ver: 2 }; dsave(); location.reload(); };
  const resetBtn = '<button class="btn sm" type="button" data-act="bzReset">Örneği sıfırla</button>';

  // ---------- Calfa Teklif
  const QST = { acik: ['info', 'Taslak'], gonderildi: ['wait', 'Gönderildi'], secildi: ['ok', 'Müşteri seçti'], onaylandi: ['ok', 'Üretim onaylı'], kayip: ['bad', 'Kaybedildi'] };
  const curQ = () => S.q.find((q) => q.id === S.qs) || S.q[0];
  const lastV = (q) => q.v[q.v.length - 1];
  const optT = (o) => ({ t: B.total(o.lines), c: B.cost(o.lines) });
  V.teklif = () => {
    const q = curQ(), v = lastV(q), prev = q.v.length > 1 ? q.v[q.v.length - 2] : null;
    const mq = B.missingQuestions(q.sector, q.note, {});
    const asked = q.asked || {};
    return vh('Calfa Teklif', 'Eksik bilgiyi sor, seçenekleri fiyatlandır, müşteriye karekodlu bağlantı gönder.', resetBtn) +
    cards([['Açık teklif', S.q.filter((x) => !['kayip'].includes(x.st)).length, 'Taslak ve gönderilen'], ['Bu ay gönderilen', S.q.filter((x) => x.sent).length, 'Bağlantı ile'], ['Seçilen', S.q.filter((x) => x.chosen).length, 'Müşteri bağlantıdan seçti'], ['Hedef marj', pct(q.m), 'Bu teklif için']]) +
    tbl(['Teklif', 'Müşteri', 'Durum', '>Tutar', 'Sonraki adım'], S.q.map((x) => { const o = lastV(x).opts[x.chosen ?? 0]; return `<tr class="click${x.id === q.id ? ' sel' : ''}" data-act="bzQ" data-id="${x.id}"><td class="mono">${x.id}</td><td>${esc(x.c)}</td><td>${bd(...QST[x.st])}</td><td class="r">${tl(B.total(o.lines))}</td><td>${esc(x.next || '-')}</td></tr>`; })) +
    `<div class="two" style="margin-top:14px"><div class="box" style="margin:0"><div class="box-h"><h2>${q.id} · ${esc(q.c)} · v${v.v}${q.sent >= v.v ? ' (gönderildi)' : ' (taslak)'}</h2></div>
      ${v.opts.map((o, oi) => { const t = optT(o); const tp = B.targetPrice(t.c, q.m); return `<h3 style="margin:10px 0 6px">${esc(o.name)} · ${o.days} gün ${q.chosen === oi ? bd('ok', 'Müşteri seçti') : ''}</h3>
      <div class="tbl-wrap"><table><thead><tr><th>Kalem</th><th class="r">Miktar</th><th class="r">Fiyat</th><th class="r">Maliyet</th><th class="r">Tutar</th></tr></thead><tbody>${o.lines.map((l, li) => `<tr><td>${esc(l.item)}</td><td class="r">${l.qty}</td><td class="r"><input class="num-in" style="width:90px" data-bzi="qp" data-o="${oi}" data-l="${li}" value="${l.price}" inputmode="decimal" aria-label="${esc(l.item)} fiyat"></td><td class="r"><input class="num-in" style="width:90px" data-bzi="qc" data-o="${oi}" data-l="${li}" value="${l.cost}" inputmode="decimal" aria-label="${esc(l.item)} maliyet"></td><td class="r">${tl(l.qty * l.price)}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted" style="margin-top:6px">Toplam <b style="color:var(--ink)">${tl(t.t)}</b> · maliyet ${tl(t.c)} · marj <b style="color:var(--ink)">${pct(B.margin(t.t, t.c))}</b>${tp && tp - t.t >= 1 ? ` · <button class="btn sm" type="button" data-act="bzTp" data-o="${oi}">Hedef fiyata çek (${tl(tp)})</button>` : ''}</p>`; }).join('')}
      ${(() => { if (!prev) return ''; const d = B.optionDiff(prev.opts[0], v.opts[0]); const w = B.changeWarning(d, q.m); return w ? note('Değişiklik uyarısı', esc(w.text)) : ''; })()}
      <div class="acts" style="margin-top:14px"><button class="btn" type="button" data-act="bzQNew">Yeni sürüm (değişiklik)</button><button class="btn pri" type="button" data-act="bzQSend">v${v.v} sürümünü müşteriye gönder</button><button class="btn" type="button" data-act="bzQView">Müşteri gibi aç</button></div></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Netleştir</h2></div><p class="muted">Müşteri notu: "${esc(q.note)}"</p>
      <ul class="kv-list" style="margin-top:8px">${mq.map((x) => `<li><label class="chk" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-bzi="ask" data-k="${x.id}"${asked[x.id] ? ' checked' : ''}> <span>${esc(x.q)}</span></label></li>`).join('')}</ul>
      <p class="muted" style="margin-top:8px">İşaretlediğin sorular teklif sayfasında müşteriye sorulur.</p>
      <label style="display:grid;gap:6px;margin-top:12px;font-weight:600;font-size:14px;color:var(--muted)">Hedef marj (%)<input data-bzi="qm" value="${Math.round(q.m * 100)}" inputmode="decimal" style="width:90px"></label>
      <label style="display:grid;gap:6px;margin-top:12px;font-weight:600;font-size:14px;color:var(--muted)">Sonraki adım<input data-bzi="qn" value="${esc(q.next || '')}" placeholder="Ör. Cuma ara"></label>
      <p class="muted" style="margin-top:10px">Bağlantı ${q.views} kez açıldı.</p></div></div>` + demoNote;
  };
  ACT.bzQ = (b) => { S.qs = b.dataset.id; save(); reV(); };
  ACT.bzTp = (b) => { const q = curQ(), o = lastV(q).opts[+b.dataset.o], t = optT(o), tp = B.targetPrice(t.c, q.m); const k = tp / t.t; o.lines.forEach((l) => { l.price = Math.round(l.price * k); }); save(); reV(); toast('Fiyatlar hedef marja göre güncellendi'); };
  ACT.bzQNew = () => { const q = curQ(), v = lastV(q); const nv = JSON.parse(JSON.stringify(v)); nv.v = v.v + 1; const l = nv.opts[0].lines[0]; l.cost = Math.round(l.cost * 1.15); l.item += ' (müşteri kumaşı değiştirdi)'; q.v.push(nv); save(); reV(); toast(`v${nv.v} taslağı açıldı: ilk kalemin maliyeti arttı`); };
  ACT.bzQSend = () => { const q = curQ(); q.sent = lastV(q).v; q.st = q.chosen != null ? q.st : 'gonderildi'; q.lastAt = Date.now(); save(); reV(); toast('Bağlantı hazır: karekod ve WhatsApp paylaşımı (önizleme)'); };
  ACT.bzQView = () => { const q = curQ(), v = q.v.find((x) => x.v === q.sent) || lastV(q);
    openM(`${mHead('Müşterinin gördüğü teklif · v' + v.v)}<div class="m-body">${v.opts.map((o, i) => `<div class="box" style="margin-bottom:10px"><b>${esc(o.name)}</b> · ${o.days} gün<ul class="kv-list" style="margin-top:6px">${o.lines.map((l) => `<li>${esc(l.item)} × ${l.qty}: ${tl(l.qty * l.price)}</li>`).join('')}</ul><p style="margin-top:6px"><b>${tl(B.total(o.lines))}</b></p><button class="btn pri sm" type="button" data-act="bzQPick" data-o="${i}" style="margin-top:8px">Bu seçeneği seç</button></div>`).join('')}<p class="muted">Maliyet ve marj müşteriye görünmez.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Kapat</button></div>`); q.views++; save(); };
  ACT.bzQPick = (b) => { const q = curQ(); q.chosen = +b.dataset.o; q.st = 'secildi'; S.prod.qid = q.id; S.prod.v = q.sent || lastV(q).v; S.prod.sent = false; S.prod.ok = false; save(); closeM(); reV(); toast('Müşteri seçti. Üretim Onayı hazır.'); };

  // ---------- Üretim Onayı
  V.uretim = () => { const p = S.prod, q = S.q.find((x) => x.id === p.qid), cur = lastV(q).v, o = q.v.find((x) => x.v === p.v)?.opts[q.chosen ?? 0];
    const stale = p.printedV != null && p.printedV !== cur;
    return vh('Üretim Onayı', 'Müşterinin seçtiği sürümden üretim özeti; müşteri onaylamadan iş emri çıkmaz.', resetBtn) +
    `<div class="two"><div class="box" style="margin:0"><div class="box-h"><h2>${q.id} · ${esc(q.c)} · v${p.v}</h2>${p.ok ? bd('ok', 'Müşteri onayladı') : p.sent ? bd('wait', 'Onay bekleniyor') : bd('info', 'Taslak')}</div>
      ${o ? `<ul class="kv-list">${o.lines.map((l) => `<li>${esc(l.item)} × ${l.qty}</li>`).join('')}</ul>` : '<p class="muted">Müşteri henüz seçmedi. Calfa Teklif\'ten "Müşteri gibi aç" ile bir seçenek seç.</p>'}
      <div class="f2" style="margin-top:12px"><label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted)">Yön ve montaj<input data-bzi="pd" value="${esc(p.dir)}"></label><label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted)">Müşteriye görünen not<input data-bzi="pn" value="${esc(p.notes)}"></label></div>
      <div class="acts" style="margin-top:14px"><button class="btn" type="button" data-act="bzPSend"${!o || p.sent ? ' disabled' : ''}>Onaya gönder</button><button class="btn" type="button" data-act="bzPOk"${!p.sent || p.ok ? ' disabled' : ''}>Müşteri onaylasın (önizleme)</button><button class="btn pri" type="button" data-act="bzPPrint"${!p.ok || p.v !== cur ? ' disabled' : ''}>İş emrini yazdır</button></div>
      ${p.ok && p.v !== cur ? note('Sürüm uyuşmuyor', `Onaylanan v${p.v}, teklifin son sürümü v${cur}. İş emri yazdırılmaz; yeni sürümü onaya gönder.`) : ''}</div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Atölyedeki çıktı</h2></div>${p.printedV ? `<p>Yazdırılan iş emri: <b>v${p.printedV}</b></p>${stale ? note('Karekod okutuldu', `Bu çıktı v${p.printedV}, güncel sürüm v${cur}. Atölyeye yeni çıktı ver.`) : note('Karekod okutuldu', 'Çıktı güncel sürüm.')}` : '<p class="muted">Henüz iş emri yazdırılmadı.</p>'}
      <p class="muted" style="margin-top:10px">Çıktıdaki karekod okutulunca çıktının güncel olup olmadığı görünür.</p></div></div>` + demoNote; };
  ACT.bzPSend = () => { S.prod.sent = true; save(); reV(); toast('Onay bağlantısı hazır (önizleme)'); };
  ACT.bzPOk = () => { S.prod.ok = true; const q = S.q.find((x) => x.id === S.prod.qid); q.st = 'onaylandi'; save(); reV(); toast('Müşteri onayladı'); };
  ACT.bzPPrint = () => { S.prod.printedV = S.prod.v; save(); reV(); toast('İş emri yazdırıldı (önizleme)'); };

  // ---------- İş Kârı
  const CAUSE = { '': 'Fark yok', fire: 'Fire', olcu: 'Ölçü hatası', ekis: 'Ek iş', fiyat: 'Fiyat artışı', belirsiz: 'Belirsiz' };
  V.iskari = () => { const r = B.jobResult(S.job, S.job); const price = 13000;
    return vh('İş Kârı', 'T-104 bitti: planlanan ve gerçekleşen maliyet, farkın nedeni.', resetBtn) +
    cards([['Teklif tutarı', tl(price), 'Müşterinin ödediği'], ['Planlanan maliyet', tl(r.planned), 'Marj ' + pct(B.margin(price, r.planned))], ['Gerçekleşen', tl(r.actual), 'Marj ' + pct(B.margin(price, r.actual)), r.diff > 0], ['Fark', tl(r.diff), r.diff > 0 ? 'Planın üstünde' : 'Planın altında', r.diff > 0]]) +
    tbl(['Kalem', '>Plan', '>Gerçek', 'Neden'], S.job.map((x, i) => `<tr><td>${esc(x.k)}</td><td class="r">${tl(x.planned)}</td><td class="r"><input class="num-in" style="width:100px" data-bzi="ja" data-i="${i}" value="${x.actual}" inputmode="decimal" aria-label="${esc(x.k)} gerçek"></td><td><select data-bzi="jc" data-i="${i}" aria-label="Neden">${Object.entries(CAUSE).map(([k, v]) => `<option value="${k}"${k === x.cause ? ' selected' : ''}>${v}</option>`).join('')}</select></td></tr>`)) +
    (Object.keys(r.byCause).length ? note('Calfa notu', Object.entries(r.byCause).map(([c, v]) => `${CAUSE[c] || c}: ${tl(v)}`).join(' · ') + (r.byCause.fire ? '. Keten tülde fire payı kuralı eklemeni öneririm.' : '')) : '') +
    `<div class="acts" style="margin-top:12px">${S.jobRule ? bd('ok', 'Kural eklendi: keten tülde %8 fire payı') : '<button class="btn pri" type="button" data-act="bzRule">Fiyat listesine kural ekle</button>'}</div>` + demoNote; };
  ACT.bzRule = () => { S.jobRule = true; save(); reV(); toast('Sonraki tekliflerde keten tüle %8 fire eklenecek'); };

  // ---------- Kaçan Satışlar
  V.kacan = () => { const fl = S.q.filter((q) => q.st !== 'kayip' && q.st !== 'onaylandi').map((q) => { const f = []; if (!q.next) f.push('Sonraki adım yok'); if (!q.sent) f.push('Gönderilmedi'); else if (!q.views) f.push('Açılmadı'); else if (q.chosen == null && now - q.lastAt > 3 * day) f.push('3 gündür karar yok'); return { q, f }; }).filter((x) => x.f.length);
    const lost = S.q.filter((q) => q.st === 'kayip'); const by = {}; lost.forEach((q) => { by[q.lost] = (by[q.lost] || 0) + 1; });
    return vh('Kaçan Satışlar', 'Takipsiz kalan teklifler ve kaybetme nedenleri.', resetBtn) +
    tbl(['Teklif', 'Müşteri', 'Uyarı', ''], fl.map(({ q, f }) => `<tr><td class="mono">${q.id}</td><td>${esc(q.c)}</td><td>${f.map((x) => bd('wait', x)).join(' ')}</td><td><button class="btn sm" type="button" data-act="bzRemind" data-id="${q.id}">Hatırlatma taslağı</button></td></tr>`)) +
    `<div class="box" style="margin-top:14px"><div class="box-h"><h2>Kaybetme nedenleri</h2></div>${Object.entries(by).map(([k, n]) => `<p>${esc(B.LOST[k] || k)}: <b>${n}</b></p>`).join('') || '<p class="muted">Kayıp yok.</p>'}<div class="acts" style="margin-top:10px">${lost.map((q) => `<button class="btn sm" type="button" data-act="bzReopen" data-id="${q.id}">${q.id} teklifini yeniden aç</button>`).join('')}</div></div>` + demoNote; };
  ACT.bzRemind = (b) => { const q = S.q.find((x) => x.id === b.dataset.id); openM(`${mHead('Hatırlatma, ' + q.id)}<div class="m-body"><label>Mesaj<textarea rows="4">Merhaba ${esc(q.c.split(' ')[0])}, gönderdiğimiz teklifle ilgili sorunuz var mı? Seçenekler arasındaki farkı telefonda anlatabilirim.</textarea></label><p class="muted">Mesajı WhatsApp'tan sen gönderirsin.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Kapat</button><button class="btn pri" type="button" data-act="bzRemOk" data-id="${q.id}">Gönderdim, sonraki adımı yaz</button></div>`, 'sm'); };
  ACT.bzRemOk = (b) => { const q = S.q.find((x) => x.id === b.dataset.id); q.next = 'Hatırlatma gönderildi, 2 gün sonra ara'; q.lastAt = Date.now(); save(); closeM(); reV(); };
  ACT.bzReopen = (b) => { const q = S.q.find((x) => x.id === b.dataset.id); q.st = 'acik'; q.next = 'Yeniden teklif'; delete q.lost; save(); reV(); toast(q.id + ' yeniden açıldı'); };

  // ---------- Tedarikçi Fiyatları
  const parse = (t) => t.split('\n').map((l) => l.split(';')).filter((c) => c[0]).map((c) => ({ code: c[0].trim(), name: (c[1] || '').trim(), unit: (c[2] || '').trim(), price: num(c[3]) }));
  V.tedarik = () => { const d = B.priceListDiff(parse(S.plOld), parse(S.plNew)); const ch = d.changed.map((c) => ({ code: c.code, newPrice: c.newPrice }));
    const quotes = S.q.filter((q) => q.st !== 'kayip').map((q) => ({ id: q.id, title: q.c, data: { versions: q.v.map((v) => ({ v: v.v, options: v.opts })), chosen: q.chosen != null ? { v: lastV(q).v, option: q.chosen } : null } }));
    const aff = B.affectedQuotes(quotes, ch, 0.3);
    return vh('Tedarikçi Fiyatları', 'Yeni listeyi eskisiyle karşılaştır, etkilenen açık teklifleri gör. Satır: kod; ad; birim; maliyet.', resetBtn) +
    `<div class="f2"><label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted)">Eski liste<textarea rows="5" data-bzi="plo">${esc(S.plOld)}</textarea></label><label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted)">Yeni liste<textarea rows="5" data-bzi="pln">${esc(S.plNew)}</textarea></label></div>
    <div style="margin-top:14px">${tbl(['Kod', 'Kalem', '>Eski', '>Yeni', '>Değişim'], d.changed.map((c) => `<tr><td class="mono">${esc(c.code)}</td><td>${esc(c.name)}</td><td class="r">${tl(c.oldPrice)}</td><td class="r">${tl(c.newPrice)}</td><td class="r">${bd(c.pct > 0 ? 'bad' : 'ok', pct(c.pct))}</td></tr>`))}</div>
    ${d.unitChanged.length ? note('Birimi değişen kalem', d.unitChanged.map((u) => `${esc(u.code)} ${esc(u.name)}: ${esc(u.from)} → ${esc(u.to)}. Otomatik eşleştirilmedi, kontrol et.`).join('<br>')) : ''}
    <div class="box" style="margin-top:14px"><div class="box-h"><h2>Etkilenen açık teklifler</h2></div>${aff.length ? aff.map((a) => `<p><b>${a.id}</b> ${esc(a.title)} · ${esc(a.option)}: marj ${pct(a.before)} → <b>${pct(a.after)}</b> ${a.under ? bd('bad', 'Hedefin altında') : ''}</p>`).join('') : '<p class="muted">Etkilenen teklif yok.</p>'}
    <div class="acts" style="margin-top:10px">${S.plApplied ? bd('ok', 'Yeni maliyetler fiyat listesine uygulandı') : '<button class="btn pri" type="button" data-act="bzPlApply">Yeni maliyetleri fiyat listesine uygula</button>'}</div></div>` + demoNote; };
  ACT.bzPlApply = () => { S.plApplied = true; save(); reV(); toast('Fiyat listesi güncellendi; açık tekliflerin fiyatı değişmedi'); };

  // ---------- Teslimat Provası
  const FITL = { gecer: ['ok', 'Geçer'], belirsiz: ['wait', 'Belirsiz'], gecmez: ['bad', 'Geçmez'] };
  V.teslimat = () => { const d = S.del, r = B.deliveryFit({ l: d.l, w: d.w, h: d.h }, d);
    const f = (k, l) => `<label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted)">${l}<input data-bzi="dl" data-k="${k}" value="${d[k] ?? ''}" inputmode="numeric"></label>`;
    return vh('Teslimat Provası', 'Köşe koltuk (T-103): paket ölçüsü ile müşterinin kapı, asansör ve merdiven cevabı.', resetBtn) +
    `<div class="two"><div class="box" style="margin:0"><div class="box-h"><h2>Paket</h2></div><div class="f2">${f('l', 'Uzunluk (cm)')}${f('w', 'En (cm)')}${f('h', 'Yükseklik (cm)')}</div>
      <div class="box-h" style="margin-top:14px"><h2>Müşterinin cevabı</h2></div><div class="f2">${f('door_w', 'Kapı eni')}${f('floor', 'Kat')}${f('elev_w', 'Asansör eni')}${f('elev_d', 'Asansör derinliği')}${f('elev_h', 'Asansör yüksekliği')}${f('stair_w', 'Merdiven eni')}</div></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Sonuç</h2>${bd(...FITL[r.status])}</div><ul class="kv-list">${r.reasons.map((x) => `<li>${bd(['ok', 'wait', 'bad'][x.lvl], ['Uygun', 'Kontrol', 'Sorun'][x.lvl])} ${esc(x.t)}</li>`).join('')}</ul>
      <p class="muted" style="margin-top:10px">Calfa "kesin sığar" demez; sonuç belirsizse ekip yerinde dener.</p>
      ${r.status !== 'gecer' ? '<div class="acts" style="margin-top:10px"><button class="btn pri" type="button" data-act="bzTas">Teklife taşıma satırı ekle</button></div>' : ''}</div></div>` + demoNote; };
  ACT.bzTas = () => { const q = S.q.find((x) => x.id === 'T-103'); const v = lastV(q); if (!v.opts[0].lines.some((l) => l.code === 'TASIMA')) { const nv = JSON.parse(JSON.stringify(v)); nv.v++; nv.opts[0].lines.push({ item: 'Merdivenden taşıma', code: 'TASIMA', qty: 1, price: 1500, cost: 900 }); q.v.push(nv); save(); } toast('T-103 için yeni sürüme taşıma satırı eklendi'); };

  // ---------- Calfa Site + talepler
  V.site = () => { const s = S.site; const sug = S.leads.filter((l) => /kat|asansör/i.test(l.a)).length;
    return vh('Calfa Site', 'Tek sayfalık site, fotoğraflı talep formu ve gelen talepler.', resetBtn) +
    `<div class="two"><div class="box" style="margin:0"><div class="box-h"><h2>Ayarlar</h2>${s.on ? bd('ok', 'Yayında') : bd('info', 'Kapalı')}</div>
      <div class="f2"><label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted)">Şablon<select data-bzi="stp">${[['perde', 'Perde'], ['mobilya', 'Özel mobilya'], ['tadilat', 'Tadilat'], ['etkinlik', 'Etkinlik'], ['toptan', 'Toptan'], ['emlak', 'Emlak']].map(([k, n]) => `<option value="${k}"${k === s.tpl ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted)">Renk<input type="color" data-bzi="scol" value="${s.color}"></label></div>
      <label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted);margin-top:10px">Başlık<input data-bzi="shead" value="${esc(s.head)}"></label>
      <label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted);margin-top:10px">Bölge<input data-bzi="sreg" value="${esc(s.region)}"></label>
      <p class="muted" style="margin-top:10px">Formdaki sorular: ${s.qs.map(esc).join(', ')}</p>
      ${sug >= 2 && !s.qs.includes('Kaçıncı kat, asansör var mı?') ? note('Form öğreniyor', `Son ${S.leads.length} talebin ${sug}'sinde kat ve asansör ayrıca yazıldı. <button class="btn sm" type="button" data-act="bzSQ">Soruyu forma ekle</button>`) : ''}
      <div class="acts" style="margin-top:12px"><button class="btn" type="button" data-act="bzSOn">${s.on ? 'Yayından kaldır' : 'Yayınla'}</button></div></div>
      <div class="box" style="margin:0;border-top:6px solid ${s.color}"><p class="muted">Ziyaretçinin gördüğü</p><h2 style="margin:6px 0">${esc(s.head)}</h2><p class="muted">${esc(s.region)}</p><ul class="kv-list" style="margin-top:10px">${s.qs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p style="margin-top:10px"><span class="btn pri sm" style="background:${s.color};border-color:${s.color}">Fiyat al</span></p></div></div>
    <div class="box-h" style="margin-top:18px"><h2>Gelen talepler</h2></div>` + leadsTbl() + demoNote; };
  const LST = { yeni: ['wait', 'Yeni'], arandi: ['info', 'Arandı'], eksik: ['wait', 'Eksik bilgi soruldu'], teklif: ['ok', 'Teklife çevrildi'] };
  const leadsTbl = () => tbl(['Kişi', 'İstek', 'Not', 'Kaynak', 'Durum', ''], S.leads.map((l) => `<tr><td>${esc(l.n)}</td><td>${esc(l.what)}</td><td>${esc(l.a)}</td><td>${l.ref ? 'Referans: ' + esc(S.refs.find((r) => r.id === l.ref)?.t || '') : 'Site'}</td><td>${bd(...LST[l.st])}</td><td>${l.st === 'teklif' ? '' : `<button class="btn sm" type="button" data-act="bzLAsk" data-id="${l.id}">Eksik bilgiyi sor</button> <button class="btn sm pri" type="button" data-act="bzLQ" data-id="${l.id}">Teklife çevir</button>`}</td></tr>`));
  ACT.bzSQ = () => { S.site.qs.push('Kaçıncı kat, asansör var mı?'); save(); reV(); toast('Soru forma eklendi'); };
  ACT.bzSOn = () => { S.site.on = !S.site.on; save(); reV(); };
  ACT.bzLAsk = (b) => { const l = S.leads.find((x) => x.id === b.dataset.id); l.st = 'eksik'; save(); reV(); toast('Eksik bilgi mesajı kopyalandı: pencere eni ve montaj günü'); };
  ACT.bzLQ = (b) => { const l = S.leads.find((x) => x.id === b.dataset.id); l.st = 'teklif'; const id = 'T-' + (105 + S.q.length); S.q.unshift({ id, c: l.n, sector: 'perde', note: l.what + '. ' + l.a, st: 'acik', m: 0.3, sent: 0, views: 0, chosen: null, next: '', lastAt: Date.now(), v: [{ v: 1, opts: [{ name: l.what, days: 10, lines: [{ item: l.what, code: 'KT-01', qty: 10, price: 520, cost: 360 }] }] }] }); if (l.ref) { const r = S.refs.find((x) => x.id === l.ref); if (r) r.won++; } S.qs = id; save(); location.hash = 'teklif'; toast(id + ' teklifi açıldı'); };

  // ---------- Referans
  V.referans = () => vh('Referans Sayfası', 'Önce ve sonra fotoğrafları, müşterinin izin verdiği kanalda yayınlanır.', resetBtn) +
    `<div class="cards">${S.refs.map((r) => { const leads = S.leads.filter((l) => l.ref === r.id).length; return `<div class="card"><p class="l">${esc(r.where)}</p><p class="v" style="font-size:18px">${esc(r.t)}</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0"><div style="height:70px;border-radius:10px;background:linear-gradient(135deg,#cfc8bb,#a9a296);display:grid;place-items:center;font-size:12px;color:#fff">Önce</div><div style="height:70px;border-radius:10px;background:linear-gradient(135deg,#efe6d2,#d8c7a6);display:grid;place-items:center;font-size:12px">Sonra</div></div>
    ${['site', 'sosyal', 'kisisel'].map((k) => `<label class="chk" style="display:flex;gap:6px;font-size:14px"><input type="checkbox" data-bzi="rc" data-id="${r.id}" data-k="${k}"${r.cons[k] ? ' checked' : ''}> ${{ site: 'Sitede yayın izni', sosyal: 'Sosyal medya izni', kisisel: 'İsim ve semt görünsün' }[k]}</label>`).join('')}
    <p class="c" style="margin-top:8px">${leads} talep · ${r.won} satış</p><button class="btn sm${r.pub ? '' : ' pri'}" type="button" data-act="bzRPub" data-id="${r.id}" style="margin-top:8px">${r.pub ? 'Yayından kaldır' : 'Yayınla'}</button></div>`; }).join('')}</div>` + demoNote;
  ACT.bzRPub = (b) => { const r = S.refs.find((x) => x.id === b.dataset.id); if (!r.pub && !r.cons.site) return toast('Müşterinin site izni olmadan yayınlanmaz'); r.pub = !r.pub; save(); reV(); };

  // ---------- Mağaza Seçkisi + Evimde Gör
  V.secki = () => vh('Mağaza Seçkisi', 'Mağazada seçilen ürünler karekodla müşterinin telefonuna gider.', resetBtn + ' <button class="btn pri" type="button" data-act="bzSkNew">Yeni seçki</button>') +
    S.sk.map((s) => `<div class="box"><div class="box-h"><h2>${esc(s.c)}</h2>${s.req ? bd('ok', 'Talep: ' + esc(s.req)) : bd('info', 'Bekliyor')}</div>
    ${tbl(['', 'Ürün', 'Kod', '>Fiyat', 'Müşteri'], s.items.map((it, i) => `<tr><td><span style="display:inline-block;width:22px;height:22px;border-radius:6px;background:${it.hex};border:1px solid var(--line)"></span></td><td>${esc(it.n)}</td><td class="mono">${esc(it.code)}</td><td class="r">${tl(it.price)}</td><td>${it.off ? bd('bad', 'Çıkardı') : bd('ok', 'Listede')} <button class="btn sm" type="button" data-act="bzSkOff" data-s="${s.id}" data-i="${i}">${it.off ? 'Geri al' : 'Müşteri çıkarsın'}</button></td></tr>`))}
    <p class="muted" style="margin-top:8px">Fiyat ve stok ${dd(s.until)} tarihine kadar geçerli. Müşteri bağlantıyı eşine iletebilir.</p><div class="acts" style="margin-top:10px"><button class="btn" type="button" data-act="bzSkReq" data-s="${s.id}">Müşteri numune istesin (önizleme)</button><a class="btn" href="#evimde">Evimde Gör'ü dene</a></div></div>`).join('') + demoNote;
  ACT.bzSkOff = (b) => { const it = S.sk.find((x) => x.id === b.dataset.s).items[+b.dataset.i]; it.off = !it.off; save(); reV(); };
  ACT.bzSkReq = (b) => { const s = S.sk.find((x) => x.id === b.dataset.s); s.req = 'numune: ' + (s.items.find((i) => !i.off)?.code || ''); S.leads.unshift({ id: 'L' + Date.now(), n: s.c, what: 'Numune', a: 'Seçkiden numune isteği', st: 'yeni', ref: null, at: Date.now() }); save(); reV(); toast('Talep Gelen talepler listesine düştü'); };
  ACT.bzSkNew = () => { S.sk.unshift({ id: 'S' + Date.now(), c: 'Yeni müşteri', until: iso(Date.now() + 14 * day), items: [{ n: 'Kırık beyaz', code: 'B-01', price: 1150, hex: '#f1ede4', off: false }], req: null }); save(); reV(); };
  const roomSvg = (hex) => `<svg viewBox="0 0 320 200" style="width:100%;max-width:520px;border-radius:12px;display:block" role="img" aria-label="Örnek oda fotoğrafı, duvar seçilen renkte"><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".6" stop-color="#000" stop-opacity="0"/></linearGradient></defs><rect width="320" height="200" fill="#e9e4da"/><polygon points="40,20 280,20 280,140 40,140" fill="${hex}"/><polygon points="40,20 280,20 280,140 40,140" fill="url(#lg)"/><polygon points="0,200 40,140 280,140 320,200" fill="#b58b5a"/><rect x="190" y="40" width="60" height="70" fill="#cfe3ef" stroke="#fff" stroke-width="4"/><rect x="70" y="100" width="90" height="40" rx="6" fill="#6b5d4f"/><rect x="66" y="92" width="98" height="14" rx="6" fill="#7d6e5f"/></svg>`;
  V.evimde = () => { const items = S.sk.flatMap((s) => s.items.filter((i) => i.hex));
    return vh('Evimde Gör', 'Müşteri rengi kendi odasının fotoğrafında dener. Burada örnek oda kullanılıyor.', resetBtn) +
    `<div class="two"><div class="box" style="margin:0">${roomSvg(S.room.hex)}<p class="muted" style="margin-top:8px">Gerçekte müşteri kendi fotoğrafını yükler, duvarın köşelerine dokunur. Fotoğraf telefonundan çıkmaz.</p></div>
    <div class="box" style="margin:0"><div class="box-h"><h2>Seçkideki renkler</h2></div><div class="acts" style="flex-wrap:wrap">${items.map((i) => `<button class="btn sm" type="button" data-act="bzHex" data-hex="${i.hex}" aria-pressed="${i.hex === S.room.hex}"><span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${i.hex};margin-right:6px;vertical-align:-2px"></span>${esc(i.n)}</button>`).join('')}</div>
    ${note('Dürüst sınır', 'Evimde Gör bir renk ve yüzey denemesidir. Sanal mobilya yerleştirmez, ölçü vermez.')}</div></div>` + demoNote; };
  ACT.bzHex = (b) => { S.room.hex = b.dataset.hex; save(); reV(); };

  // ---------- Calfa Emlak
  V.emlak = () => { const e = S.em, list = B.shotList('emlak', e.rooms, []), w = B.shotWarnings('emlak', list, e.done, e.rooms);
    const obj = {}; e.shows.forEach((s) => B.objections(s.t).forEach((k) => { obj[k] = (obj[k] || 0) + 1; })); const balk = e.shows.filter((s) => /balkon/i.test(s.t)).length;
    return vh('Calfa Emlak', 'Örnek 3+1 Kadıköy: rehberli çekim, kaynaklı bilgiler, gösterim notları.', resetBtn) +
    cards([['Çekim', `${list.filter((s) => e.done[s.id]).length}/${list.length}`, 'kare'], ['Gösterim', e.shows.length, 'Son 7 gün'], ['Kaynaksız bilgi', e.facts.filter((f) => !f[2]).length, 'Doğrulanmalı', e.facts.some((f) => !f[2])], ['En sık konu', Object.entries(obj).sort((a, b) => b[1] - a[1])[0]?.[0] || '-', 'Gösterim notlarından']]) +
    (w.length ? note('Daireden çıkmadan', w.slice(0, 4).map(esc).join(' ')) : '') +
    `<div class="two" style="margin-top:14px"><div class="box" style="margin:0"><div class="box-h"><h2>Çekim listesi</h2></div><div style="display:grid;gap:4px">${list.map((s) => `<label class="chk" style="display:flex;gap:8px;font-size:14px"><input type="checkbox" data-bzi="emd" data-k="${esc(s.id)}"${e.done[s.id] ? ' checked' : ''}> <b>${esc(s.room)}</b> ${esc(s.shot)}</label>`).join('')}</div><p class="muted" style="margin-top:8px">Gerçek panelde kamera ızgara ve ışık uyarısıyla açılır; paylaşım kopyasında yüz ve evrak bulanıklaşır.</p></div>
    <div class="box" style="margin:0"><div class="box-h"><h2>Gösterim notları</h2></div>${e.shows.map((s) => `<p style="margin-bottom:6px"><span class="muted">${dd(s.at)}</span> ${esc(s.t)} ${B.objections(s.t).map((k) => bd('info', k)).join(' ')}</p>`).join('')}
    <label style="display:grid;gap:6px;font-size:14px;font-weight:600;color:var(--muted);margin-top:8px">Yeni gösterim notu<input id="em-n" placeholder="Ör. mutfak küçük, ulaşım iyi"></label><div class="acts" style="margin-top:8px"><button class="btn sm pri" type="button" data-act="bzEmShow">Kaydet</button></div>
    ${balk >= 2 && !e.done['Balkon:Balkonun hangi odadan açıldığı'] ? note('Çekim görevi', `Balkon ${balk} gösterimde soruldu. "Balkonun hangi odadan açıldığı" karesi çekim listesine görev olarak eklendi.`) : ''}</div></div>
    <div class="box" style="margin-top:14px"><div class="box-h"><h2>Bilgiler ve kaynakları</h2></div>${tbl(['Bilgi', 'Değer', 'Kaynak'], e.facts.map((f) => `<tr><td>${esc(f[0])}</td><td>${esc(f[1])}</td><td>${f[2] ? bd('ok', f[2]) : bd('wait', 'Kaynak yok')}</td></tr>`))}
    ${note('Mülk sahibine haftalık özet', `Bu hafta ${e.shows.length} gösterim yapıldı. En sık konuşulanlar: ${Object.entries(obj).map(([k, n]) => `${k} (${n})`).join(', ')}. Alıcıların adları paylaşılmaz.`)}</div>
    <p class="muted" style="margin-top:10px">Calfa ilan yayınlamaz. Sosyal medyada paylaşılan ilanlarda EİDS doğrulaması senin sorumluluğundadır.</p>` + demoNote; };
  ACT.bzEmShow = () => { const t = $('em-n').value.trim(); if (!t) return toast('Notu yaz'); S.em.shows.push({ at: Date.now(), t }); save(); reV(); toast('Gösterim kaydedildi, itirazlar sayıldı'); };

  // ---------- Calfa Oto
  V.oto = () => { const o = S.oto, list = B.shotList('oto', [], o.defects); const w = []; for (let k = 1; k < o.s.length; k++) { const a = o.s[k - 1], b = o.s[k]; if (b.km < a.km || b.km - a.km > 2000) w.push(`Kilometre ${a.km.toLocaleString('tr-TR')} → ${b.km.toLocaleString('tr-TR')}: doğrula`); if (a.eq.trim() !== b.eq.trim()) w.push('Donanım bilgisi farklı: doğrula'); }
    return vh('Calfa Oto', 'Örnek sedan: ilan çekimi ve teslim çekimi yan yana.', resetBtn) +
    tbl(['Oturum', 'Tarih', '>Kilometre', 'Donanım', '>Çekim'], o.s.map((s, i) => `<tr><td>${esc(s.k)}</td><td>${dd(s.at)}</td><td class="r"><input class="num-in" style="width:100px" data-bzi="okm" data-i="${i}" value="${s.km}" inputmode="numeric" aria-label="Kilometre"></td><td><input data-bzi="oeq" data-i="${i}" value="${esc(s.eq)}" aria-label="Donanım"></td><td class="r">${s.n}/${list.length}</td></tr>`)) +
    (w.length ? note('Uyarı', w.map(esc).join('<br>')) : note('Kontrol', 'Kilometre ve donanım tutarlı.')) +
    `<div class="box" style="margin-top:14px"><div class="box-h"><h2>Çekim açıları</h2></div><div class="cards">${list.map((s, i) => `<div class="card"><p class="l">${esc(s.room)}</p><p class="c" style="color:var(--ink)">${esc(s.shot)}</p><p class="c">${i < o.s[1].n ? 'İlan ✓ · Teslim ✓' : 'İlan ✓ · Teslim eksik'}</p></div>`).join('')}</div></div>
    <p class="muted" style="margin-top:10px">Plaka ve yüzler paylaşım kopyasında maskelenir. Calfa hasarı gizlemez, ekspertiz sonucu üretmez.</p>` + demoNote; };

  // ---------- Keşif Defteri
  V.kesif = () => { const k = S.ks; const scope = k.spaces.map((s) => `${s.n}: ${s.items.filter((i) => i.k === 'kapsam').map((i) => `${i.t} (${i.q} ${i.u})${i.ok ? '' : ' [doğrulanacak]'}`).join(', ')}`).join('\n');
    return vh('Keşif Defteri', 'Örnek mutfak ve banyo keşfi: kapsam ile iç not ayrı.', resetBtn) +
    k.spaces.map((s, si) => `<div class="box"><div class="box-h"><h2>${esc(s.n)}</h2></div>${tbl(['Kalem', '>Miktar', 'Tür', 'Ölçü'], s.items.map((i, ii) => `<tr><td>${esc(i.t)}</td><td class="r">${i.q} ${esc(i.u)}</td><td>${i.k === 'ic' ? bd('info', 'İç not') : bd('ok', 'Müşteri kapsamı')}</td><td><label class="chk" style="display:flex;gap:6px"><input type="checkbox" data-bzi="kok" data-s="${si}" data-i="${ii}"${i.ok ? ' checked' : ''}> doğrulandı</label></td></tr>`))}
    <div class="f2" style="margin-top:10px"><input id="ks-${si}" placeholder="Not ya da iş kalemi" aria-label="Yeni kalem"><button class="btn sm" type="button" data-act="bzKsAdd" data-s="${si}">Ekle</button></div></div>`).join('') +
    `<div class="box"><div class="box-h"><h2>Müşteriye sunulacak kapsam</h2></div><pre style="white-space:pre-wrap;font:inherit;margin:0">${esc(scope)}</pre><p class="muted" style="margin-top:8px">İç notlar müşteriye gitmez. Eksik bilgi için yeniden arama: ${k.recalls}</p>
    <div class="acts" style="margin-top:10px">${k.sent ? bd('ok', 'Teklife aktarıldı') : '<button class="btn pri" type="button" data-act="bzKsQ">Teklife aktar</button>'}<button class="btn" type="button" data-act="bzKsRe">Yeniden aradım (+1)</button></div></div>` + demoNote; };
  ACT.bzKsAdd = (b) => { const i = $('ks-' + b.dataset.s), t = i.value.trim(); if (!t) return toast('Önce kalemi yaz'); S.ks.spaces[+b.dataset.s].items.push({ t, q: 1, u: 'iş', k: 'kapsam', ok: false }); save(); reV(); };
  ACT.bzKsRe = () => { S.ks.recalls++; save(); reV(); };
  ACT.bzKsQ = () => { S.ks.sent = true; const id = 'T-' + (105 + S.q.length); const lines = S.ks.spaces.flatMap((s) => s.items.filter((i) => i.k === 'kapsam').map((i) => ({ item: `${s.n}: ${i.t}`, code: '', qty: i.q, price: 0, cost: 0 }))); S.q.unshift({ id, c: 'Keşif: mutfak ve banyo', sector: 'tadilat', note: 'Keşiften aktarıldı', st: 'acik', m: 0.3, sent: 0, views: 0, chosen: null, next: 'Fiyatları gir', lastAt: Date.now(), v: [{ v: 1, opts: [{ name: 'Keşif kapsamı', days: 20, lines }] }] }); S.qs = id; save(); location.hash = 'teklif'; toast(id + ' teklifi keşiften açıldı'); };

  // ---------- Calfa Davet
  const BST = { opsiyon: ['wait', 'Opsiyon'], kesin: ['ok', 'Kesin'], iptal: ['bad', 'İptal'] };
  const items = () => S.dv.bk.filter((b) => b.st !== 'iptal').map((b) => ({ id: b.id, resource: 'R', status: b.st, starts_at: iso(b.s), ends_at: iso(b.s + b.h * 3600e3) }));
  V.davet = () => { const d = S.dv, it = items(); const exp = d.bk.filter((b) => b.st === 'opsiyon' && b.opt - Date.now() < 2 * day);
    const cmp = d.pk.map((p) => { const t = p.pp ? p.p * d.people : p.p; return { ...p, t, per: t / Math.max(1, d.people) }; });
    return vh('Calfa Davet', `${esc(d.res)} · hazırlık tamponu ${d.buf} dk · kapasite ${d.cap} kişi`, resetBtn) +
    cards([['Yaklaşan kayıt', d.bk.filter((b) => b.st !== 'iptal').length, 'Önümüzdeki 7 gün'], ['Opsiyonu 48 saatte biten', exp.length, exp.map((b) => b.c).join(', ') || 'Yok', exp.length], ['Çakışma', d.bk.filter((b) => b.st !== 'iptal' && B.conflicts(it, it.find((x) => x.id === b.id), d.buf).length).length, 'Tampon dahil'], ['Kapasite aşımı', d.bk.filter((b) => b.n > d.cap).length, 'Kişi sayısına göre']]) +
    tbl(['Tarih', 'Müşteri', '>Kişi', 'Durum', ''], d.bk.map((b) => { const c = b.st === 'iptal' ? [] : B.conflicts(it, it.find((x) => x.id === b.id), d.buf); return `<tr><td>${dt(b.s)} · ${b.h} sa</td><td>${esc(b.c)}</td><td class="r">${b.n}${b.n > d.cap ? ' ' + bd('bad', 'Kapasite') : ''}</td><td>${bd(...BST[b.st])}${b.st === 'opsiyon' ? ` <small class="muted">opsiyon ${dt(b.opt)}</small>` : ''}${c.length ? ' ' + bd('bad', 'Çakışma: ' + c.map((x) => d.bk.find((z) => z.id === x.id).c).join(', ')) : ''}</td><td>${b.st === 'opsiyon' ? `<button class="btn sm" type="button" data-act="bzDvOk" data-id="${b.id}">Kesinleştir</button> ` : ''}${b.st !== 'iptal' ? `<button class="btn sm" type="button" data-act="bzDvCx" data-id="${b.id}">İptal</button>` : ''}${c.length ? ` <button class="btn sm pri" type="button" data-act="bzDvMove" data-id="${b.id}">Tampon kadar kaydır</button>` : ''}</td></tr>`; })) +
    `<div class="box" style="margin-top:14px"><div class="box-h"><h2>Paket karşılaştırma</h2><label class="muted" style="display:flex;gap:8px;align-items:center">Kişi <input class="num-in" style="width:80px" data-bzi="dvn" value="${d.people}" inputmode="numeric"></label></div>
    ${tbl(['Paket', '>Toplam', '>Kişi başı', 'Dahil'], cmp.map((p) => `<tr><td>${esc(p.n)}</td><td class="r">${tl(p.t)}</td><td class="r"><b>${(p.per).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} TL</b></td><td>${esc(p.inc)}</td></tr>`))}
    <div class="acts" style="margin-top:10px"><button class="btn pri" type="button" data-act="bzDvWa">Karşılaştırmayı WhatsApp mesajı yap</button></div></div>` + demoNote; };
  ACT.bzDvOk = (b) => { S.dv.bk.find((x) => x.id === b.dataset.id).st = 'kesin'; save(); reV(); toast('Kesinleşti'); };
  ACT.bzDvCx = (b) => { const k = S.dv.bk.find((x) => x.id === b.dataset.id); const old = k.st; k.st = 'iptal'; S.bs.slots.unshift({ id: 'O' + Date.now(), at: k.s, st: 'iptal' }); save(); reV(); showUndo(`${k.c} iptal edildi. Boş Saat'e düştü.`, () => { k.st = old; S.bs.slots.shift(); save(); reV(); }); };
  ACT.bzDvMove = (b) => { const k = S.dv.bk.find((x) => x.id === b.dataset.id); const others = items().filter((x) => x.id !== k.id); const c = B.conflicts(others, { id: k.id, resource: 'R', starts_at: iso(k.s), ends_at: iso(k.s + k.h * 3600e3) }, S.dv.buf); if (c.length) { const end = Math.max(...c.map((x) => +new Date(x.ends_at))); k.s = end + S.dv.buf * 6e4; } save(); reV(); toast('Kayıt tampon sonrasına kaydırıldı'); };
  ACT.bzDvWa = () => { const d = S.dv; const t = d.pk.map((p) => { const tt = p.pp ? p.p * d.people : p.p; return `${p.n}: ${tl(tt)} (kişi başı ${(tt / d.people).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} TL)`; }).join('\n'); openM(`${mHead('Müşteriye mesaj')}<div class="m-body"><label>Mesaj<textarea rows="5">${esc(d.res)} · ${d.people} kişi\n${esc(t)}</textarea></label><p class="muted">WhatsApp'ta açılır; mesajı sen gönderirsin.</p></div><div class="m-foot"><button class="btn pri" type="button" data-mclose>Tamam</button></div>`, 'sm'); };

  // ---------- Calfa Kirala
  V.kirala = () => vh('Calfa Kirala', 'Set parçalarını çıkışta ve dönüşte say; eksik parça hemen görünür.', resetBtn) +
    S.kr.sets.map((s, si) => { const miss = s.out && s.back ? s.out.items.filter((p) => !s.back.items.includes(p)) : []; const mark = s.back ? s.back.items : s.out ? s.out.items : [];
      return `<div class="box"><div class="box-h"><h2>${esc(s.n)} · ${esc(s.who)}</h2>${!s.out ? bd('info', 'Depoda') : !s.back ? bd('wait', 'Dışarıda') : miss.length ? bd('bad', miss.length + ' parça eksik') : bd('ok', 'Tam döndü')}</div>
      <div style="display:grid;gap:4px">${s.parts.map((p) => `<label class="chk" style="display:flex;gap:8px"><input type="checkbox" data-bzi="krp" data-s="${si}" data-p="${esc(p)}"${(s.tmp || mark).includes(p) ? ' checked' : ''}> ${esc(p)}</label>`).join('')}</div>
      <p class="muted" style="margin-top:8px">${s.out ? `Çıkış: ${dt(s.out.at)} · ${s.out.items.length}/${s.parts.length} parça` : 'Çıkış sayımı yok.'}${s.back ? ` · Dönüş: ${dt(s.back.at)} · ${s.back.items.length} parça` : ''}</p>
      ${miss.length ? note('Dönüşte eksik', miss.map(esc).join(', ') + '. Müşteriye saatli çıkış kaydını gönderebilirsin.') : ''}
      <div class="acts" style="margin-top:10px">${!s.out ? `<button class="btn pri" type="button" data-act="bzKrOut" data-s="${si}">Çıkışı kaydet</button>` : !s.back ? `<button class="btn pri" type="button" data-act="bzKrBack" data-s="${si}">Dönüşü kaydet</button>` : `<button class="btn" type="button" data-act="bzKrNew" data-s="${si}">Yeni kiralama</button>`}</div></div>`; }).join('') +
    note('Takvim', 'Aynı set iki kiralamaya verilmez; hazırlık tamponu Calfa Davet takvimiyle ortaktır.') + demoNote;
  const krSel = (si) => [...document.querySelectorAll(`[data-bzi="krp"][data-s="${si}"]`)].filter((i) => i.checked).map((i) => i.dataset.p);
  ACT.bzKrOut = (b) => { const s = S.kr.sets[+b.dataset.s]; s.out = { at: Date.now(), items: krSel(b.dataset.s) }; delete s.tmp; save(); reV(); };
  ACT.bzKrBack = (b) => { const s = S.kr.sets[+b.dataset.s]; s.back = { at: Date.now(), items: krSel(b.dataset.s) }; delete s.tmp; save(); reV(); };
  ACT.bzKrNew = (b) => { const s = S.kr.sets[+b.dataset.s]; s.out = null; s.back = null; s.who = 'Yeni müşteri'; save(); reV(); };

  // ---------- Boş Saat
  V.bossaat = () => { const b = S.bs; return vh('Boş Saat', 'İptal olan saati bekleme listesine tek bağlantıyla teklif et; ilk alan alır.', resetBtn) +
    cards([['Bekleyen kişi', b.wait.length, 'Bekleme listesi'], ['Teklif edilen', b.offers, 'Bu ay'], ['Alınan', b.taken, b.offers ? pct(b.taken / b.offers) : '-'], ['Gerçekten gelen', b.came, b.taken ? pct(b.came / b.taken) : '-']]) +
    `<div class="two"><div class="box" style="margin:0"><div class="box-h"><h2>Boşalan saatler</h2></div>${b.slots.map((s) => `<p style="margin-bottom:8px"><b>${dt(s.at)}</b> ${s.st === 'iptal' ? bd('wait', 'Boş') + ` <button class="btn sm pri" type="button" data-act="bzBsOffer" data-id="${s.id}">Bağlantı oluştur</button>` : s.st === 'teklif' ? bd('info', 'Teklif edildi') + ` <button class="btn sm" type="button" data-act="bzBsClaim" data-id="${s.id}">İlk kişi alsın (önizleme)</button> <button class="btn sm" type="button" data-act="bzBsClaim2" data-id="${s.id}">İkinci kişi denesin</button>` : bd('ok', esc(s.who) + ' aldı') + (s.came != null ? '' : ` <button class="btn sm" type="button" data-act="bzBsCame" data-id="${s.id}">Geldi</button>`)}</p>`).join('')}
      <p class="muted">Takvimde bir kaydı iptal edince buraya düşer. Mesajı sen gönderirsin; otomatik WhatsApp yakında.</p></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Bekleme listesi</h2></div>${b.wait.map((w) => `<p>${esc(w.n)} · <span class="muted">${esc(w.want)}</span></p>`).join('')}<div class="f2" style="margin-top:8px"><input id="bs-n" placeholder="Ad" aria-label="Ad"><button class="btn sm" type="button" data-act="bzBsAdd">Listeye ekle</button></div></div></div>` + demoNote; };
  ACT.bzBsOffer = (b) => { const s = S.bs.slots.find((x) => x.id === b.dataset.id); s.st = 'teklif'; S.bs.offers++; save(); reV(); toast('Bağlantı hazır; bekleme listesindekilere gönder'); };
  ACT.bzBsClaim = (b) => { const s = S.bs.slots.find((x) => x.id === b.dataset.id); s.st = 'alindi'; s.who = S.bs.wait[0]?.n || 'Bekleyen'; S.bs.wait.shift(); S.bs.taken++; save(); reV(); toast(s.who + ' saati aldı'); };
  ACT.bzBsClaim2 = () => toast('İkinci kişi "Bu saat az önce alındı" mesajını görür');
  ACT.bzBsCame = (b) => { const s = S.bs.slots.find((x) => x.id === b.dataset.id); s.came = true; S.bs.came++; save(); reV(); };
  ACT.bzBsAdd = () => { const n = $('bs-n').value.trim(); if (!n) return toast('Önce adı yaz'); S.bs.wait.push({ n, want: 'Uygun ilk saat' }); save(); reV(); };

  // ---------- Bakım Kartı
  const addM = (s, m) => { const d = new Date(s); d.setMonth(d.getMonth() + m); return d.toISOString().slice(0, 10); };
  V.bakim = () => { const left = (c) => Math.floor((new Date(c.next) - Date.now()) / day); const soon = S.bk.filter((c) => left(c) <= 30);
    return vh('Bakım Kartı', 'Karekodlu kart: müşteri sıradaki bakımı görür, tek dokunuşla talep bırakır.', resetBtn) +
    cards([['Kart', S.bk.length, 'Kurulu cihaz'], ['30 gün içinde bakım', soon.length, soon.map((c) => c.m).join(', ') || 'Yok', soon.length], ['Karttan talep', S.leads.filter((l) => l.what === 'Bakım').length, 'Bu ay']]) +
    tbl(['Cihaz', 'Müşteri (kartta görünmez)', 'Kurulum', 'Sıradaki bakım', ''], S.bk.map((c) => { const l = left(c); return `<tr><td>${esc(c.m)}</td><td>${esc(c.c)}</td><td>${dd(c.inst)}</td><td>${dd(c.next)} ${l < 0 ? bd('bad', -l + ' gün geçti') : l <= 30 ? bd('wait', l + ' gün kaldı') : ''}</td><td><button class="btn sm" type="button" data-act="bzBkCard" data-id="${c.id}">Kartı gör</button> <button class="btn sm" type="button" data-act="bzBkDone" data-id="${c.id}">Bakım yapıldı</button></td></tr>`; })) + demoNote; };
  ACT.bzBkDone = (b) => { const c = S.bk.find((x) => x.id === b.dataset.id); const t = new Date().toISOString().slice(0, 10); c.log.push(t); c.next = addM(t, c.iv); save(); reV(); toast('Sıradaki bakım ' + dd(c.next)); };
  ACT.bzBkCard = (b) => { const c = S.bk.find((x) => x.id === b.dataset.id); openM(`${mHead('Müşterinin gördüğü kart')}<div class="m-body"><p class="muted">Örnek Klima Servisi</p><h2 style="margin:4px 0">${esc(c.m)}</h2><p>Kurulum ${dd(c.inst)} · sıradaki bakım <b>${dd(c.next)}</b> · her ${c.iv} ayda bir</p><div class="acts" style="margin-top:12px"><button class="btn pri" type="button" data-act="bzBkReq" data-id="${c.id}">Bakım randevusu iste</button><button class="btn" type="button" data-act="bzBkReq" data-id="${c.id}">Parça iste</button></div><p class="muted" style="margin-top:10px">Kartta müşterinin adı ve adresi görünmez.</p></div><div class="m-foot"><button class="btn" type="button" data-mclose>Kapat</button></div>`, 'sm'); };
  ACT.bzBkReq = (b) => { const c = S.bk.find((x) => x.id === b.dataset.id); S.leads.unshift({ id: 'L' + Date.now(), n: 'Bakım kartı', what: 'Bakım', a: c.m, st: 'yeni', ref: null, at: Date.now() }); save(); closeM(); reV(); toast('Talep Gelen talepler listesine düştü'); };

  // ---------- Calfa Bayi
  V.bayi = () => { const y = S.by, P = new Map(y.prices.map((p) => [p.code, p])); const re = B.reorder(y.prev, y.prices);
    return vh('Calfa Bayi', 'Her bayi kendi iskontolu fiyatını görür; sipariş onayına düşer.', resetBtn) +
    cards([['Bayi', y.dealers.length, 'Bağlantısı açık'], ['Onay bekleyen', y.orders.filter((o) => o.st === 'yeni').length, 'Sipariş'], ['30 günden uzun sessiz', y.dealers.filter((d) => Date.now() - d.last > 30 * day).length, y.dealers.filter((d) => Date.now() - d.last > 30 * day).map((d) => d.n).join(', ') || 'Yok', true]]) +
    `<div class="box-h"><h2>Siparişler</h2></div>` + tbl(['No', 'Bayi', 'Satırlar', '>Tutar', 'Durum', ''], y.orders.map((o) => { const disc = y.dealers.find((d) => d.n === o.d)?.disc || 0; const t = o.lines.reduce((a, l) => a + l.qty * (P.get(l.code)?.price || 0) * (1 - disc / 100), 0); return `<tr><td class="mono">${o.id}</td><td>${esc(o.d)}${o.re ? ' ' + bd('info', 'Tekrar sipariş') : ''}</td><td>${o.lines.map((l) => `${l.code} × ${l.qty}`).join(', ')}</td><td class="r">${tl(t)}</td><td>${o.st === 'yeni' ? bd('wait', 'Onay bekliyor') : bd('ok', 'Onaylandı')}</td><td>${o.st === 'yeni' ? `<button class="btn sm pri" type="button" data-act="bzByOk" data-id="${o.id}">Onayla</button>` : ''}</td></tr>`; }) ) +
    `<div class="two" style="margin-top:14px"><div class="box" style="margin:0"><div class="box-h"><h2>Bayi gözüyle: geçen siparişi tekrarla</h2></div>${tbl(['Ürün', '>Adet', 'Not'], re.map((l) => `<tr><td>${esc(l.code)} ${esc(l.name || '')}</td><td class="r">${l.qty}</td><td>${l.flag === 'yok' ? bd('bad', 'Listede yok') : l.flag === 'stok' ? bd('bad', 'Stok yetersiz') : l.flag === 'fiyat' ? bd('wait', `Fiyat ${tl(l.oldPrice)} → ${tl(l.price)}`) : ''}${l.rounded ? ' ' + bd('info', 'Koli katına yuvarlandı') : ''}</td></tr>`))}
      <div class="acts" style="margin-top:10px"><button class="btn pri" type="button" data-act="bzByRe">Bayi bu siparişi göndersin (önizleme)</button></div></div>
      <div class="box" style="margin:0"><div class="box-h"><h2>Fiyat listesi ve bayiler</h2></div>${tbl(['Kod', 'Ürün', '>Liste', '>Koli', '>Stok'], y.prices.map((p) => `<tr><td class="mono">${p.code}</td><td>${esc(p.name)}</td><td class="r">${tl(p.price)}</td><td class="r">${p.case_qty}</td><td class="r">${p.stock}</td></tr>`))}
      ${y.dealers.map((d, i) => `<p style="margin-top:8px">${esc(d.n)} · iskonto <input class="num-in" style="width:60px" data-bzi="byd" data-i="${i}" value="${d.disc}" inputmode="decimal" aria-label="İskonto"> % · son sipariş ${dd(d.last)}</p>`).join('')}</div></div>
    <p class="muted" style="margin-top:10px">Ödeme ve sevkiyat Calfa dışında kalır.</p>` + demoNote; };
  ACT.bzByOk = (b) => { const o = S.by.orders.find((x) => x.id === b.dataset.id); o.st = 'onay'; save(); reV(); toast(o.id + ' onaylandı'); };
  ACT.bzByRe = () => { const lines = B.reorder(S.by.prev, S.by.prices).filter((l) => l.flag !== 'yok' && !l.stockShort).map((l) => ({ code: l.code, qty: l.qty })); S.by.orders.unshift({ id: 'SP-' + (32 + S.by.orders.length), d: 'Örnek Bayi A', at: Date.now(), lines, st: 'yeni', re: true }); S.by.dealers[0].last = Date.now(); save(); reV(); toast('Tekrar siparişi onayına düştü'); };

  // ---------- giriş alanları
  const onIn = (e) => { const t = e.target, k = t.dataset && t.dataset.bzi; if (!k) return; const q = curQ(), v = lastV(q); let re = true;
    if (k === 'qp' || k === 'qc') { v.opts[+t.dataset.o].lines[+t.dataset.l][k === 'qp' ? 'price' : 'cost'] = num(t.value); }
    else if (k === 'qm') q.m = Math.min(0.9, Math.max(0, num(t.value) / 100));
    else if (k === 'qn') { q.next = t.value; re = false; }
    else if (k === 'ask') { q.asked = q.asked || {}; q.asked[t.dataset.k] = t.checked; re = false; }
    else if (k === 'pd') { S.prod.dir = t.value; re = false; } else if (k === 'pn') { S.prod.notes = t.value; re = false; }
    else if (k === 'ja') S.job[+t.dataset.i].actual = num(t.value); else if (k === 'jc') S.job[+t.dataset.i].cause = t.value;
    else if (k === 'plo') S.plOld = t.value; else if (k === 'pln') S.plNew = t.value;
    else if (k === 'dl') S.del[t.dataset.k] = num(t.value);
    else if (k === 'stp') S.site.tpl = t.value; else if (k === 'scol') S.site.color = t.value; else if (k === 'shead') S.site.head = t.value; else if (k === 'sreg') S.site.region = t.value;
    else if (k === 'rc') S.refs.find((r) => r.id === t.dataset.id).cons[t.dataset.k] = t.checked;
    else if (k === 'emd') { if (t.checked) S.em.done[t.dataset.k] = 1; else delete S.em.done[t.dataset.k]; }
    else if (k === 'okm') S.oto.s[+t.dataset.i].km = num(t.value); else if (k === 'oeq') S.oto.s[+t.dataset.i].eq = t.value;
    else if (k === 'kok') S.ks.spaces[+t.dataset.s].items[+t.dataset.i].ok = t.checked;
    else if (k === 'dvn') S.dv.people = Math.max(1, num(t.value));
    else if (k === 'krp') { const s = S.kr.sets[+t.dataset.s]; s.tmp = krSel(t.dataset.s); re = false; }
    else if (k === 'byd') S.by.dealers[+t.dataset.i].disc = num(t.value);
    else return;
    save(); if (re) { const id = t.id, sel = t.selectionStart; const key = `[data-bzi="${k}"]` + (t.dataset.o != null ? `[data-o="${t.dataset.o}"][data-l="${t.dataset.l}"]` : '') + (t.dataset.i != null ? `[data-i="${t.dataset.i}"]` : '') + (t.dataset.k ? `[data-k="${t.dataset.k}"]` : '') + (t.dataset.id ? `[data-id="${t.dataset.id}"]` : '') + (t.dataset.s != null ? `[data-s="${t.dataset.s}"]` : ''); reV(); const n = document.querySelector(key); if (n && n.type !== 'checkbox' && n.tagName !== 'SELECT' && n.type !== 'color') { n.focus(); try { n.setSelectionRange(sel, sel); } catch (_) {} } }
  };
  document.addEventListener('change', (e) => { const t = e.target; if (t.dataset && t.dataset.bzi && (t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'color' || t.tagName === 'TEXTAREA')) onIn(e); });
  document.addEventListener('input', (e) => { const t = e.target; if (t.dataset && t.dataset.bzi && t.type !== 'checkbox' && t.tagName !== 'SELECT' && t.type !== 'color' && t.tagName !== 'TEXTAREA') { clearTimeout(t._bz); t._bz = setTimeout(() => onIn(e), 350); } });
});
