// Temel araçlar, üçüncü grup: Nakit Takvimi, Desi Düşürücü, Ölü Stok Eritici. Hesaplar biz-core3.js'de; burada veri okunur ve kaydedilir.
{
const P = window.CALFA_PANEL, B3 = window.CALFA_BIZ3, H = window.CALFA_BIZP, X = window.CALFA_BIZP2;
if (P && B3 && H && X && P.q) {
const { $, esc, view, toast, tl, tl0, head, kpi, canAnswer, canWrite, needStore, VIEWS, q, loadLines, loadVariants, noConn, bindSync, sendPrices, CANCEL, S } = P;
const { recs, put } = H;
const { rows, toTxt, card, tbl, ta } = X;
const n = B3.num, today = B3.iso(Date.now());
const one = async (kind, def) => { const [r] = await recs(kind, (x) => x, 1); return r || { kind, title: def.title, status: 'acik', data: def.data }; };
const dd = (s) => new Date(s + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
const tag = (cls, t) => `<span class="pn-tag ${cls}">${esc(t)}</span>`;

// ---------- Nakit Takvimi ----------
async function vNakit() {
  if (needStore()) return;
  view.innerHTML = head('Nakit takvimi', 'Trendyol hakedişlerinin ödeme günleri ile senin girdiğin ödemeler (tedarikçi, kira, maaş, reklam) gün gün işlenir. Kasanın eksiye düşeceği günü ve o gün ne kadar eksik kalacağını önceden görürsün. Satış tahmini eklenmez; yalnızca bilinen hareketler.') + '<div id="nk"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['orders']);
  const [plan, st] = await Promise.all([one('cash_plan', { title: 'Nakit planı', data: { cash: 0, days: 60, inflows: [], outflows: [] } }), S.store.connected_at ? q('settlements', 'payment_date, credit, debt', (x) => x.gte('payment_date', new Date().toISOString()), 10000) : Promise.resolve([])]);
  const box = $('#nk'); if (!box) return;
  const d = plan.data; const pay = B3.payoutsFromSettlements(st, today);
  const r = B3.cashCalendar({ start: today, days: d.days || 60, cash: d.cash, inflows: [...pay, ...(d.inflows || [])], outflows: d.outflows || [] });
  const ev = r.days.filter((x) => x.events.length);
  box.innerHTML = `<div class="pn-kpis">${kpi('Bugünkü kasa', tl0(n(d.cash)))}${kpi('İlk eksi gün', r.first_negative ? dd(r.first_negative) : 'Yok', '', r.first_negative ? 'warn' : '')}${kpi('Gereken tutar', tl0(r.need), 'En düşük noktada', r.need ? 'warn' : '')}${kpi(`${r.days.length}. gün kasa`, tl0(r.end_bal))}</div>` +
    card('Calfa notu', r.tips.map((t) => `<p class="pn-p">${esc(t)}</p>`).join('') + (!S.store.connected_at ? noConn() : pay.length ? `<p class="pn-sm">${pay.length} hakediş ödeme günü Trendyol ekstresinden geldi.</p>` : '<p class="pn-sm">Gelecek tarihli hakediş kaydı yok. "Trendyol\'dan güncelle" ile ekstreyi yenile ya da girişleri elle ekle.</p>')) +
    card('Gün gün', ev.length ? tbl(['Gün', 'Hareket', '>Giriş', '>Çıkış', '>Kasa'], ev.map((x) => `<tr><td>${dd(x.date)}</td><td>${x.events.map((e) => esc(e.label) + (e.sure ? '' : ' <span class="pn-sm">(kesin değil)</span>')).join('<br>')}</td><td class="r">${x.in ? tl(x.in) : ''}</td><td class="r">${x.out ? tl(x.out) : ''}</td><td class="r">${x.bal < 0 ? tag('bad', tl(x.bal)) : tl(x.bal)}</td></tr>`)) : '<p class="pn-p">Bu dönemde hareket yok.</p>') +
    card('Plan', `<div class="pn-form bz-grid"><label>Bugünkü kasa (TL)<input id="nk-c" value="${esc(d.cash ?? '')}" inputmode="decimal"></label><label>Kaç gün<input id="nk-d" value="${esc(d.days || 60)}" inputmode="numeric"></label></div>
      <p class="pn-sm">Çıkışlar, her satır: tarih (YYYY-AA-GG); tutar; açıklama; tekrar (aylik, haftalik ya da boş).</p>${ta('nk-o', toTxt(d.outflows, ['date', 'amount', 'label', 'repeat']), `${today};15000;Tedarikçi ödemesi;\n${today};2000;Kira;aylik`, 5)}
      <p class="pn-sm">Ek girişler (Trendyol dışı satış, kredi), her satır: tarih; tutar; açıklama; belirsiz (kesin değilse).</p>${ta('nk-i', toTxt((d.inflows || []).map((x) => ({ ...x, s: x.sure === false ? 'belirsiz' : '' })), ['date', 'amount', 'label', 's']), `${today};5000;Mağaza satışı;`, 3)}
      ${canAnswer() ? '<div class="pn-row"><button class="btn pri" type="button" id="nk-sv">Kaydet ve hesapla</button></div>' : ''}`);
  $('#nk-sv')?.addEventListener('click', async () => {
    const data = { cash: n($('#nk-c').value), days: Math.max(7, Math.min(180, parseInt($('#nk-d').value, 10) || 60)),
      outflows: rows($('#nk-o').value, ['date', 'amount', 'label', 'repeat']).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date) && n(x.amount)).map((x) => ({ ...x, amount: n(x.amount), repeat: ['aylik', 'haftalik'].includes(x.repeat) ? x.repeat : '' })),
      inflows: rows($('#nk-i').value, ['date', 'amount', 'label', 's']).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date) && n(x.amount)).map((x) => ({ date: x.date, amount: n(x.amount), label: x.label, sure: x.s !== 'belirsiz' })) };
    if (await put({ ...plan, data })) { toast('Kaydedildi'); vNakit(); } });
}

