// Panel ve demo aynı hafta sınırlarını, hesapları ve rapor tablosunu kullanır.
(() => {
  const DAY = 86400000;
  const WEEK = 7 * DAY;
  const TZ = 3 * 3600000;
  const iso = (ms) => new Date(ms).toISOString();
  const date = (ms) => iso(ms).slice(0, 10);
  const start = (day) => Date.parse(day + 'T00:00:00+03:00');
  const step = (day, weeks) => date(Date.parse(day) + weeks * WEEK);
  function monday(ms) {
    const day = new Date(ms + TZ);
    return date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()) -
      ((day.getUTCDay() + 6) % 7) * DAY);
  }
  const weekLabel = (day) => {
    const tr = (ms) => new Date(ms).toLocaleDateString('tr-TR', { dateStyle: 'medium', timeZone: 'Europe/Istanbul' });
    return tr(start(day)) + ' – ' + tr(start(day) + 6 * DAY);
  };
  const cancel = new Set(['cancelled', 'canceled', 'unsupplied', 'returned', 'undelivered']);
  const status = (r) => String(r.status || '').toLowerCase();
  const number = (v) => v == null || String(v).trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v);
  const n = (v) => number(v) ?? 0;
  const sum = (rows, f) => rows.reduce((total, row) => total + f(row), 0);
  const unique = (rows, f) => new Set(rows.map(f).filter(Boolean)).size;
  const net = (row) => n(row.credit) - n(row.debt);
  const moneyIn = (row) => Math.abs(net(row));
  const group = (rows, f) => {
    const result = new Map();
    for (const row of rows) {
      const k = f(row);
      if (!result.has(k)) result.set(k, []);
      result.get(k).push(row);
    }
    return result;
  };
  function metrics(lines, variants, profit) {
    const result = { revenue: 0, gross: 0, discount: 0, qty: 0, netProfit: 0, commission: 0,
      netVat: 0, salesVat: 0, cost: 0, estimatedCargo: 0, other: 0,
      coveredRevenue: 0, measured: 0, cargoMeasured: 0, vatMeasured: 0 };
    for (const line of lines) {
      const qty = n(line.qty), revenue = n(line.revenue);
      const v = variants.get(line.barcode);
      const vat = number(line.vat_rate ?? v?.vat_rate);
      const cost = number(v?.cost), commission = number(line.commission ?? v?.commission);
      const cargo = number(v?.cargo_cost), other = number(v?.other_cost);
      result.revenue += revenue;
      result.qty += qty;
      result.gross += n(line.gross ?? line.revenue);
      result.discount += n(line.seller_discount);
      if (cargo != null && qty > 0) {
        result.estimatedCargo += cargo * qty;
        result.cargoMeasured++;
      }
      if (vat != null && vat >= 0) {
        result.salesVat += revenue * vat / (100 + vat);
        result.vatMeasured++;
      }
      if (qty <= 0 || cost == null || vat == null || commission == null) continue;
      const calc = profit({ price: revenue / qty, cost, commission, vat, cargo: cargo ?? 0, other: other ?? 0 });
      result.measured++;
      result.netProfit += calc.net * qty;
      result.netVat += calc.vatDue * qty;
      result.commission += calc.kom * qty;
      result.cost += cost * qty;
      result.other += (other ?? 0) * qty;
      result.coveredRevenue += revenue;
    }
    return { ...result, orders: unique(lines, (r) => r.order_number), lines: lines.length };
  }
  function summarize({ id, name, lines, claims, finance, questions, variants, financeSynced, ordersSynced }, profit, signed) {
    const vm = new Map(variants.map((v) => [v.barcode, v]));
    const active = lines.filter((row) => !cancel.has(status(row)));
    const packs = [...group(active.filter((r) => r.package_id), (r) => r.package_id).values()];
    const shipped = packs.filter((pack) => pack.some((r) => ['shipped', 'delivered', 'atcollectionpoint'].includes(status(r))));
    const shippedSet = new Set(shipped);
    const daily = [...group(active.filter((r) => Number.isFinite(Date.parse(r.order_date))), (r) => date(Date.parse(r.order_date) + TZ))]
      .map(([day, items]) => ({ day, ...metrics(items, vm, profit) }));
    const products = [...group(active, (r) => r.barcode || r.product_name || '?')].map(([code, items]) => ({
      code, name: items[0].product_name || vm.get(code)?.title || code, ...metrics(items, vm, profit),
    }));
    const carriers = [...group(packs, (pack) => pack.find((r) => r.cargo_provider)?.cargo_provider || 'Firma bilgisi yok')]
      .map(([key, rows]) => ({ name: key, packages: rows.length,
        sent: rows.filter((pack) => shippedSet.has(pack)).length }));
    const f = (type) => finance.filter((r) => r.tx_type === type);
    const deductions = f('DeductionInvoices');
    const fees = [...group(deductions, (r) => r.description || 'Açıklamasız kesinti')]
      .map(([name, rows]) => ({ name, count: rows.length, total: -sum(rows, net) }))
      .sort((a, b) => Math.abs(b.total) - Math.abs(a.total));
    const shipFine = deductions.filter((r) => /kargo|taşıma|lojistik|desi|shipment/i.test(r.description || ''));
    const replies = questions.flatMap((q) => {
      const reply = (q.drafts || []).map((d) => Date.parse(d.sent_at)).filter(Number.isFinite).sort((a, b) => a - b)[0];
      const elapsed = (reply - Date.parse(q.asked_at)) / 3600000;
      return Number.isFinite(elapsed) && elapsed >= 0 ? [elapsed] : [];
    });
    return { id, name, financeSynced, ordersSynced, ...metrics(active, vm, profit),
      allOrders: unique(lines, (r) => r.order_number),
      fullyCanceledOrders: unique(lines, (r) => r.order_number) - unique(active, (r) => r.order_number),
      packages: packs.length, shipped: shipped.length, carriers, products, daily,
      claims: unique(claims, (r) => r.claim_id),
      claimLines: claims.length,
      reasons: [...group(claims, (r) => r.reason || 'Neden belirtilmedi')].map(([name, rows]) => ({ name, total: rows.length })),
      financeRows: finance.length, statementSales: sum(f('Sale'), (r) => Math.abs(n(r.credit))),
      statementReturns: sum(f('Return'), (r) => Math.abs(n(r.debt))),
      statementCommission: sum(f('Sale'), (r) => Math.abs(n(r.commission_amount))) - sum(f('Return'), (r) => Math.abs(n(r.commission_amount))),
      deductions: -sum(deductions, net), stop: -sum(f('Stoppage'), net),
      actualCargo: shipFine.length ? -sum(shipFine, net) : null, fees,
      entitlement: sum(finance.filter((r) => r.kind === 'settlement' || ['DeductionInvoices', 'Stoppage'].includes(r.tx_type)), signed),
      paid: sum(f('PaymentOrder'), moneyIn), paymentOrders: f('PaymentOrder').length,
      questions: questions.length, answered: replies.length, within12: replies.filter((h) => h <= 12).length,
      responseHours: sum(replies, (x) => x),
    };
  }
  const aggregate = (rows, key) => sum(rows, (r) => n(r[key]));
  const sampleProfit = ({ price, cost, commission, vat, cargo, other }) => {
    const kom = price * commission / 100;
    const vatDue = (price - cost) * vat / (100 + vat) - (kom + cargo + other) / 6;
    return { kom, vatDue, net: price - cost - kom - cargo - other - vatDue };
  };
  const sampleSigned = (r) => {
    if (r.tx_type === 'Sale') return Math.abs(r.seller_revenue ?? (Math.abs(n(r.credit)) - Math.abs(n(r.commission_amount))));
    if (r.tx_type === 'Return') return -Math.abs(r.seller_revenue ?? (Math.abs(n(r.debt)) - Math.abs(n(r.commission_amount))));
    return net(r);
  };
  const sampleNames = ['Örnek Ev', 'Örnek Yaşam', 'Örnek Atölye'];
  function sample(day) {
    const fixtureWeek = (Date.parse(day) / WEEK) | 0;
    const attrs = [
      ['EV-01', 'Pamuklu nevresim', 899, 460, 15, 10, 54, 12],
      ['EV-02', 'Havlu seti', 579, 242, 17, 10, 41, 9],
      ['EV-03', 'Seramik kupa', 299, 140, 18, 20, 45, 11],
      ['EV-04', 'Ahşap tepsi', 449, 340, 18, 20, 53, 13],
      ['EV-05', 'Masa lambası', 749, null, 19, 20, null, 0],
    ];
    const variants = attrs.map(([barcode, title, , cost, commission, vat_rate, cargo_cost, other_cost]) =>
      ({ barcode, title, cost, commission, vat_rate, cargo_cost, other_cost }));
    return sampleNames.map((name, index) => {
      const lines = [], finance = [], claims = [], questions = [];
      const count = [126, 91, 53][index] + (fixtureWeek % 5) * (3 - index);
      const tx = (tx_type, debt, credit, desc, at, extra = {}) => ({
        tx_type, debt, credit, description: desc, tx_date: at,
        kind: ['Sale', 'Return', 'Discount'].includes(tx_type) ? 'settlement' : 'other', ...extra
      });
      for (let i = 0; i < count; i++) {
        const order_number = 'S-' + (1001 + i);
        const order_date = iso(start(day) + (i % 7) * DAY + (9 + (i % 9)) * 3600000);
        const sku = (i + index + (i % 11 === 0 ? 2 : 0)) % attrs.length;
        const [barcode, product_name, unit] = attrs[sku];
        const qty = i % 9 === 0 ? 2 : 1, gross = unit * qty;
        const seller_discount = i % 4 === 0 ? 30 * qty : 0;
        const revenue = gross - seller_discount;
        const status = i % 29 === 0 ? 'Cancelled' : i % 27 === 0 ? 'Returned' : i % 7 === 0 ? 'Created' : i % 3 === 0 ? 'Shipped' : 'Delivered';
        lines.push({ order_number, order_date, package_id: 'P-' + i, barcode, product_name, qty, gross,
          seller_discount, revenue, status, cargo_provider: ['Örnek Kargo A', 'Örnek Kargo B'][i % 2] });
        if (status === 'Delivered') finance.push(tx('Sale', 0, revenue, '', order_date, {
          commission_amount: revenue * attrs[sku][4] / 100,
        }));
        if (i % 21 === 0) {
          claims.push({ claim_id: 'I-' + i, reason: i % 2 ? 'Ürün iadesi' : 'Beklentiye uymadı' });
          finance.push(tx('Return', 299, 0, '', order_date, { commission_amount: 53.82 }));
        }
        if (i % 4 === 0) questions.push({ asked_at: order_date,
          drafts: i % 20 === 0 ? [] : [{ sent_at: iso(Date.parse(order_date) + (i % 15) * 3600000) }] });
      }
      const at = iso(start(day) + 3 * DAY);
      finance.push(tx('DeductionInvoices', count * 37, 0, 'Kargo hizmeti', at));
      finance.push(tx('DeductionInvoices', count * 5.75, 0, 'Pazaryeri hizmet bedeli', at));
      finance.push(tx('Stoppage', count * 4.1, 0, 'Stopaj', at));
      finance.push(tx('PaymentOrder', 0, count * 341, 'Ödeme emri', at));
      const sampleReport=summarize({ id: String(index), name, lines, claims, finance, questions, variants,
        financeSynced: iso(start(step(day, 1)) + 9 * 3600000),
        ordersSynced: iso(start(step(day, 1)) + 9 * 3600000) }, sampleProfit, sampleSigned);
      return {...sampleReport,stockCount:sampleReport.products.length,stockReady:[4,3,5][index],surveyCount:10,surveySum:[86,72,91][index]};
    });
  }

  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const fmt = (v, digits = 0) => v == null ? 'Veri yok' : v.toLocaleString('tr-TR', { maximumFractionDigits: digits, minimumFractionDigits: digits });
  const tl = (v) => v == null ? 'Veri yok' : fmt(v, 2) + ' TL';
  const ratio = (a, b) => b ? '%' + fmt(a / b * 100, 1) : '–';
  function health(stores,previous,kit,comparable){
    const total=k=>aggregate(stores,k), known=k=>stores.every(s=>Number.isFinite(s[k]));
    const orders=stores.every(s=>s.ordersSynced), finance=stores.every(s=>s.financeSynced);
    const items=[];
    const add=(name,max,value,label,action)=>{
      const score=Number.isFinite(value)?Math.round(max*Math.max(0,Math.min(1,value))):null;
      items.push({name,max,score,label:score==null?'Veri yetersiz':label,action});
    };
    const sales=total('revenue'),covered=total('coveredRevenue'),profit=total('netProfit');
    add('Satış kârlılığı',25,orders&&covered>0&&sales>0&&covered>=sales*.6?profit/covered/.2:null,
      ratio(profit,covered)+' marj · '+ratio(covered,sales)+' ciro kapsamı','Katkısı düşük ürünlerin maliyet, komisyon ve kargo tutarlarını kontrol et.');
    const expenses=sum(stores,s=>n(s.expenses?.paid))/100;
    add('Ödeme karşılama',15,finance&&stores.every(s=>Number.isFinite(s.expenses?.paid))&&expenses>0?total('paid')/expenses:null,
      tl(total('paid'))+' ödeme emri / '+tl(expenses)+' ödenen gider','Gelecek ödeme tarihlerini ve kayıtlı giderleri Nakit Takvimi’nde karşılaştır.');
    add('Stok yeterliliği',15,orders&&known('stockReady')&&known('stockCount')&&total('stockCount')>0?total('stockReady')/total('stockCount'):null,
      total('stockReady')+' / '+total('stockCount')+' satılan ürün yeterli','Bir haftalık satışı karşılamayan stoklar için tedarik süresini kontrol et.');
    const votes=total('surveyCount');
    add('Tavsiye eğilimi',15,known('surveyCount')&&known('surveySum')&&votes>=3?total('surveySum')/votes/10:null,
      fmt(total('surveySum')/(votes||1),1)+' / 10 · '+votes+' yanıt','Düşük puanlı anketlerde ortak teslimat veya ürün sorununu incele.');
    const returns=total('statementReturns'),sold=total('statementSales');
    add('İade yükü',15,finance&&sold>0?1-returns/sold/.2:null,ratio(returns,sold)+' ekstre iade / satış tutarı','İade Önleme Merkezi’nde en sık görülen nedeni ve ilgili varyantları incele.');
    if(stores.some(s=>s.healthBaseline!==undefined)){
      comparable=orders&&known('healthBaseline');
      previous=stores.map(s=>({revenue:s.healthBaseline}));
    }
    const last=aggregate(previous,'revenue'),growth=last>0?sales/last-1:null;
    add('Satış büyümesi',15,comparable&&last>0?(growth+.2)/.4:null,(sales<last?'−':sales>last?'+':'')+ratio(Math.abs(sales-last),last)+' haftalık değişim','Cirosu düşen mağazalarda sipariş sayısını ve sepet ortalamasını karşılaştır.');
    const available=items.filter(i=>i.score!=null);
    const weight=sum(available,i=>i.max);
    const score=weight>=60?Math.round(100*sum(available,i=>i.score)/weight):null;
    const priorities=available.filter(i=>i.score<i.max).sort((a,b)=>(b.max-b.score)-(a.max-a.score)).slice(0,3);
    return kit.section('İşletme Sağlık Skoru',
      '<p style="font-size:24px"><b>'+(score==null?'Puan için veri yetersiz':score+' / 100')+'</b></p><p>'+available.length+' / 6 gösterge · Ağırlık kapsamı %'+weight+'. Eksik göstergeler puana katılmaz. En az 60 puanlık veri varsa sonuç 100 üzerinden hesaplanır.</p>'+
      kit.table(['Gösterge','Ölçüm','Puan'],items.map(i=>[i.name,i.label,(i.score??'—')+' / '+i.max]))+
      (priorities.length?'<h3>Öncelikli iyileştirmeler</h3><ol>'+priorities.map(i=>'<li><b>'+i.name+' · '+(i.max-i.score)+' puan fark</b><p>'+i.action+'</p></li>').join('')+'</ol>':'')+
      '<details><summary style="cursor:pointer">Puanlama ve veri sınırları</summary><p>Bu eşikler Calfa’nın örnek değerlendirme ölçütleridir. Her gösterge kendi sınırları arasında doğrusal puanlanır. Kârlılık için cironun en az %60’ının maliyeti bilinmeli. Bu satışlarda %20 tahmini marj tam puandır.</p><p>Ödeme emirlerinin kayıtlı ödenen giderleri karşılaması tam puandır. Bu ölçüm banka bakiyesini veya tüm nakit akışını göstermez. Stok, rapor hazırlanırken son tamamlanan hafta için görülen miktarın o haftaki satış adedine yettiği ürün oranıdır.</p><p>Tavsiye eğilimi için en az üç anketin 0–10 puan ortalaması kullanılır. Ekstrede iade tutarının satış tutarına oranı %0’dan %20’ye çıktıkça puan düşer. İadeler önceki satışlara ait olabilir. Aynı mağazalarda haftalık ciro değişimi −%20 ile +%20 arasında puanlanır. Kapsamı farklı haftaları doğrudan kıyaslama.</p></details>');
  }
  function sections(stores, previous, kit) {
    const { section, table, kpis } = kit;
    if (!stores.length) return section('Bu hafta için kayıt yok', '<p>Veri bulunan başka bir hafta seç.</p>');
    const metric = (key) => aggregate(stores, key);
    const past = (key) => aggregate(previous, key);
    const covering = (key, predicate) => stores.every(predicate) ? metric(key) : null;
    const prevIds = new Set(previous.map((s) => s.id));
    const comparable = stores.length === previous.length && stores.every((s) => prevIds.has(s.id) && s.ordersSynced) && previous.every((s) => s.ordersSynced);
    const delta = (key) => comparable && past(key) ? (metric(key) >= past(key) ? '+' : '−') +
      ratio(Math.abs(metric(key) - past(key)), Math.abs(past(key))) + ' önceki haftaya göre' : 'Önceki hafta karşılaştırması yok';
    const financeValue = (value, s) => s.financeSynced ? tl(value) : 'Ekstre alınmadı';
    const rows = stores.map((s) => [s.name, s.ordersSynced ? fmt(s.orders) : 'Veri yok', s.ordersSynced ? tl(s.revenue) : 'Veri yok', s.ordersSynced ? fmt(s.packages) : '–', fmt(s.shipped),
      financeValue(s.actualCargo, s), financeValue(s.entitlement, s), financeValue(s.paid, s), s.measured ? tl(s.netProfit) : 'Maliyet verisi yok', ratio(s.coveredRevenue, s.revenue)]);
    const costRows = stores.map((s) => [s.name, tl(s.gross), tl(s.discount), s.measured ? tl(s.cost) : 'Veri yok', s.measured ? tl(s.commission) : 'Veri yok',
      s.cargoMeasured ? tl(s.estimatedCargo) : 'Veri yok', s.measured ? tl(s.other) : 'Veri yok', s.vatMeasured ? tl(s.salesVat) : 'Veri yok',
      s.measured ? tl(s.netVat) : 'Veri yok', financeValue(s.stop, s)]);
    const funds = stores.map((s) => [s.name, financeValue(s.statementSales, s), financeValue(s.statementReturns, s),
      financeValue(s.statementCommission, s), financeValue(s.deductions, s), financeValue(s.stop, s),
      financeValue(s.entitlement, s), s.financeSynced ? fmt(s.paymentOrders) : '–', financeValue(s.paid, s)]);
    const products = stores.flatMap((s) => s.products.map((p) => ({ ...p, store: s.name })));
    const productRows = (list) => list.map((p) => [p.store, p.name, p.code, fmt(p.orders), fmt(p.qty), tl(p.revenue),
      p.measured ? tl(p.netProfit) : 'Veri yok', p.measured ? ratio(p.netProfit, p.coveredRevenue) : '–', ratio(p.coveredRevenue, p.revenue)]);
    const productHead = ['Mağaza', 'Ürün', 'Kod', 'Sipariş', 'Adet', 'Ciro', 'Tahmini kâr', 'Kâr marjı', 'Kâr kapsamı'];
    const most = products.slice().sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 10);
    const profitable = products.filter((p) => p.measured && p.netProfit > 0).sort((a, b) => b.netProfit - a.netProfit).slice(0, 10);
    const losses = products.filter((p) => p.measured && p.netProfit < 0).sort((a, b) => a.netProfit - b.netProfit).slice(0, 10);
    const carriers = stores.flatMap((s) => s.carriers.map((c) => [s.name, c.name, fmt(c.packages), fmt(c.sent)]));
    const fees = stores.flatMap((s) => s.fees.map((x) => [s.name, x.name, fmt(x.count), tl(x.total)]));
    const days = stores.flatMap((s) => (s.daily || []).map((d) => [d.day, s.name, fmt(d.orders), fmt(d.qty), tl(d.revenue),
      d.orders ? tl(d.revenue / d.orders) : '–', d.measured ? tl(d.netProfit) : 'Veri yok'])).sort((a, b) => a[0].localeCompare(b[0]));
    const comparison = comparable ? [['Sipariş', fmt(metric('orders')), fmt(past('orders')), delta('orders')],
      ['Net satış cirosu', tl(metric('revenue')), tl(past('revenue')), delta('revenue')],
      ['Ortalama sepet', metric('orders') ? tl(metric('revenue') / metric('orders')) : '–',
        past('orders') ? tl(past('revenue') / past('orders')) : '–', ''],
      ['Kargoya verilen paket', fmt(metric('shipped')), fmt(past('shipped')), delta('shipped')]] : [];
    const reasons = stores.flatMap((s) => s.reasons.map((x) => [s.name, x.name, fmt(x.total)]));
    const stamp = (s) => s ? new Date(s).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }) : 'Güncelleme bilgisi yok';
    const partial = stores.filter((s) => s.cargoMeasured < s.lines || s.measured < s.lines || !s.financeSynced || !s.ordersSynced);
    return kpis([
      ['Net satış cirosu', tl(covering('revenue', (s) => s.ordersSynced)), delta('revenue')],
      ['Geçerli sipariş', fmt(covering('orders', (s) => s.ordersSynced)), delta('orders')],
      ['Tahmini satış kârı', metric('measured') ? tl(metric('netProfit')) : 'Veri yok', ratio(metric('coveredRevenue'), metric('revenue')) + ' ciro kapsamı'],
      ['Ekstre net hakedişi', tl(covering('entitlement', (s) => s.financeSynced)), 'Finans işlemi tarihine göre'],
      ['Ödeme emri tutarı', tl(covering('paid', (s) => s.financeSynced)), 'Haftadaki ödeme emirleri'],
      ['Kargoya verilen paket', fmt(covering('shipped', (s) => s.ordersSynced)), 'Bu hafta alınan siparişlerden'],
      ['Kargo kesintisi', tl(covering('actualCargo', (s) => s.actualCargo != null)), 'Ekstrede tanınan kargo faturaları'],
      ['Tahmini net KDV', metric('measured') ? tl(metric('netVat')) : 'Veri yok', 'Maliyeti bilinen satışlardan'],
    ]) +
    health(stores,previous,kit,comparable)+
    section('Mağaza performansı', table(['Mağaza', 'Sipariş', 'Net satış cirosu', 'Paket', 'Kargoya verildi', 'Kargo kesintisi', 'Net hakediş', 'Ödeme emri', 'Tahmini kâr', 'Kâr kapsamı'], rows)) +
    section('Günlük satış ve hafta karşılaştırması',
      table(['Gösterge', 'Bu hafta', 'Önceki hafta', 'Değişim'], comparison) +
      table(['Gün', 'Mağaza', 'Sipariş', 'Adet', 'Ciro', 'Ortalama sepet', 'Tahmini kâr'], days)) +
    window.CalfaExpenses.report(stores,kit) +
    section('Maliyet ve vergi kırılımı', table(['Mağaza', 'Brüt satış', 'Satıcı indirimi', 'Ürün maliyeti', 'Tahmini komisyon', 'Girilen kargo', 'Diğer gider', 'Satış KDV’si', 'Tahmini net KDV', 'Ekstre stopajı'], costRows) +
      '<p>Satış KDV’si satış tutarından ayrılır. Net KDV ve satış kârı, mevcut Kâr Hesabı kurallarıyla hesaplanır. Stopaj ve ödeme emri ayrı izlenir. Reklam, sabit gider ve gelir vergisi için bu rapora dahil bir veri kaynağı bulunmuyor.</p>') +
    section('Hakediş, kesinti ve ödeme', table(['Mağaza', 'Ekstre satışları', 'Ekstre iadeleri', 'Net komisyon', 'Kesinti faturaları', 'Stopaj', 'Net hakediş', 'Ödeme emri adedi', 'Ödeme emri tutarı'], funds) +
      '<p>Hakediş satış, iade, diğer satış düzeltmeleri, kesinti faturaları ve stopajın ekstre etkisini gösterir. Ödeme emri ayrı akıştır. Aynı hafta satın alınan siparişlerin ödemesi daha sonra oluşabilir.</p>' +
      '<h3>Ekstredeki kesinti kalemleri</h3>' + table(['Mağaza', 'Açıklama', 'Kayıt', 'Tutar'], fees)) +
    section('Kargo ve iadeler', table(['Mağaza', 'Kargo firması', 'Paket', 'Kargoya verildi'], carriers) +
      '<p>Paketler sipariş haftasına göre gruplanır ve son görülen durum gösterilir. Ekstredeki kargo faturaları işlem haftasına aittir. Önceden girilen kargo maliyeti ürün adedi üzerinden tahmin edilir.</p>' +
      table(['Mağaza', 'Alınan sipariş', 'Geçerli sipariş', 'Tümü elenen sipariş', 'İade talebi', 'İade kalemi'], stores.map((s) => [s.name, fmt(s.allOrders), fmt(s.orders), fmt(s.fullyCanceledOrders), fmt(s.claims), fmt(s.claimLines)])) +
      '<h3>İade nedenleri</h3>' + table(['Mağaza', 'Neden', 'Kalem'], reasons)) +
    section('Ürün performansı', '<h3>Adede göre en çok satan 10 ürün</h3>' + table(productHead, productRows(most)) +
      '<h3>Kâra en çok katkı sağlayan 10 ürün</h3>' + table(productHead, productRows(profitable)) +
      '<h3>Zarar görülen ilk 10 ürün</h3>' + table(productHead, productRows(losses))) +
    section('Müşteri soruları', table(['Mağaza', 'Gelen', 'Cevaplanan', 'Açık', '12 saatte yanıt', 'Ort. cevap süresi'], stores.map((s) => [
      s.name, fmt(s.questions), fmt(s.answered), fmt(s.questions - s.answered), ratio(s.within12, s.questions),
      s.answered ? fmt(s.responseHours / s.answered, 1) + ' saat' : '–']))) +
    section('Veri kapsamı ve gelecek hafta', table(['Mağaza', 'Sipariş verisi', 'Ekstre verisi', 'Maliyetli satır', 'Kargo maliyeti girilmiş satır'], stores.map((s) => [
      s.name, stamp(s.ordersSynced), stamp(s.financeSynced), fmt(s.measured) + ' / ' + fmt(s.lines), fmt(s.cargoMeasured) + ' / ' + fmt(s.lines)])) +
      '<ul><li>' + (losses.length ? escape(losses[0].store + ' · ' + losses[0].name) + ' için satış fiyatını, komisyonu ve kargo maliyetini incele.' : 'Bilinen maliyetlerle zarar görülen bir ürün bulunamadı.') + '</li><li>' +
      (partial.length ? 'Eksik maliyet ve güncelleme bilgilerini kontrol et: ' + partial.map((s) => escape(s.name)).join(', ') + '.' : 'Mağazaların veri kapsamını sonraki haftayla karşılaştır.') +
      '</li><li>' + (metric('questions') > metric('answered') ? 'Açık ' + fmt(metric('questions') - metric('answered')) + ' müşteri sorusunu sıraya al.' : 'Bu haftanın sorularında açık kayıt görünmüyor.') + '</li></ul>');
  }
  window.CALFA_WEEK = { iso, start, step, monday, weekLabel, summarize, sections, sample, escape, tl, fmt, aggregate };
})();
