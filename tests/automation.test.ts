import { test } from "node:test";
import assert from "node:assert/strict";
import { planReprice, quiet, unitNet } from "../supabase/functions/automation/reprice.ts";

const base = { barcode: "1", title: "Gömlek", sale_price: 549, min_price: null, cost: 220, commission: 21, vat_rate: 20, cargo_cost: 40, other_cost: 0, bb_order: 2, bb_price: 529 };
test("buybox başkasındaysa adım kadar altına iner", () => {
  const r = planReprice([base], { step: 1 }, new Set(), 0);
  assert.equal(r.length, 1); assert.equal(r[0].to, 528);
  assert.ok(Math.abs(r[0].net - unitNet(528, base)!) < 1e-9);
});
test("taban fiyat, en az kâr, azami düşüş ve bekleme süresi korunur", () => {
  assert.equal(planReprice([{ ...base, min_price: 535 }], {}, new Set(), 0).length, 0);
  assert.equal(planReprice([base], { min_profit: 500 }, new Set(), 0).length, 0);
  assert.equal(planReprice([{ ...base, bb_price: 400 }], { max_drop: 10 }, new Set(), 0).length, 0);
  assert.equal(planReprice([base], {}, new Set(["1"]), 0).length, 0);
  assert.equal(planReprice([{ ...base, cost: null }], {}, new Set(), 0).length, 0);
  assert.equal(planReprice([{ ...base, bb_order: 1 }], {}, new Set(), 0).length, 0);
});
test("günlük sınır", () => {
  const many = Array.from({ length: 5 }, (_, i) => ({ ...base, barcode: String(i) }));
  assert.equal(planReprice(many, { daily: 3 }, new Set(), 1).length, 2);
});
test("sessiz saat İstanbul saatine göre", () => {
  const at = (h: number) => Date.UTC(2026, 11, 11, (h - 3 + 24) % 24, 0);
  assert.equal(quiet({ quiet: true, qf: 23, qt: 8 }, at(2)), true);
  assert.equal(quiet({ quiet: true, qf: 23, qt: 8 }, at(12)), false);
  assert.equal(quiet({ quiet: false }, at(2)), false);
});
