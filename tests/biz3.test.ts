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
