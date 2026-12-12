import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../web/assets/biz-core3.js');
const B = (globalThis as any).CALFA_BIZ3;

test('nakit takvimi: eksiye düştüğü gün ve gereken tutar', () => {
  const r = B.cashCalendar({ start: '2027-01-01', days: 30, cash: 10000,
    inflows: [{ date: '2027-01-10', amount: 8000, label: 'Hakediş' }],
    outflows: [{ date: '2027-01-05', amount: 15000, label: 'Tedarikçi' }, { date: '2027-01-03', amount: 2000, label: 'Kira', repeat: 'aylik' }] });
  assert.equal(r.first_negative, '2027-01-05'); assert.equal(r.min.bal, -7000); assert.equal(r.need, 7000);
  assert.equal(r.end_bal, 1000); assert.equal(r.days.length, 30);
});
test('nakit takvimi: aylık tekrar ay sonunu taşmaz, haftalık tekrar', () => {
  const r = B.cashCalendar({ start: '2027-01-01', days: 70, cash: 0, outflows: [{ date: '2027-01-31', amount: 100, repeat: 'aylik' }, { date: '2027-01-01', amount: 10, repeat: 'haftalik' }] });
  assert.deepEqual(r.events.filter((e: any) => e.amount === -100).map((e: any) => e.date), ['2027-01-31', '2027-02-28']);
  assert.equal(r.events.filter((e: any) => e.amount === -10).length, 10);
});
test('hakediş satırları ödeme gününe toplanır, geçmiş atlanır', () => {
  const p = B.payoutsFromSettlements([{ payment_date: '2027-01-08T00:00:00Z', credit: 500, debt: 0 }, { payment_date: '2027-01-08T00:00:00Z', credit: 0, debt: 50 }, { payment_date: '2026-12-01T00:00:00Z', credit: 900 }], '2027-01-01');
  assert.deepEqual(p.map((x: any) => [x.date, x.amount]), [['2027-01-08', 450]]);
});
test('desi düşürücü: en ucuz sığan kutu ve aylık tasarruf', () => {
  const rates = [{ max: 1, price: 40 }, { max: 3, price: 55 }, { max: 5, price: 70 }, { max: 10, price: 110 }];
  const r = B.boxFit({ w: 20, l: 25, h: 8, kg: 0.6, monthly: 300 }, [{ name: 'Büyük', w: 30, l: 40, h: 20, cost: 6 }, { name: 'Orta', w: 22, l: 28, h: 12, cost: 4 }, { name: 'Küçük', w: 15, l: 20, h: 10, cost: 3 }], { rates, current: 'Büyük' });
  assert.equal(B.desiOf(30, 40, 20), 8); assert.equal(r.current.units, 8); assert.equal(r.best.name, 'Orta');
  assert.equal(r.boxes.find((b: any) => b.name === 'Küçük').fit, false);
  assert.equal(r.best.units, 3); assert.equal(r.save_per_order, 110 + 6 - (55 + 4)); assert.equal(r.save_monthly, 57 * 300);
});
test('desi: ağırlık desiden büyükse ağırlık geçer; tablo dışı değer uzatılır', () => {
  assert.equal(B.billable(2.1, 4.2), 5); assert.equal(B.priceFor(12, [{ max: 5, price: 70 }, { max: 10, price: 110 }]), 126);
});
test('ölü stok: indirim, set ve maliyet uyarısı', () => {
  const r = B.deadStock([
    { code: 'A', name: 'Çok satan', stock: 50, cost: 100, price: 250, sold30: 40, sold90: 120, last: '2027-01-09' },
    { code: 'B', name: 'Ölü pahalı', stock: 20, cost: 100, price: 200, comm: 20, sold90: 0, last: '2026-10-01' },
    { code: 'C', name: 'Ölü dar', stock: 10, cost: 100, price: 130, comm: 20, sold90: 0 },
    { code: 'D', name: 'Yavaş', stock: 300, cost: 10, price: 30, sold30: 0, sold90: 30, last: '2026-12-20' },
    { code: 'E', name: 'Maliyetsiz', stock: 5, price: 50, sold90: 0 }], { today: '2027-01-10', hold_pct: 2 });
  const by = Object.fromEntries(r.items.map((x: any) => [x.code, x]));
  assert.ok(!by.A); assert.equal(by.B.act, 'indirim'); assert.ok(by.B.new_price >= 125); assert.equal(by.B.floor, 125);
  assert.equal(by.C.act, 'set'); assert.equal(by.D.state, 'yavas'); assert.equal(by.D.cover, 900); assert.equal(by.E.act, 'maliyet');
  assert.equal(r.tied, 2000 + 1000 + 3000); assert.equal(r.hold_month, 120);
});
test('set önerici: birlikte alınanlar, lift ve taban fiyat', () => {
  const L: any[] = []; let o = 0;
  for (let i = 0; i < 6; i++) { o++; L.push({ order: 'S' + o, code: 'A' }, { order: 'S' + o, code: 'B' }); }
  for (let i = 0; i < 4; i++) { o++; L.push({ order: 'S' + o, code: 'A' }); }
  for (let i = 0; i < 2; i++) { o++; L.push({ order: 'S' + o, code: 'A' }, { order: 'S' + o, code: 'C' }); }
  const r = B.bundlePairs(L, [{ code: 'A', name: 'Nevresim', price: 500, cost: 250 }, { code: 'B', name: 'Yastık kılıfı', price: 100, cost: 70 }], { min: 3, disc: 10, comm: 20 });
  assert.equal(r.orders, 12); assert.equal(r.pairs.length, 1);
  const p = r.pairs[0]; assert.equal(p.together, 6); assert.equal(p.share_b, 100); assert.equal(p.price, 540); assert.equal(p.profit, 540 * 0.8 - 320);
  const r2 = B.bundlePairs(L, [{ code: 'A', price: 500, cost: 400 }, { code: 'B', price: 100, cost: 80 }], { min: 3, disc: 30, comm: 20 });
  assert.equal(r2.pairs[0].price, 600); assert.ok(r2.pairs[0].note);
});
test('lansman planı: rakip altı başlangıç, taban koruması, 15. gün fiyatı', () => {
  const r = B.launchPlan({ cost: 100, comm: 20, margin: 20, comp: [200, 220, 260], budget: 1400, start: '2027-01-01' });
  assert.equal(r.median, 220); assert.equal(r.intro, 209); assert.equal(r.target, 167); assert.equal(r.after, 220);
  assert.equal(r.ad[0].daily, 80); assert.equal(r.days.find((d: any) => d.day === 15).date, '2027-01-15');
  const low = B.launchPlan({ cost: 100, comm: 20, comp: [110, 120] }); assert.equal(low.intro, Math.ceil(125 * 1.02)); assert.ok(low.warn.length);
});
test('fiyat deneyi: günlük kâr, erken uyarısı, takvim ve dönem adedi', () => {
  const r = B.priceTest({ cost: 100, comm: 20, a: { price: 200, units: 70, days: 14 }, b: { price: 230, units: 56, days: 14 } });
  assert.equal(r.a.per_day_profit, 300); assert.equal(r.b.per_day_profit, 336); assert.equal(r.winner, 'B'); assert.equal(r.diff_month, 1080);
  assert.equal(B.priceTest({ cost: 100, a: { price: 200, units: 5, days: 3 }, b: { price: 210, units: 4, days: 3 } }).enough, false);
  const s = B.testSchedule('2026-11-01', 4); assert.deepEqual(s.map((x: any) => x.arm), ['A', 'B', 'A', 'B']);
  const u = B.armUnits([{ barcode: 'X', order_date: '2026-11-02T10:00:00', qty: 2 }, { barcode: 'X', order_date: '2026-11-09T10:00:00', qty: 1 }, { barcode: 'Y', order_date: '2026-11-09T10:00:00' }], 'X', s);
  assert.equal(u.A.units, 2); assert.equal(u.B.units, 1); assert.equal(u.A.days, 14);
});
