import { test } from "node:test";
import assert from "node:assert/strict";
import { profit, priceFor, buildAskPrompt, buildListingPrompt, checkListing } from "../supabase/functions/_shared/tools.ts";
import { toRows, plain } from "../supabase/functions/_shared/products.ts";

test("kâr: başabaş fiyatta net sıfır", () => {
  const base = { cost: 210, commission: 21, vat: 10, cargo: 45, other: 0 };
  const be = priceFor(0, base)!;
  assert.ok(Math.abs(profit({ ...base, price: be }).net) < 1e-9);
  const p15 = priceFor(0.15, base)!;
  assert.ok(Math.abs(profit({ ...base, price: p15 }).margin - 0.15) < 1e-9);
});

test("kâr: elle hesaplanan örnek", () => {
  // 549 TL, %20 KDV, maliyet 210, komisyon %21, kargo 45
  const r = profit({ price: 549, cost: 210, commission: 21, vat: 20, cargo: 45 });
  const kom = 549 * 0.21, outV = 549 / 6, inV = 210 / 6 + (kom + 45) / 6;
  assert.ok(Math.abs(r.net - (549 - 210 - kom - 45 - (outV - inV))) < 1e-9);
  assert.ok(r.net > 0 && r.net < 549);
});

test("kâr: ulaşılamaz marj null döner", () => {
  assert.equal(priceFor(0.95, { cost: 10, commission: 30, vat: 20 }), null);
});

test("ürün senkronu: içerik ve varyantlar satıra döner, arşivliler atlanır", () => {
  const r = toRows("s1", [{ contentId: 5, productMainId: "PM1", title: "Gömlek", description: "<p>Keten&nbsp;gömlek</p><ul><li>Bej</li></ul>",
    brand: { name: "Marka" }, category: { name: "Gömlek" }, images: [{ url: "https://x/1.jpg" }], attributes: [{ attributeName: "Kumaş", attributeValue: "Keten" }],
    variants: [
      { barcode: "B1", commission: 21, vatRate: 10, price: { salePrice: 549, listPrice: 699 }, stock: { quantity: 3 }, attributes: [{ attributeName: "Beden", attributeValue: "L" }] },
      { barcode: "B2", archived: true },
    ] }]);
  assert.equal(r.products[0].ext_id, "PM1");
  assert.equal(r.products[0].description, "Keten gömlek\nBej");
  assert.deepEqual(r.products[0].attributes, { "Kumaş": "Keten" });
  assert.equal(r.variants.length, 1);
  assert.equal(r.variants[0].sale_price, 549);
  assert.deepEqual(r.variants[0].attrs, [["Beden", "L"]]);
  assert.equal(plain("a<br>b"), "a\nb");
});

test("istemler: soru ve not kısıtlı, kâr bağlama giriyor", () => {
  const p = buildAskPrompt("x".repeat(5000), [{ barcode: "B1", title: "Gömlek", sale_price: 549, stock: 3, commission: 21, vat_rate: 20, cost: 210, cargo_cost: 45, other_cost: 0, on_sale: true }], { bekleyen: 2 });
  assert.match(p, /birim kâr \d+\.\d\d TL/);
  assert.ok(p.length < 2000);
  assert.doesNotMatch(buildListingPrompt({ title: "T" }), /satici_notu/);
  assert.equal(checkListing({ title: "a".repeat(150), description: "d", issues: ["x"], missing: [], keywords: [] }).title.length, 100);
  assert.throws(() => checkListing({ title: 1 }));
});

import { checkNewListing, buildNewListingPrompt } from "../supabase/functions/_shared/newlisting.ts";
test("checkNewListing: kırpar ve özellikleri temizler", () => {
  const o = checkNewListing({ title: " Keten gömlek ".padEnd(150, "x"), description: "Açıklama", category: "Giyim > Gömlek", attributes: [{ name: "Renk", value: "Bej" }, { value: "adsız" }, null], keywords: ["a", "b"], verify: ["Kontrol et: kumaş oranı"], photo_tips: ["1", "2", "3", "4"] });
  assert.equal(o.title.length, 100); assert.deepEqual(o.attributes, [{ name: "Renk", value: "Bej" }]); assert.equal(o.photo_tips.length, 3);
  assert.throws(() => checkNewListing({ title: 1 }));
  assert.match(buildNewListingPrompt("  %100 pamuk  "), /<satici_notu>\n%100 pamuk\n<\/satici_notu>/);
});