// ---------- Desi Düşürücü ----------
async function vDesi() {
  if (needStore()) return;
  view.innerHTML = head('Desi düşürücü', 'Ürünün ölçüsünü, elindeki kolileri ve kargo fiyat tablonu gir. Calfa ürünün dolgu payıyla sığdığı kolileri bulur, desiyi ve kargo ücretini hesaplar, en ucuzunu ve aylık tasarrufu gösterir. Desi = en x boy x yükseklik / 3000.') + '<div id="ds"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['orders']);
  const [plan, lines] = await Promise.all([one('box_plan', { title: 'Koli planı', data: { boxes: [], rates: [], items: [], divisor: 3000, pad: 1 } }), S.store.connected_at ? loadLines(30) : Promise.resolve([])]);
  const box = $('#ds'); if (!box) return;
  const d = plan.data; const sold = {}; for (const l of lines) if (!CANCEL.includes(l.status)) sold[l.barcode] = (sold[l.barcode] || 0) + (l.qty || 1);
  const res = (d.items || []).map((it) => { const monthly = it.barcode && sold[it.barcode] != null ? sold[it.barcode] : n(it.monthly); return { it, monthly, r: B3.boxFit({ ...it, monthly }, d.boxes, { rates: d.rates, current: it.cur, divisor: d.divisor, pad: d.pad }) }; });
  const totM = res.reduce((a, x) => a + x.r.save_monthly, 0);
  box.innerHTML = `<div class="pn-kpis">${kpi('Ürün', res.length)}${kpi('Koli', (d.boxes || []).length)}${kpi('Aylık tasarruf', tl0(totM), 'Hepsi doğru koliye geçerse', totM > 0 ? 'ok' : '')}${kpi('Yıllık', tl0(totM * 12))}</div>` +
    (res.length ? card('Sonuç', tbl(['Ürün', '>Ayda sipariş', 'Şu an', 'En uygun', '>Sipariş başı', '>Aylık'], res.map(({ it, monthly, r }) => `<tr><td>${esc(it.name)}<br><span class="pn-sm">${it.w}x${it.l}x${it.h} cm · ${it.kg || 0} kg${r.warn.length ? ' · ' + r.warn.map(esc).join(' ') : ''}</span></td><td class="r">${monthly}</td><td>${r.current ? `${esc(r.current.name)} · ${r.current.units} desi · ${tl(r.current.total)}` : '-'}</td><td>${r.best ? `${tag('ok', r.best.name)} ${r.best.units} desi · ${tl(r.best.total)}` : tag('bad', 'Sığan koli yok')}</td><td class="r">${tl(r.save_per_order)}</td><td class="r">${tl0(r.save_monthly)}</td></tr>`))) : '') +
    card('Ürünler', `<p class="pn-sm">Her satır: ad; en; boy; yükseklik (cm); ağırlık (kg); şu anki koli adı; ayda sipariş (barkod yazarsan son 30 günün satışı kullanılır); barkod.</p>${ta('ds-i', toTxt(d.items, ['name', 'w', 'l', 'h', 'kg', 'cur', 'monthly', 'barcode']), 'Örnek ürün;20;25;8;0.6;Büyük;300;', 4)}`) +
    `<div class="two">${card('Koliler', `<p class="pn-sm">Her satır: ad; en; boy; yükseklik (cm); koli fiyatı (TL).</p>${ta('ds-b', toTxt(d.boxes, ['name', 'w', 'l', 'h', 'cost']), 'Büyük;30;40;20;6\nOrta;22;28;12;4', 4)}`)}${card('Kargo tablosu', `<p class="pn-sm">Her satır: en fazla desi; ücret (TL). Kargo anlaşmana göre gir.</p>${ta('ds-r', toTxt(d.rates, ['max', 'price']), '1;40\n3;55\n5;70\n10;110', 4)}`)}</div>` +
    card('', `<div class="pn-form bz-grid"><label>Desi böleni<input id="ds-dv" value="${esc(d.divisor || 3000)}" inputmode="numeric"></label><label>Dolgu payı (cm, her kenar)<input id="ds-p" value="${esc(d.pad ?? 1)}" inputmode="decimal"></label></div>${canAnswer() ? '<div class="pn-row"><button class="btn pri" type="button" id="ds-sv">Kaydet ve hesapla</button></div>' : ''}<p class="pn-sm">Ölçüm hatası sonucu değiştirir; kırılacak ürünlerde dolgu payını artır.</p>`);
  $('#ds-sv')?.addEventListener('click', async () => {
    const data = { divisor: n($('#ds-dv').value) || 3000, pad: n($('#ds-p').value),
      items: rows($('#ds-i').value, ['name', 'w', 'l', 'h', 'kg', 'cur', 'monthly', 'barcode']).filter((x) => x.name && n(x.w) && n(x.l) && n(x.h)).map((x) => ({ ...x, w: n(x.w), l: n(x.l), h: n(x.h), kg: n(x.kg), monthly: n(x.monthly) })),
      boxes: rows($('#ds-b').value, ['name', 'w', 'l', 'h', 'cost']).filter((x) => x.name && n(x.w)).map((x) => ({ name: x.name, w: n(x.w), l: n(x.l), h: n(x.h), cost: n(x.cost) })),
      rates: rows($('#ds-r').value, ['max', 'price']).filter((x) => n(x.max) && n(x.price)).map((x) => ({ max: n(x.max), price: n(x.price) })) };
    if (await put({ ...plan, data })) { toast('Kaydedildi'); vDesi(); } });
}

