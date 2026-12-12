import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../web/assets/biz-core.js');
const B = (globalThis as any).CALFA_BIZ;

test('hedef marj fiyatı maliyet/(1-m)', () => {
  assert.equal(B.targetPrice(9100, 0.3), 13000);
});
test('kumaş değişikliği uyarısı (araştırmadaki örnek)', () => {
  const a = { lines: [{ item: 'Satış', qty: 1, price: 12000, cost: 0 }, { item: 'Malzeme', code: 'K1', qty: 1, price: 0, cost: 6000 }, { item: 'İşçilik', qty: 1, price: 0, cost: 2400 }] };
  const b = { lines: [{ item: 'Satış', qty: 1, price: 12000, cost: 0 }, { item: 'Malzeme', code: 'K1', qty: 1, price: 0, cost: 6700 }, { item: 'İşçilik', qty: 1, price: 0, cost: 2400 }] };
  const w = B.changeWarning(B.optionDiff(a, b), 0.3);
  assert.equal(w.extraCost, 700);
  assert.ok(Math.abs(w.keepMargin - 0.2417) < 0.001);
  assert.equal(w.targetPrice, 13000);
  assert.match(w.text, /1\.000 TL artırman/);
});
test('perde notunda eksik sorular', () => {
  const qs = B.missingQuestions('perde', 'Salondaki iki pencereye tül istiyorum. Stor da olursa fiyat kaç olur? Montaj cumartesi olsun. Krem rengi beğendim.');
  const ids = qs.map((x) => x.id);
  assert.ok(ids.includes('en') && ids.includes('kumas-eni') && ids.includes('numune') && ids.includes('ilce'));
  assert.ok(!ids.includes('montaj') && !ids.includes('tur'));
});
test('teslimat provası kesin karar vermez', () => {
  const ok = B.deliveryFit({ l: 200, w: 90, h: 80 }, { door_w: 90, floor: 0 });
  assert.equal(ok.status, 'gecer');
  const no = B.deliveryFit({ l: 200, w: 95, h: 90 }, { door_w: 80, floor: 0 });
  assert.equal(no.status, 'gecmez');
  const st = B.deliveryFit({ l: 200, w: 70, h: 60 }, { door_w: 90, floor: 3, elevator: 'yok', stair_w: 100, turn: 'dar' });
  assert.equal(st.status, 'belirsiz');
});
test('fiyat listesi: birim değişimi ayrı', () => {
  const d = B.priceListDiff([{ code: 'a1', unit: 'metre', price: 100 }, { code: 'b2', unit: 'adet', price: 10 }], [{ code: 'A1', unit: 'top', price: 900 }, { code: 'B2', unit: 'adet', price: 12 }, { code: 'C3', unit: 'adet', price: 5 }]);
  assert.equal(d.unitChanged.length, 1); assert.equal(d.changed[0].code, 'B2'); assert.equal(d.added.length, 1);
});
test('bayi siparişi koli katına yuvarlanır', () => {
  const r = B.reorder([{ code: 'X', qty: 10, price: 5 }], [{ code: 'X', name: 'Havlu', price: 6, case_qty: 12, stock: 100 }], { X: 14 });
  assert.equal(r[0].qty, 24); assert.equal(r[0].flag, 'fiyat');
});
test('takvim çakışması hazırlık tamponuyla', () => {
  const items = [{ id: 1, resource: 'salon', status: 'kesin', starts_at: '2026-12-20T18:00:00Z', ends_at: '2026-12-20T23:00:00Z' }];
  assert.equal(B.conflicts(items, { resource: 'salon', starts_at: '2026-12-20T23:30:00Z', ends_at: '2026-12-21T02:00:00Z' }, 60).length, 1);
  assert.equal(B.conflicts(items, { resource: 'salon', starts_at: '2026-12-21T01:00:00Z', ends_at: '2026-12-21T02:00:00Z' }, 60).length, 0);
});
test('gösterim itirazları', () => {
  assert.deepEqual(B.objections('Balkon hangi odadan açılıyor, aidat yüksek, fiyat pahalı'), ['fiyat', 'plan', 'bina']);
});
