import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../web/assets/biz-core2.js');
const B = (globalThis as any).CALFA_BIZ2;
const NOW = new Date('2026-12-12T10:00:00');

test('sipariş okuyucu: koli, stok, belirsiz ve eski fiyat (PDF örneği)', () => {
  const cat = [{ code: 'K-10', name: 'Koli bandı şeffaf', price: 45, case_qty: 12, stock: 500 }, { code: 'S-20', name: 'Streç film', price: 120, case_qty: 6, stock: 4 },
    { code: 'MK-07B', name: 'Mukavva kutu beyaz küçük', price: 8, case_qty: 1 }, { code: 'MK-07L', name: 'Mukavva kutu beyaz büyük', price: 11, case_qty: 1 }];
  const lines = B.parseOrderText('K-10;Koli bandı;25;40\nS-20;Streç film;6;120\nMK-07 beyaz 10 adet');
  assert.equal(lines.length, 3);
  const r = B.readOrder(lines, cat);
  const [a, b, c] = r.lines;
  assert.equal(a.status, 'koli'); assert.deepEqual(a.options.map((o: any) => [o.qty, o.total]), [[24, 1080], [36, 1620]]);
  assert.ok(a.issues.some((x: string) => /Eski fiyat/.test(x)));
  assert.equal(b.status, 'stok');
  assert.equal(c.status, 'belirsiz'); assert.equal(c.cands.length, 2);
});
test('aynı belge iki kez: özet aynı', () => {
  assert.equal(B.docHash('K-10  25\nS-20 6'), B.docHash('k-10 25 s-20   6'));
});
test('mesajdan işe: niyet, tarih, eksik bilgi', () => {
  const m = B.extractMessage('Merhaba, salon için 3 metre tül perde fiyatı ne kadar? Cuma günü montaj olur mu? 0532 111 22 33', NOW);
  assert.equal(m.intent, 'teklif'); assert.equal(m.date, '2026-12-18'); assert.equal(m.phone, '05321112233');
  assert.ok(m.missing.includes('Adres ya da ilçe'));
  const j = B.matchJob(m, [{ id: 1, phone: '0532 111 22 33', status: 'acik' }, { id: 2, phone: '0500', status: 'acik' }]);
  assert.equal(j[0].job.id, 1);
});
test('söz takibi: istek ile taahhüt ayrılır', () => {
  assert.equal(B.classifyPromise('Cuma montaj mümkün mü?').kind, 'istek');
  const c = B.classifyPromise("Cuma 14.00'te ekibi göndereceğiz");
  assert.equal(c.kind, 'taahhut'); assert.equal(c.time, '14:00');
  assert.equal(B.promiseCheck({ date: '2026-12-18', ref: 'T-1' }, [{ ref: 'T-1', date: '2026-12-19' }], '2026-12-12').st, 'celiski');
  assert.equal(B.promiseCheck({ date: '2026-12-18', ref: 'T-1' }, [], '2026-12-12').st, 'plansiz');
});
test('tedarikçi kıyas: kapıya maliyet (PDF örneği)', () => {
  const r = B.landed([{ supplier: 'A', unit_price: 95, shipping: 1000, vat_included: false }, { supplier: 'B', unit_price: 99, ship_included: true, vat_included: false }], 100);
  assert.equal(r.best.supplier, 'B'); assert.equal(r.best.total, 9900); assert.equal(r.rows[0].total, 10500);
  assert.match(r.note, /600 TL/);
  const h = B.landed([{ supplier: 'C', unit_price: 3, currency: 'EUR' }], 10);
  assert.equal(h.held.length, 1);
});
test('üçlü kontrol: 100 sipariş, 96 teslim, 100 fatura', () => {
  const r = B.threeWay([{ code: 'X', qty: 100, price: 10 }], [{ code: 'X', qty: 96 }], [{ code: 'X', qty: 100, price: 10 }]);
  assert.equal(r.lines[0].st, 'acik'); assert.equal(r.open_units, 4); assert.equal(r.open_amount, 40);
});
test('katalog denetimi: çelişki, eksik, süresi geçmiş fiyat', () => {
  const r = B.catalogDiff([{ name: 'Site', rows: [{ code: 'G1', size: '40x60', price: 100, price_until: '2026-11-30' }] }, { name: 'Pazaryeri', rows: [{ code: 'G1', size: '45x60', price: 100 }, { code: 'G2', price: 5 }] }], '2026-12-12');
  assert.equal(r.byKind.celiski, 1); assert.equal(r.byKind.eksik, 1); assert.equal(r.byKind.tarih, 1);
});
test('şartname: zorunlu maddeler ve sayfa', () => {
  const r = B.splitRfp('Sayfa 1\nÜrünler 30 gün içinde teslim edilmelidir. Firma tanıtımı.\nSayfa 3\nISO 9001 sertifikası zorunludur.');
  assert.equal(r.length, 2); assert.equal(r[0].cat, 'teslim'); assert.equal(r[1].page, 3); assert.equal(r[1].cat, 'belge');
});
test('menü kârı: birim dönüşümü, maliyet farkı (PDF örneği)', () => {
  const rc = B.recipeCost([{ item: 'Un', qty: 200, unit: 'g' }, { item: 'Yumurta', qty: 2, unit: 'adet' }, { item: 'Süt', qty: 1, unit: 'bardak' }], { un: { price: 30, unit: 'kg' }, yumurta: { price: 5, unit: 'adet' } });
  assert.equal(rc.cost, 16); assert.equal(rc.miss.length, 1);
  const s = B.costShift(42, 48, 600); assert.equal(s.monthly, 3600); assert.match(s.text, /3\.600 TL azalır/);
  const m = B.menuMatrix([{ contrib: 100, sold: 100 }, { contrib: 20, sold: 100 }, { contrib: 100, sold: 5 }, { contrib: 10, sold: 5 }]);
  assert.deepEqual(m.map((x: any) => x.grp), ['yildiz', 'is_ati', 'bilmece', 'zayif']);
});
test('misafir masası: gece girişi ve bebek yatağı iki görev', () => {
  const r = B.guestSplit('03.00’te giriş mümkün mü, bebek yatağı hazır olur mu?', [{ topic: 'Giriş saati', keys: 'giriş check-in', text: 'Giriş 14.00' }]);
  assert.deepEqual(r.tasks.map((x: any) => x.dept), ['resepsiyon', 'kat']); assert.ok(r.needsConfirm); assert.equal(r.policies.length, 1);
  assert.equal(B.guestSplit('Can we arrive at 3 am?', []).lang, 'en');
});
test('reklamdan kâra: tekrar başvuru ayrılır, harcama düşülür', () => {
  const r = B.adProfit([{ campaign: 'K1', phone: '5321' }, { campaign: 'K1', phone: '5321' }, { campaign: 'K1', phone: '5322' }], [{ id: 1, phone: '5321', status: 'bitti', contrib: 3000 }], { K1: 1000 });
  assert.equal(r.dup, 1); assert.equal(r.rows[0].net, 2000); assert.equal(r.rows[0].match, 50);
});
test('yenileme: kullanılmamış ders önce', () => {
  const r = B.renewals([{ name: 'A', end: '2026-12-20', left_sessions: 4 }, { name: 'B', end: '2026-12-15', left_sessions: 0 }], '2026-12-12');
  assert.equal(r[0].name, 'A'); assert.equal(r[0].tasks[0].k, 'ders'); assert.equal(r[1].tasks[0].k, 'yenile');
});
test('ekip rehberi: kaynaklı cevap, çelişki, test', () => {
  const docs = [{ title: 'İade kuralı', version: 2, body: 'İade süresi: 14 gün\n\nKargo ücreti alıcıya aittir.' }, { title: 'SSS', version: 1, body: 'İade süresi: 30 gün' }];
  assert.equal(B.guideSearch('iade süresi kaç gün', docs)[0].doc, 'İade kuralı');
  assert.equal(B.guideConflicts(docs).filter((x: any) => x.k === 'celiski').length, 1);
  assert.equal(B.guideTest({ q: 'kargo ücreti kimde', expect: 'alıcıya' }, docs).ok, true);
});
test('şube kontrolü: raf fiyatı farkı ve eski kanıt', () => {
  const r = B.branchStatus({ items: [{ t: 'Raf etiketi', price: 50 }, { t: 'Açılış', max_age_days: 1 }, { t: 'Vitrin' }] }, { 0: { photo: 'x', price: 55 }, 1: { photo: 'x', at: '2026-12-09' } }, '2026-12-12');
  assert.deepEqual(r.map((x: any) => x.st), ['duzelt', 'eski', 'eksik']);
});
test('parti takibi: alıcılar ve kapsama', () => {
  const r = B.lotTrace('L-7', [{ lot: 'L-7', qty: 100 }], [{ lot: 'L-7', buyer: 'Örnek Market', qty: 60, date: '2026-12-01' }, { lot: 'L-7', buyer: 'Örnek Kafe', qty: 20, date: '2026-12-02' }]);
  assert.equal(r.buyers.length, 2); assert.equal(r.coverage, 80); assert.equal(r.gap, 20);
});
test('tur paketleyici: sezon kesişimi, çocuk, döviz', () => {
  const rates = [{ service: 'Otel A', type: 'otel', from: '2027-06-01', to: '2027-06-15', price: 100, currency: 'EUR', per: 'kisi', child_pct: 50, single_supp: 30 }, { service: 'Otel A', type: 'otel', from: '2027-06-16', to: '2027-09-30', price: 120, currency: 'EUR', per: 'kisi', child_pct: 50, single_supp: 30 }];
  const r = B.tourQuote(rates, { start: '2027-06-14', nights: 3, adults: 2, children: 1, singles: 0, items: [{ service: 'Otel A' }], fx_date: '2027-06-01' }, { EUR: 40 });
  assert.equal(r.lines[0].total_cur, 100 * 2.5 * 2 + 120 * 2.5); assert.equal(r.total, 800 * 40);
  const w = B.tourQuote(rates, { start: '2027-05-31', nights: 2, adults: 2, items: [{ service: 'Otel A' }] }, {});
  assert.ok(w.warn.some((x: string) => /dönemi yok/.test(x)) && w.warn.some((x: string) => /kuru/.test(x)));
});
