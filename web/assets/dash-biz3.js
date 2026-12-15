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
    ver: 2, cash: 10000, days: 45,
    inn: `${addD(9)};8000;Trendyol hakedişi\n${addD(16)};6500;Trendyol hakedişi\n${addD(23)};7200;Trendyol hakedişi;belirsiz`,
    out: `${addD(2)};2000;Kira;aylik\n${addD(4)};15000;Tedarikçi ödemesi\n${addD(1)};700;Reklam;haftalik\n${addD(19)};4000;Ambalaj`,
    w: 20, l: 25, h: 8, kg: 0.6, monthly: 300, cur: 'Büyük',
    boxes: 'Büyük;30;40;20;6\nOrta;22;28;12;4\nKüçük;15;20;10;3\nZarf;30;35;3;1.5',
    rates: '1;40\n3;55\n5;70\n10;110\n20;170',
    st: `ÖRN-01;Örnek Ürün A (çok satan);50;100;250;15;40;120;${addD(-1)}\nÖRN-02;Örnek Ürün B;20;100;200;20;0;0;${addD(-100)}\nÖRN-03;Örnek Ürün C;10;100;130;20;0;0;\nÖRN-04;Örnek Ürün D;300;10;30;15;0;30;${addD(-21)}\nÖRN-05;Örnek Ürün E;5;;50;15;0;0;`,
    hold: 2,
    sp: 'NEV-01;Örnek Nevresim;500;250\nYK-02;Örnek Yastık kılıfı;100;70\nCR-03;Örnek Çarşaf;220;120\nHV-04;Örnek Havlu;150;80',
    so: 'S1;NEV-01,YK-02\nS2;NEV-01,YK-02\nS3;NEV-01,YK-02,HV-04\nS4;NEV-01,YK-02\nS5;NEV-01,YK-02\nS6;NEV-01,YK-02\nS7;NEV-01\nS8;NEV-01,CR-03\nS9;NEV-01,CR-03\nS10;HV-04\nS11;CR-03,HV-04\nS12;NEV-01',
    sd: 10, sm: 3, scomm: 20,
    lc: 100, lcomm: 20, lm: 20, lcomp: '200, 220, 260', lb: 1400,
    tc: 100, tcomm: 20, ta: 200, tau: 70, tad: 14, tb: 230, tbu: 56, tbd: 14,
  });
  const S = DS.bz3 = DS.bz3 && DS.bz3.ver === 2 ? DS.bz3 : seed();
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
      (B.cashSimulator?.({start:today,cash:S.cash,inflows,outflows},true)||'') +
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
  // Set Önerici
  V.setoner = () => {
    S.smargin??=10; S.sextra??=0;
    const items = rows(S.sp).map(([code, name, price, cost]) => ({ code, name, price: B.num(price), cost: B.num(cost) }));
    const lines = rows(S.so).flatMap(([order, codes]) => String(codes || '').split(',').map((c) => ({ order, code: c.trim() })));
    const r = B.bundlePairs(lines, items, { min: B.num(S.sm) || 3, disc: B.num(S.sd), comm: B.num(S.scomm),margin:B.num(S.smargin),extra:B.num(S.sextra),invalid:[S.sd,S.scomm,S.smargin,S.sextra].some(v=>!/^\d+([.,]\d{1,2})?$/.test(String(v).trim())) });
    return vh('Set Önerici', 'Akıllı Paket Oluşturucu · Birlikte satılanları bul, hedef marjını koruyan bir paket hazırla.') +
      cards([['Sipariş', r.orders, 'Son 90 gün'], ['Çok ürünlü', r.multi, 'Birden fazla ürün içeren'], ['Set adayı', r.pairs.length, `En az ${B.num(S.sm) || 3} kez birlikte`], ['En güçlü çift', r.pairs[0] ? r.pairs[0].together + ' sipariş' : '-', r.pairs[0] ? esc(r.pairs[0].a.name + ' + ' + r.pairs[0].b.name) : '']]) +
      tbl(['Çift', '>Birlikte', '>Oran', '>Ayrı ayrı', '>Set fiyatı', '>Set katkısı', ''], r.pairs.map((x) => `<tr><td>${esc(x.a.name)} + ${esc(x.b.name)}${x.note ? `<br><span class="muted">${esc(x.note)}</span>` : ''}</td><td class="r">${x.together}</td><td class="r">%${x.share_a.toLocaleString('tr-TR')} / %${x.share_b.toLocaleString('tr-TR')}</td><td class="r">${tl(x.sum)}</td><td class="r">${x.price==null?'—':tl(x.price)}</td><td class="r">${x.profit != null ? tl(x.profit) : '-'}</td><td>${B.bundlePreview(x,esc,tl)}</td></tr>`)) +
      note('Nasıl okunur', 'Oran: A alanların yüzde kaçı B de almış / B alanların yüzde kaçı A da almış. Katkı, fiyat üzerinden komisyon, ürün maliyetleri ve paket ek gideri düşülerek hesaplanır. Hedef marj katkının fiyata oranıdır. 1× üzeri, ürünlerin bağımsız alımlara göre daha sık eşleştiğini gösterir.') +
      `<div style="margin:14px 0"><label>Hedef marj %${inp('smargin',50)}</label> · <label>Ek gider (TL) ${inp('sextra',65)}</label> · Set indirimi %${inp('sd', 50)} · Komisyon %${inp('scomm', 50)} · En az ${inp('sm', 50)} kez birlikte</div>` +
      two(box('Ürünler (kod;ad;fiyat;maliyet)', ta('sp', 4)), box('Siparişler (sipariş;kodlar virgülle)', ta('so', 4) + run())) + demoNote;
  };
  // Lansman Planı
  V.lansman = () => {
    const r = B.launchPlan({ cost: S.lc, comm: S.lcomm, margin: S.lm, comp: String(S.lcomp || '').split(/[,;\s]+/), budget: S.lb, start: today });
    return vh('Lansman Planı', 'Yeni ürünün ilk 30 günü: başlangıç fiyatı, ikinci dönem fiyatı, reklam bütçesi ve her günün işi.') +
      cards([['Başlangıç fiyatı', tl(r.intro), r.unit_intro != null ? `Satış başı ${tl(r.unit_intro)}` : ''], ['15. günden', tl(r.after), r.unit_after != null ? `Satış başı ${tl(r.unit_after)}` : ''], ['Rakip ortası', r.median ? tl(r.median) : '-', 'Girdiğin fiyatlardan'], ['Taban fiyat', tl(r.floor), 'Bunun altı zarar']]) +
      (r.warn.length ? note('Uyarı', r.warn.map(esc).join('<br>')) : '') +
      tbl(['Gün', 'Tarih', 'İş'], r.days.map((d) => `<tr><td>${d.day}</td><td>${dd(d.date)}</td><td>${esc(d.task)}</td></tr>`)) +
      (r.ad.length ? `<div class="box" style="margin:14px 0"><div class="box-h"><h2>Reklam bütçesi</h2></div>${r.ad.map((a) => `<p>${a.from}-${a.to}. gün: günde ${tl(a.daily)}</p>`).join('')}</div>` : '') +
      `<div class="box" style="margin:14px 0"><div class="box-h"><h2>Ürün</h2></div><p>Maliyet ${inp('lc', 80)} TL · Komisyon %${inp('lcomm', 50)} · Hedef marj %${inp('lm', 50)} · 30 günlük reklam ${inp('lb', 80)} TL</p><p>Rakip fiyatları ${inp('lcomp', 220)}</p>${run('Planı çıkar')}</div>` + demoNote;
  };

  // Fiyat Deneyi
  V.fiyatdeney = () => {
    const r = B.priceTest({ cost: S.tc, comm: S.tcomm, a: { price: S.ta, units: S.tau, days: S.tad }, b: { price: S.tb, units: S.tbu, days: S.tbd } });
    const sch = B.testSchedule(addD(-28), 4);
    const row = (k, x) => `<tr><td><b>${k}</b>: ${tl(x.price)}</td><td class="r">${x.days}</td><td class="r">${x.units}</td><td class="r">${x.per_day_units.toLocaleString('tr-TR')}</td><td class="r">${tl(x.unit)}</td><td class="r">${tl(x.per_day_profit)}</td><td>${r.winner === k ? bd('ok', 'Kazanan') : ''}</td></tr>`;
    return vh('Fiyat Deneyi', 'İki fiyatı haftalık dönüşümlü dener; adet değil günlük net kârı karşılaştırır.') +
      cards([['Kazanan', r.winner ? r.winner + ' fiyatı' : r.enough ? 'Berabere' : 'Henüz erken', r.enough ? `Fark %${r.rel.toLocaleString('tr-TR')}` : '7 gün ve 20 satış gerekir', !r.enough], ['Günlük fark', tl(r.diff_day), 'Net kâr'], ['Aylık fark', tl(r.diff_month), '30 gün'], ['Takvim', sch.length + ' hafta', 'A, B, A, B']]) +
      tbl(['Fiyat', '>Gün', '>Satış', '>Günde satış', '>Satış başı kâr', '>Günde kâr', ''], [row('A', r.a), row('B', r.b)]) +
      note('Calfa notu', esc(r.text)) +
      tbl(['Hafta', 'Tarih', 'Fiyat'], sch.map((s, i) => `<tr><td>${i + 1}</td><td>${dd(s.from)} - ${dd(s.to)}</td><td>${s.arm === 'A' ? 'A: ' + tl(B.num(S.ta)) : 'B: ' + tl(B.num(S.tb))}</td></tr>`)) +
      `<div class="box" style="margin:14px 0"><div class="box-h"><h2>Deney</h2></div><p>Maliyet ${inp('tc', 70)} TL · Komisyon %${inp('tcomm', 50)}</p><p>A fiyatı ${inp('ta', 70)} TL · ${inp('tad', 50)} gün · ${inp('tau', 50)} satış</p><p>B fiyatı ${inp('tb', 70)} TL · ${inp('tbd', 50)} gün · ${inp('tbu', 50)} satış</p>${run('Karşılaştır')}<p class="muted">Panelde satış adetleri siparişlerinden kendiliğinden sayılır.</p></div>` + demoNote;
  };
});