// ---------- Ölü Stok Eritici ----------
const ACT = { indirim: ['ok', 'İndirim'], set: ['wait', 'Set'], eritme: ['warn', 'Eritme'], maliyet: ['bad', 'Maliyet yok'] };
async function vOluStok() {
  if (needStore()) return;
  S.olHold = S.olHold ?? 2; S.olDays = S.olDays ?? 60;
  view.innerHTML = head('Ölü stok eritici', 'Son satışı eski olan ve stoku uzun süre yetecek ürünleri bulur. Rafta yatan parayı, aylık tutma maliyetini ve her ürün için zarar etmeyen çıkış yolunu gösterir. Fiyat yalnızca sen onaylayınca Trendyol\'a gider.', `<label class="pn-inl">Satışsız gün <input id="ol-d" class="pn-num" inputmode="numeric" value="${S.olDays}"></label><label class="pn-inl">Tutma %/ay <input id="ol-h" class="pn-num" inputmode="decimal" value="${S.olHold}"></label>`) + '<div id="ol"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['products', 'orders']);
  if (!S.store.connected_at) { $('#ol').innerHTML = noConn(); return; }
  const [vs, lines] = await Promise.all([loadVariants(), loadLines(180)]); const box = $('#ol'); if (!box) return;
  const s30 = {}, s90 = {}, last = {}, d30 = Date.now() - 30 * 864e5, d90 = Date.now() - 90 * 864e5;
  for (const l of lines) { if (CANCEL.includes(l.status)) continue; const t = new Date(l.order_date).getTime(); const q1 = l.qty || 1;
    if (t >= d30) s30[l.barcode] = (s30[l.barcode] || 0) + q1; if (t >= d90) s90[l.barcode] = (s90[l.barcode] || 0) + q1; if (!last[l.barcode] || l.order_date > last[l.barcode]) last[l.barcode] = l.order_date; }
  const draw = () => {
    S.olDays = Math.max(14, Math.min(180, parseInt($('#ol-d').value, 10) || 60)); S.olHold = n($('#ol-h').value) || 0;
    const items = vs.map((v) => ({ code: v.barcode, name: v.title + (v.attrs?.length ? ' · ' + v.attrs.map((a) => a.value || a).join(' ') : ''), stock: v.stock, cost: n(v.cost) + n(v.cargo_cost) + n(v.other_cost), price: n(v.sale_price), comm: v.commission ?? 15, sold30: s30[v.barcode] || 0, sold90: s90[v.barcode] || 0, last: last[v.barcode] || null }));
    const r = B3.deadStock(items, { days: S.olDays, hold_pct: S.olHold, today });
    box.innerHTML = `<div class="pn-kpis">${kpi('Ölü ürün', r.dead, `${S.olDays} gündür satış yok`, r.dead ? 'warn' : '')}${kpi('Yavaş ürün', r.slow, 'Stok 180 günden uzun')}${kpi('Rafta yatan para', tl0(r.tied), 'Maliyetle')}${kpi('Tutma maliyeti', tl0(r.hold_month) + ' / ay', `Yılda ${tl0(r.hold_year)}`)}</div>` +
      (r.items.length ? tbl(['Ürün', '>Stok', '>Son satış', '>Bağlı para', '>Fiyat', '>Taban', 'Öneri', ''], r.items.slice(0, 300).map((x) => `<tr><td>${esc(x.name)}<br><span class="pn-sm">${esc(x.code)} · ${x.state === 'olu' ? 'Ölü' : `Yavaş, ${x.cover} günlük stok`}</span></td><td class="r">${x.stock}</td><td class="r">${x.since != null ? x.since + ' gün' : '180+ gün'}</td><td class="r">${tl0(x.tied)}</td><td class="r">${tl(x.price)}</td><td class="r">${x.floor ? tl(x.floor) : '-'}</td><td>${tag(...ACT[x.act])}<br><span class="pn-sm">${esc(x.text)}</span></td><td>${x.new_price && canWrite() ? `<button class="btn sm" type="button" data-np="${esc(x.code)}" data-p="${x.new_price}">${tl(x.new_price)} yap</button>` : ''}</td></tr>`)) : '<div class="pn-empty"><b>Ölü ya da yavaş ürün yok.</b><span>Stoktaki her ürün son günlerde satmış.</span></div>') +
      `<p class="pn-sm">Maliyet = ürün + kargo + diğer maliyet (Ürünler ve maliyet ekranından). Taban fiyat = maliyet / (1 - komisyon); öneriler bunun altına inmez. Çok satan: ${esc(r.best || '-')}.</p>`;
  };
  draw();
  for (const id of ['#ol-d', '#ol-h']) $(id)?.addEventListener('change', draw);
  box.addEventListener('click', async (e) => { const b = e.target.closest('[data-np]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Onayla: Trendyol\'a gönder'; return; }
    await sendPrices([{ barcode: b.dataset.np, price: +b.dataset.p }], b); });
}

Object.assign(VIEWS, { nakit: vNakit, desi: vDesi, olustok: vOluStok });
const v0 = location.hash.slice(1); if (P.S.user && ['nakit', 'desi', 'olustok'].includes(v0)) setTimeout(() => P.route(), 0);
}
}
