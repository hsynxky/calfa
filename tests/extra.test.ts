import { test } from "node:test";
import assert from "node:assert/strict";
import { stockDays, weekly, weeklyHtml } from "../supabase/functions/automation/extra.ts";

test("stockDays: satış hızına göre kalan gün", () => {
  const r = stockDays([
    { barcode: "a", title: "A", stock: 10, on_sale: true },
    { barcode: "b", title: "B", stock: 100, on_sale: true },
    { barcode: "c", title: "C", stock: 5, on_sale: false },
    { barcode: "d", title: "D", stock: 3, on_sale: true },
  ], { a: 14, b: 7, c: 70 }, 7);
  assert.deepEqual(r.map((x) => [x.barcode, x.left]), [["a", 5]]);
});

test("weekly: ciro, net, iş önerisi", () => {
  const v = { barcode: "a", title: "A", sale_price: 100, min_price: null, cost: 120, commission: 20, vat_rate: 20, cargo_cost: 10, other_cost: 0, bb_order: 2, bb_price: 95, stock: 3, on_sale: true };
  const w = weekly([{ barcode: "a", product_name: "A", qty: 2, revenue: 200, status: "Delivered", order_number: "1" }, { barcode: "a", product_name: "A", qty: 1, revenue: 100, status: "Cancelled", order_number: "2" }], [], [v], 2);
  assert.equal(w.rev, 200); assert.equal(w.orders, 1); assert.ok(w.net! < 0);
  assert.match(w.job, /Zararına/); assert.deepEqual(w.bb, [0, 1]);
  assert.match(weeklyHtml("Örnek <Mağaza>", w, 2, "https://x"), /Örnek &lt;Mağaza&gt;/);
});
