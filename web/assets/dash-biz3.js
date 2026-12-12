// Demo dashboard: Nakit Takvimi, Desi Düşürücü, Ölü Stok Eritici. Veriler örnektir, yalnızca bu tarayıcıda tutulur; hiçbir şey gönderilmez.
(window.CALFA_DASH_EXT = window.CALFA_DASH_EXT || []).push((D) => {
  const B = window.CALFA_BIZ3; if (!B) return;
  const { V, ACT, DS, dsave, reV, esc, cards, note, bd, tbl, toast } = D;
  const tl = (n) => n == null || !isFinite(n) ? '-' : (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
  const today = B.iso(Date.now()); const addD = (n) => B.addDays(today, n);
  const dd = (s) => new Date(s + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const vh = (h, p) => `<div class="vh"><div><h1>${h}</h1><p>${p}</p></div><button class="btn sm" type="button" data-act="b3Reset">Örneği sıfırla</button></div>`;
  const demoNote = '<p class="muted" style="margin-top:12px">Önizleme: örnek mağaza verisi. Panelde kendi Trendyol verinle çalışır; fiyat ya da ödeme kendiliğinden değişmez.</p>';
  const ta = (k, rows = 5, ph = '') => `<textarea data-b3="${k}" rows="${rows}" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:10px" placeholder="${esc(ph)}">${esc(S[k] || '')}</textarea>`;
  const inp = (k, w = 90) => `<input data-b3="${k}" value="${esc(S[k] ?? '')}" inputmode="decimal" style="width:${w}px;font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:8px">`;
  const box = (h, body) => `<div class="box" style="margin:0"><div class="box-h"><h2>${h}</h2></div>${body}</div>`;
  const two = (a, b) => `<div class="two">${a}${b}</div>`;
  const run = (label = 'Hesapla') => `<div class="acts" style="margin-top:10px"><button class="btn pri" type="button" data-act="b3Run">${label}</button></div>`;
  const rows = (s) => String(s || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[;\t]/).map((x) => x.trim()));

  const seed = () => ({
    ver: 1, cash: 10000, days: 45,
    inn: `${addD(9)};8000;Trendyol hakedişi\n${addD(16)};6500;Trendyol hakedişi\n${addD(23)};7200;Trendyol hakedişi;belirsiz`,
    out: `${addD(2)};2000;Kira;aylik\n${addD(4)};15000;Tedarikçi ödemesi\n${addD(1)};700;Reklam;haftalik\n${addD(19)};4000;Ambalaj`,
    w: 20, l: 25, h: 8, kg: 0.6, monthly: 300, cur: 'Büyük',
    boxes: 'Büyük;30;40;20;6\nOrta;22;28;12;4\nKüçük;15;20;10;3\nZarf;30;35;3;1.5',
    rates: '1;40\n3;55\n5;70\n10;110\n20;170',
    st: `ÖRN-01;Örnek Ürün A (çok satan);50;100;250;15;40;120;${addD(-1)}\nÖRN-02;Örnek Ürün B;20;100;200;20;0;0;${addD(-100)}\nÖRN-03;Örnek Ürün C;10;100;130;20;0;0;\nÖRN-04;Örnek Ürün D;300;10;30;15;0;30;${addD(-21)}\nÖRN-05;Örnek Ürün E;5;;50;15;0;0;`,
    hold: 2,
  });
  const S = DS.bz3 = DS.bz3 && DS.bz3.ver === 1 ? DS.bz3 : seed();
  ACT.b3Reset = () => { DS.bz3 = seed(); dsave(); location.reload(); };
  ACT.b3Run = () => { dsave(); reV(); };
  ACT.b3Apply = () => toast('Önizleme: panelde yeni fiyatı onaylayınca Trendyol\'a gönderilir.');
  document.addEventListener('input', (e) => { const t = e.target; const k = t.dataset && t.dataset.b3; if (!k) return; S[k] = t.value; dsave(); });

  // Nakit Takvimi
  const chart = (days, min) => { const max = Math.max(1, ...days.map((d) => Math.abs(d.bal))); const H = 120, mid = min < 0 ? H * (max / (max + Math.abs(min))) : H;
    const w = 100 / days.length; const bars = days.map((d, i) => { const h = Math.max(1, Math.abs(d.bal) / (max + Math.max(0, -min)) * H); const neg = d.bal < 0;
      return `<rect x="${(i * w).toFixed(2)}%" y="${neg ? mid : mid - h}" width="${(w * 0.8).toFixed(2)}%" height="${h}" rx="1.5" fill="${neg ? '#b42318' : (d.in || d.out) ? '#14532d' : '#9bb8a4'}"><title>${dd(d.date)}: ${tl(d.bal)}</title></rect>`; }).join('');
    return `<svg viewBox="0 0 100 ${H + 4}" preserveAspectRatio="none" style="width:100%;height:${H + 4}px;display:block" role="img" aria-label="Günlük kasa bakiyesi"><line x1="0" x2="100%" y1="${mid}" y2="${mid}" stroke="#d8d2c4"/>${bars}</svg>`; };
  V.nakit = () => {
    const inflows = rows(S.inn).map(([date, amount, label, s]) => ({ date, amount, label, sure: s !== 'belirsiz' }));
    const outflows = rows(S.out).map(([date, amount, label, repeat]) => ({ date, amount, label, repeat }));
    const r = B.cashCalendar({ start: today, days: B.num(S.days) || 45, cash: S.cash, inflows, outflows });
    const evDays = r.days.filter((d) => d.events.length);
    return vh('Nakit Takvimi', 'Hakediş ödemeleri, tedarikçi, kira ve reklam tek takvimde. Kasanın eksiye düşeceği günü önceden gösterir.') +
      cards([['Bugünkü kasa', tl(B.num(S.cash)), 'Senin girdiğin'], ['İlk eksi gün', r.first_negative ? dd(r.first_negative) : 'Yok', r.first_negative ? 'Önlem al' : `${r.days.length} gün içinde`, !!r.first_negative], ['Gereken tutar', tl(r.need), 'En düşük noktada', r.need > 0], [`${r.days.length}. gün kasa`, tl(r.end_bal), `Giriş ${tl(r.total_in)} · çıkış ${tl(r.total_out)}`]]) +
      `<div class="box" style="margin:14px 0"><div class="box-h"><h2>Günlük kasa</h2><span class="muted">${dd(r.start)} - ${dd(r.end)}</span></div>${chart(r.days, r.min.bal)}</div>` +
      note('Calfa notu', r.tips.map(esc).join('<br>')) +
      tbl(['Gün', 'Hareket', '>Giriş', '>Çıkış', '>Kasa'], evDays.map((d) => `<tr><td>${dd(d.date)}</td><td>${d.events.map((e) => esc(e.label) + (e.sure ? '' : ' <span class="muted">(kesin değil)</span>')).join('<br>')}</td><td class="r">${d.in ? tl(d.in) : ''}</td><td class="r">${d.out ? tl(d.out) : ''}</td><td class="r">${d.bal < 0 ? bd('bad', tl(d.bal)) : tl(d.bal)}</td></tr>`)) +
      `<div style="margin:14px 0">Bugünkü kasa ${inp('cash', 110)} TL · ${inp('days', 60)} gün</div>` +
      two(box('Girişler (tarih;tutar;açıklama;belirsiz)', ta('inn', 4) + '<p class="muted">Panelde Trendyol hakedişleri ödeme gününe göre kendiliğinden gelir.</p>'), box('Çıkışlar (tarih;tutar;açıklama;aylik/haftalik)', ta('out', 4) + run())) + demoNote;
  };

  // Desi Düşürücü
  V.desi = () => {
    const boxes = rows(S.boxes).map(([name, w, l, h, cost]) => ({ name, w, l, h, cost: B.num(cost) }));
    const rates = rows(S.rates).map(([max, price]) => ({ max, price }));
    const r = B.boxFit({ w: S.w, l: S.l, h: S.h, kg: S.kg, monthly: S.monthly }, boxes, { rates, current: S.cur });
    return vh('Desi Düşürücü', 'Ürün ölçüsüne en uygun koliyi bulur; desi, kargo ve koli fiyatıyla sipariş başı ve aylık tasarrufu hesaplar.') +
      cards([['En uygun koli', r.best ? esc(r.best.name) : '-', r.best ? `${r.best.units} desi · ${tl(r.best.total)}` : 'Sığan koli yok'], ['Şu anki koli', r.current ? esc(r.current.name) : '-', r.current ? `${r.current.units} desi · ${tl(r.current.total)}` : ''], ['Sipariş başı tasarruf', tl(r.save_per_order), 'Kargo + koli'], ['Aylık tasarruf', tl(r.save_monthly), `Yıllık ${tl(r.save_yearly)}`]]) +
      tbl(['Koli', '>Ölçü (cm)', '>Desi', '>Ücretli desi', '>Kargo', '>Koli', '>Toplam', 'Durum'], r.boxes.map((b) => `<tr><td>${esc(b.name)}</td><td class="r">${b.w}x${b.l}x${b.h}</td><td class="r">${b.desi.toLocaleString('tr-TR')}</td><td class="r">${b.units}</td><td class="r">${tl(b.ship)}</td><td class="r">${tl(b.box_cost)}</td><td class="r">${b.fit ? tl(b.total) : '-'}</td><td>${!b.fit ? bd('bad', 'Sığmıyor') : r.best && b.name === r.best.name ? bd('ok', 'En ucuz') : b.name === S.cur ? bd('wait', 'Şu an') : ''}</td></tr>`)) +
      (r.warn.length ? note('Uyarı', r.warn.map(esc).join('<br>')) : '') +
      `<div class="box" style="margin:14px 0"><div class="box-h"><h2>Ürün</h2></div><p>En ${inp('w', 60)} Boy ${inp('l', 60)} Yükseklik ${inp('h', 60)} cm · Ağırlık ${inp('kg', 60)} kg · Ayda ${inp('monthly', 70)} sipariş · Şu anki koli ${inp('cur', 90)}</p><p class="muted">Ürünün kendi desisi: ${r.product_desi.toLocaleString('tr-TR')}. Her kenara 1 cm dolgu payı eklenir.</p></div>` +
      two(box('Koliler (ad;en;boy;yükseklik;koli fiyatı)', ta('boxes', 4)), box('Kargo tablosu (en fazla desi;ücret)', ta('rates', 4) + run())) +
      note('Kural', 'Desi = en x boy x yükseklik / 3000. Ağırlık desiden büyükse ağırlık esas alınır. Kargo tablosu kargo firmasıyla anlaşmana göre girilir.') + demoNote;
  };

  // Ölü Stok Eritici
  const ACTS = { indirim: ['ok', 'İndirim'], set: ['info', 'Set'], eritme: ['wait', 'Eritme'], maliyet: ['bad', 'Maliyet yok'] };
  V.olustok = () => {
    const items = rows(S.st).map(([code, name, stock, cost, price, comm, sold30, sold90, last]) => ({ code, name, stock, cost, price, comm, sold30, sold90, last: last || null }));
    const r = B.deadStock(items, { today, hold_pct: B.num(S.hold) || 2 });
    return vh('Ölü Stok Eritici', 'Satmayan ve yavaş dönen ürünleri bulur; rafta yatan parayı ve her biri için zarar etmeyen çıkış yolunu gösterir.') +
      cards([['Ölü ürün', r.dead, '60 gündür satış yok', r.dead > 0], ['Yavaş ürün', r.slow, 'Stok 180 günden uzun'], ['Rafta yatan para', tl(r.tied), 'Maliyetle'], ['Tutma maliyeti', tl(r.hold_month) + ' / ay', `Yılda ${tl(r.hold_year)}`, r.hold_month > 0]]) +
      tbl(['Ürün', '>Stok', '>Son satış', '>Bağlı para', '>Taban fiyat', 'Öneri', ''], r.items.map((x) => `<tr><td><span class="mono">${esc(x.code)}</span> ${esc(x.name)}<br><span class="muted">${x.state === 'olu' ? 'Ölü' : `Yavaş · ${x.cover} günlük stok`}</span></td><td class="r">${x.stock}</td><td class="r">${x.since != null ? x.since + ' gün önce' : 'Hiç'}</td><td class="r">${tl(x.tied)}</td><td class="r">${x.floor ? tl(x.floor) : '-'}</td><td>${bd(...ACTS[x.act])}<br><span class="muted">${esc(x.text)}</span></td><td>${x.new_price ? `<button class="btn sm" type="button" data-act="b3Apply">${tl(x.new_price)} yap</button>` : ''}</td></tr>`)) +
      note('Kural', 'Taban fiyat = maliyet / (1 - komisyon). Bunun altına inen öneri çıkmaz; fiyat yalnızca sen onaylayınca değişir. Çok satan ürün: ' + esc(r.best || '-') + '.') +
      `<div style="margin:14px 0">Aylık tutma maliyeti (depo + paranın maliyeti) %${inp('hold', 50)}</div>` +
      box('Ürünler (kod;ad;stok;maliyet;fiyat;komisyon %;30 gün satış;90 gün satış;son satış)', ta('st', 6) + run()) + demoNote;
  };
});
