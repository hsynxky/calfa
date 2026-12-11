import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchFinance, finRows } from "../supabase/functions/_shared/finance.ts";

const C = { sellerId: "7", key: "k", secret: "s" };
test("hakediş: 30 gün en fazla 15 günlük parçalarla, tür başına çekilir", async () => {
  const urls: string[] = [];
  const fetchFn = (async (u: string, init: RequestInit) => { urls.push(u); assert.equal((init.headers as Record<string, string>).storeFrontCode, "TR"); return new Response(JSON.stringify({ content: [{ id: urls.length, transactionDate: 1 }], totalPages: 1 })); }) as unknown as typeof fetch;
  const r = await fetchFinance(C, "settlements", ["Sale", "Return"], 30, { fetchFn, now: 30 * 86_400_000 });
  assert.equal(urls.length, 4);
  for (const u of urls) { const q = new URL(u).searchParams; assert.ok(+q.get("endDate")! - +q.get("startDate")! < 15 * 86_400_000); assert.match(u, /\/integration\/finance\/che\/sellers\/7\/settlements\?/); }
  assert.equal(r[0].transactionType, "Sale"); assert.equal(r[3].transactionType, "Return");
});
test("hakediş: desteklenmeyen tür (400) atlanır, diğerleri devam eder", async () => {
  const fetchFn = (async (u: string) => new URL(u).searchParams.get("transactionType") === "Bad" ? new Response("bad", { status: 400 }) : new Response(JSON.stringify({ content: [{ id: 1 }], totalPages: 1 }))) as unknown as typeof fetch;
  const r = await fetchFinance(C, "otherfinancials", ["Bad", "PaymentOrder"], 10, { fetchFn, now: 10 * 86_400_000 });
  assert.equal(r.length, 1); assert.equal(r[0].transactionType, "PaymentOrder");
});
test("hakediş: 401 hatası yukarı iletilir", async () => {
  const fetchFn = (async () => new Response("no", { status: 401 })) as unknown as typeof fetch;
  await assert.rejects(fetchFinance(C, "settlements", ["Sale"], 10, { fetchFn, now: 10 * 86_400_000 }));
});
test("hakediş satırı: alanlar ve tekrar eden kayıt", () => {
  const x = { id: "a1", transactionDate: 0, transactionType: "Sale", barcode: "B", orderNumber: "O1", credit: 100, debt: 0, commissionRate: 20, commissionAmount: 20, sellerRevenue: 80, paymentDate: 86_400_000, shipmentPackageId: 55 };
  const r = finRows("s", [x, x], "settlement");
  assert.equal(r.length, 1);
  assert.equal(r[0].tx_id, "a1"); assert.equal(r[0].package_id, "55"); assert.equal(r[0].seller_revenue, 80); assert.equal(r[0].payment_date, new Date(86_400_000).toISOString());
});
