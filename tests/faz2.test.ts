import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPriceItems, claimRows, fetchOrders, orderRows } from "../supabase/functions/_shared/orders.ts";
import { evalRules } from "../supabase/functions/_shared/rules.ts";

test("siparişler: 30 gün 14 günlük parçalarla çekilir", async () => {
  const urls: string[] = [];
  const fetchFn = (async (u: string) => { urls.push(u); return new Response(JSON.stringify({ content: [{ orderNumber: "1", orderDate: 0 }], totalPages: 1 })); }) as unknown as typeof fetch;
  const r = await fetchOrders({ sellerId: "1", key: "k", secret: "s" }, 30, { fetchFn, now: 30 * 86_400_000 });
  assert.equal(urls.length, 3);
  assert.equal(r.length, 3);
  for (const u of urls) { const q = new URL(u).searchParams; assert.ok(+q.get("endDate")! - +q.get("startDate")! <= 14 * 86_400_000); }
  assert.match(urls[0], /\/v2\/orders\?/);
});

test("sipariş satırı: gelir = brüt - satıcı indirimi", () => {
  const r = orderRows("s", [{ shipmentPackageId: 9, orderNumber: "A1", orderDate: 1, status: "Delivered", lines: [{ lineId: 3, barcode: "B", quantity: 2, lineUnitPrice: 100, lineGrossAmount: 200, lineSellerDiscount: 20, lineTyDiscount: 10, commission: 21 }] }]);
  assert.equal(r[0].revenue, 180); assert.equal(r[0].line_key, "9:3"); assert.equal(r[0].qty, 2);
});

test("iade satırı", () => {
  const r = claimRows("s", [{ claimId: "c", orderNumber: "A", claimDate: 0, items: [{ orderLine: { barcode: "B", price: 99 }, claimItems: [{ id: "i1", customerClaimItemReason: { name: "Beden küçük geldi", code: "X" }, claimItemStatus: { name: "Created" } }] }] }]);
  assert.equal(r[0].reason, "Beden küçük geldi"); assert.equal(r[0].item_id, "i1");
});

test("fiyat değişikliği: taban fiyat ve %50 sınırı", () => {
  const vars = [{ barcode: "A", sale_price: 100, list_price: 120, stock: 5, min_price: 90 }, { barcode: "B", sale_price: 100, list_price: null, stock: 5, min_price: null }];
  const r = buildPriceItems([{ barcode: "A", price: 85 }, { barcode: "A", price: 95 }, { barcode: "B", price: 160 }, { barcode: "B", stock: 7 }, { barcode: "Z", price: 1 }, { barcode: "B", stock: 1.5 }], vars);
  assert.deepEqual(r.items, [{ barcode: "A", salePrice: 95, listPrice: 120 }, { barcode: "B", quantity: 7 }]);
  assert.equal(r.errors.length, 4);
});

test("kurallar: stok, buybox, zarar, iade, bekleyen soru", () => {
  const a = evalRules([
    { id: "1", kind: "stock_low", params: { below: 3 }, on: true }, { id: "2", kind: "buybox_lost", params: {}, on: true },
    { id: "3", kind: "loss", params: {}, on: true }, { id: "4", kind: "return_spike", params: { pct: 20 }, on: true },
    { id: "5", kind: "question_wait", params: { hours: 12 }, on: true }, { id: "6", kind: "loss", params: {}, on: false }],
    [{ barcode: "A", title: "A", stock: 2, sale_price: 10, on_sale: true, net: -1, bb_order: 2, bb_price: 9 }, { barcode: "B", title: "B", stock: 50, sale_price: 10, on_sale: true, net: 3, bb_order: 1, bb_price: 10 }],
    { returns7: { B: 3 }, sold7: { B: 10 }, waitingHours: [1, 13, 30] });
  assert.deepEqual(a.map((x) => x.kind + ":" + x.ref), ["stock_low:A", "buybox_lost:A", "loss:A", "return_spike:B", "question_wait:q"]);
});
