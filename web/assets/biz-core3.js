// Calfa temel araçlar, üçüncü grup: Nakit Takvimi, Desi Düşürücü, Ölü Stok Eritici. Yan etkisiz hesaplar.
// Panel, demo ve testler aynı kodu kullanır. Tutar, tarih ve ölçü burada kuralla hesaplanır; tahmin yapılmaz.
(function (g) {
  const num = (v) => { if (typeof v === 'number') return isFinite(v) ? v : 0; let s = String(v ?? '').trim().replace(/\s|TL|₺/gi, ''); if (!s) return 0;
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); else s = s.replace(/,/g, '');
    const n = parseFloat(s); return isFinite(n) ? n : 0; };
  const r2 = (n) => Math.round(n * 100) / 100;
  const DAY = 864e5;
  const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const gun = (s) => { const [, m, d] = String(s).split('-').map(Number); return `${d} ${AY[m - 1]}`; };
  const tl = (x) => Math.round(x).toLocaleString('tr-TR') + ' TL';
  const iso = (d) => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (s, n) => { const d = new Date(s + 'T12:00:00'); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return iso(d); };

  // ---------- Nakit Takvimi ----------
  // Girişler (hakediş ödemeleri) ve çıkışlar (tedarikçi, reklam, kira; tekrarlı olabilir) gün gün işlenir.
  // Sonuç: her günün kapanış bakiyesi, ilk eksiye düştüğü gün, en düşük bakiye ve o güne kadar bulunması gereken tutar.
  function cashCalendar(o) {
    const start = o.start || iso(Date.now()), days = Math.max(7, Math.min(180, num(o.days) || 60)), end = addDays(start, days - 1);
    const ev = [];
    const push = (x, sign) => { const amt = Math.abs(num(x.amount)); if (!amt || !x.date) return;
      let d = x.date, k = 0; const rep = x.repeat || '';
      while (d <= end && k < 400) { if (d >= start) ev.push({ date: d, amount: sign * amt, label: x.label || (sign > 0 ? 'Giriş' : 'Çıkış'), kind: sign > 0 ? 'giris' : 'cikis', sure: x.sure !== false });
        k++; if (rep === 'haftalik') d = addDays(x.date, 7 * k); else if (rep === 'aylik') d = addMonths(x.date, k); else break; } };
    (o.inflows || []).forEach((x) => push(x, 1)); (o.outflows || []).forEach((x) => push(x, -1));
    ev.sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
    let bal = num(o.cash); const daysOut = []; let firstNeg = null, min = { bal, date: start }; let i = 0;
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const todays = []; while (i < ev.length && ev[i].date === d) todays.push(ev[i++]);
      const inn = todays.filter((x) => x.amount > 0).reduce((a, x) => a + x.amount, 0), out = todays.filter((x) => x.amount < 0).reduce((a, x) => a - x.amount, 0);
      bal = r2(bal + inn - out); daysOut.push({ date: d, in: r2(inn), out: r2(out), bal, events: todays });
      if (bal < 0 && !firstNeg) firstNeg = d; if (bal < min.bal) min = { bal, date: d };
    }
    const unsure = ev.filter((x) => !x.sure && x.amount > 0).reduce((a, x) => a + x.amount, 0);
    const tips = [];
    if (firstNeg) { const big = ev.filter((x) => x.amount < 0 && x.date <= firstNeg).sort((a, b) => a.amount - b.amount)[0];
      tips.push(`${gun(firstNeg)} günü kasa eksiye düşüyor; en düşük nokta ${gun(min.date)}, ${tl(-min.bal)} eksik.`);
      if (big) tips.push(`O güne kadarki en büyük çıkış: ${big.label} (${gun(big.date)}, ${tl(-big.amount)}). Bu ödemeyi ertelemek ya da bölmek ilk seçenektir.`); }
    else tips.push(`${days} gün boyunca kasa eksiye düşmüyor. En düşük bakiye ${gun(min.date)} günü ${tl(min.bal)}.`);
    if (unsure > 0) tips.push(`${tl(unsure)} giriş henüz kesin değil (teslim bekleyen siparişler); bunlar gecikirse tablo kötüleşir.`);
    return { start, end, days: daysOut, events: ev, first_negative: firstNeg, min, need: firstNeg ? r2(-min.bal) : 0,
      total_in: r2(ev.filter((x) => x.amount > 0).reduce((a, x) => a + x.amount, 0)), total_out: r2(-ev.filter((x) => x.amount < 0).reduce((a, x) => a + x.amount, 0)), end_bal: bal, tips };
  }

  // Trendyol hakediş satırlarından (settlements) gelecek ödemeler: ödeme tarihine göre toplanır.
  function payoutsFromSettlements(rows, today) {
    const t = today || iso(Date.now()); const by = {};
    for (const r of rows || []) { if (!r.payment_date) continue; const d = iso(r.payment_date); if (d < t) continue;
      by[d] = (by[d] || 0) + num(r.credit) - num(r.debt); }
    return Object.entries(by).filter(([, v]) => v > 0).sort().map(([date, amount]) => ({ date, amount: r2(amount), label: 'Trendyol hakedişi', sure: true }));
  }

  // ---------- Desi Düşürücü ----------
  // Desi = en x boy x yükseklik (cm) / bölen (varsayılan 3000). Kargo ücreti, ağırlık ile desiden büyük olana göre alınır.
  const desiOf = (w, l, h, div = 3000) => r2((num(w) * num(l) * num(h)) / (num(div) || 3000));
  const billable = (desi, kg) => Math.max(Math.ceil(desi), Math.ceil(num(kg) || 0), 1);
  function priceFor(units, table) { const t = (table || []).map((r) => ({ max: num(r.max), price: num(r.price) })).filter((r) => r.max > 0).sort((a, b) => a.max - b.max);
    if (!t.length) return null; const row = t.find((r) => units <= r.max); if (row) return row.price;
    const last = t[t.length - 1], prev = t[t.length - 2]; const step = prev ? (last.price - prev.price) / Math.max(1, last.max - prev.max) : last.price / last.max;
    return r2(last.price + step * (units - last.max)); }
  // Ürün kutuya her yönde sığıyor mu (pay: her kenara eklenen dolgu payı, cm).
  function fits(item, box, pad = 1) { const a = [num(item.w), num(item.l), num(item.h)].map((x) => x + 2 * pad).sort((x, y) => x - y); const b = [num(box.w), num(box.l), num(box.h)].sort((x, y) => x - y);
    return a.every((x, i) => x <= b[i]); }
  function boxFit(item, boxes, o = {}) {
    const div = num(o.divisor) || 3000, pad = o.pad == null ? 1 : num(o.pad), table = o.rates || [], monthly = num(item.monthly);
    const res = (boxes || []).filter((b) => num(b.w) && num(b.l) && num(b.h)).map((b) => { const ds = desiOf(b.w, b.l, b.h, div); const units = billable(ds, num(item.kg) + num(b.kg));
      const ship = priceFor(units, table); const fit = fits(item, b, pad); return { name: b.name || `${b.w}x${b.l}x${b.h}`, w: num(b.w), l: num(b.l), h: num(b.h), desi: ds, units, ship, box_cost: num(b.cost), total: ship == null ? null : r2(ship + num(b.cost)), fit }; });
    const ok = res.filter((x) => x.fit && x.total != null).sort((a, b) => a.total - b.total || a.desi - b.desi);
    const cur = res.find((x) => o.current && x.name === o.current) || null; const best = ok[0] || null;
    const save = cur && best && cur.total != null ? r2(cur.total - best.total) : 0;
    const warn = []; if (!table.length) warn.push('Kargo fiyat tablosu girilmedi; yalnızca desi karşılaştırılır.');
    if (!ok.length) warn.push('Ürün hiçbir kutuya sığmıyor; ölçüleri ve dolgu payını kontrol et.');
    if (cur && !cur.fit) warn.push(`Şu an kullanılan kutu (${cur.name}) ölçüye göre sığmıyor görünüyor; ölçüleri kontrol et.`);
    const own = desiOf(item.w, item.l, item.h, div);
    return { boxes: res, best, current: cur, save_per_order: save > 0 ? save : 0, save_monthly: save > 0 ? r2(save * monthly) : 0, save_yearly: save > 0 ? r2(save * monthly * 12) : 0, product_desi: own, warn };
  }

  // ---------- Ölü Stok Eritici ----------
  // Satmayan (son N günde satışı yok) ve yavaş (stok > 180 günlük satış) ürünler; bağlı para ve aylık tutma maliyeti.
  // Öneri kuralı: zarar etmeden indirim payı varsa indirim, yoksa çok satanla set, o da yoksa maliyetine eritme.
  function deadStock(items, o = {}) {
    const days = num(o.days) || 60, hold = o.hold_pct == null ? 2 : num(o.hold_pct), slowDays = num(o.slow_days) || 180, today = o.today || iso(Date.now());
    const list = (items || []).map((x) => ({ code: x.code || x.barcode || '', name: x.name || x.title || '', stock: num(x.stock), cost: num(x.cost), price: num(x.price), comm: x.comm == null || x.comm === '' ? 15 : num(x.comm), sold30: num(x.sold30), sold90: num(x.sold90), last: x.last || null }));
    const best = [...list].filter((x) => x.sold30 > 0).sort((a, b) => b.sold30 - a.sold30)[0] || null;
    const out = [];
    for (const x of list) { if (x.stock <= 0) continue;
      const since = x.last ? Math.floor((new Date(today + 'T12:00:00') - new Date(String(x.last).slice(0, 10) + 'T12:00:00')) / DAY) : null;
      const dead = x.sold90 === 0 ? (since == null || since >= days) : since != null && since >= days;
      const rate = x.sold90 / 90; const cover = rate > 0 ? Math.round(x.stock / rate) : null; const slow = !dead && cover != null && cover > slowDays;
      if (!dead && !slow) continue;
      const tied = r2(x.stock * x.cost), holdM = r2(tied * hold / 100);
      const floor = x.cost > 0 && x.comm < 100 ? r2(x.cost / (1 - x.comm / 100)) : 0; const room = x.price > 0 && floor > 0 ? (x.price - floor) / x.price : 0;
      let act, text, newPrice = null;
      if (x.cost <= 0) { act = 'maliyet'; text = 'Maliyet girilmemiş; önce maliyeti yaz, sonra öneri çıkar.'; }
      else if (room >= 0.1) { newPrice = Math.ceil(Math.max(floor * 1.03, x.price * (1 - Math.min(0.3, room - 0.03)))); act = 'indirim'; text = `Fiyatı ${newPrice.toLocaleString('tr-TR')} TL'ye çek: komisyon sonrası maliyetin üstünde kalır (taban ${floor.toLocaleString('tr-TR')} TL).`; }
      else if (best && best.code !== x.code) { act = 'set'; text = `${best.name} ile set yap: çok satanın trafiği bu ürünü de taşır.`; }
      else { act = 'eritme'; newPrice = floor ? Math.ceil(floor) : null; text = 'İndirim payı yok: maliyetine sat ya da kampanyaya koy; tutma maliyeti her ay büyüyor.'; }
      out.push({ ...x, state: dead ? 'olu' : 'yavas', since, cover, tied, hold_month: holdM, floor, room: r2(room * 100), act, text, new_price: newPrice });
    }
    out.sort((a, b) => b.tied - a.tied);
    const tied = r2(out.reduce((a, x) => a + x.tied, 0));
    return { items: out, dead: out.filter((x) => x.state === 'olu').length, slow: out.filter((x) => x.state === 'yavas').length, tied, hold_month: r2(tied * hold / 100), hold_year: r2(tied * hold / 100 * 12), best: best ? best.name : null };
  }

  g.CALFA_BIZ3 = { num, r2, iso, addDays, addMonths, gun, cashCalendar, payoutsFromSettlements, desiOf, billable, priceFor, fits, boxFit, deadStock };
})(typeof window !== 'undefined' ? window : globalThis);
