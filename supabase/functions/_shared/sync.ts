import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { fetchApprovedProducts, toRows } from "./products.ts";
import type { TyCreds } from "./trendyol.ts";
import { CANCELLED, claimRows, fetchBuybox, fetchClaims, fetchOrders, orderRows } from "./orders.ts";
import { evalRules, type Rule, type RVar } from "./rules.ts";
import { profit } from "./profit.ts";

// Ürünleri çeker, yazar; artık Trendyol'da olmayan varyantları siler. Maliyet alanlarına dokunmaz.
export async function syncProducts(db: SupabaseClient, storeId: string, c: TyCreds, base: string) {
  const list = await fetchApprovedProducts(c, { base });
  const { products, variants } = toRows(storeId, list);
  for (let i = 0; i < products.length; i += 500) {
    const { error } = await db.from("products").upsert(products.slice(i, i + 500), { onConflict: "store_id,ext_id" });
    if (error) throw new Error(error.message);
  }
  for (let i = 0; i < variants.length; i += 500) {
    const { error } = await db.from("variants").upsert(variants.slice(i, i + 500), { onConflict: "store_id,barcode" });
    if (error) throw new Error(error.message);
  }
  const keep = new Set(variants.map((v) => v.barcode as string));
  const { data: old } = await db.from("variants").select("barcode").eq("store_id", storeId);
  const gone = (old ?? []).map((r) => r.barcode as string).filter((b) => !keep.has(b));
  for (let i = 0; i < gone.length; i += 200) await db.from("variants").delete().eq("store_id", storeId).in("barcode", gone.slice(i, i + 200));
  await db.from("stores").update({ products_synced_at: new Date().toISOString() }).eq("id", storeId);
  return { products: products.length, variants: variants.length, removed: gone.length };
}


async function upsertAll(db: SupabaseClient, table: string, rows: Record<string, unknown>[], onConflict: string) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + 500), { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

export async function syncOrders(db: SupabaseClient, storeId: string, c: TyCreds, base: string) {
  const rows = orderRows(storeId, await fetchOrders(c, 30, { base }));
  await upsertAll(db, "order_lines", rows, "store_id,line_key");
  await db.from("stores").update({ orders_synced_at: new Date().toISOString() }).eq("id", storeId);
  return { lines: rows.length };
}

export async function syncClaims(db: SupabaseClient, storeId: string, c: TyCreds, base: string) {
  const rows = claimRows(storeId, await fetchClaims(c, 30, { base }));
  await upsertAll(db, "claims", rows, "store_id,item_id");
  return { claims: rows.length };
}

// Yalnızca satıştaki ve stoğu olan ürünlerin buybox durumu (en fazla 300 barkod).
export async function syncBuybox(db: SupabaseClient, storeId: string, c: TyCreds, base: string) {
  const { data: vs } = await db.from("variants").select("barcode").eq("store_id", storeId).neq("on_sale", false).gt("stock", 0).limit(300);
  const list = await fetchBuybox(c, (vs ?? []).map((v) => v.barcode as string), { base });
  const now = new Date().toISOString();
  await upsertAll(db, "buybox", list.map((b) => ({ store_id: storeId, barcode: b.barcode, buybox_order: b.buyboxOrder ?? null, buybox_price: b.buyboxPrice ?? null,
    second_price: b.secondBuyboxPrice ?? null, has_multiple: b.hasMultipleSeller ?? null, checked_at: now })), "store_id,barcode");
  await db.from("stores").update({ buybox_synced_at: now }).eq("id", storeId);
  return { buybox: list.length };
}

export async function runRules(db: SupabaseClient, storeId: string) {
  const { data: rules } = await db.from("rules").select("id, kind, params, on").eq("store_id", storeId).eq("on", true);
  if (!rules?.length) return { alerts: 0 };
  const [{ data: vs }, { data: bb }, { data: ol }, { data: cl }, { data: qs }] = await Promise.all([
    db.from("variants").select("barcode, title, attrs, stock, sale_price, on_sale, cost, cargo_cost, other_cost, commission, vat_rate").eq("store_id", storeId).limit(2000),
    db.from("buybox").select("barcode, buybox_order, buybox_price").eq("store_id", storeId),
    db.from("order_lines").select("barcode, qty, status").eq("store_id", storeId).gte("order_date", new Date(Date.now() - 7 * 86_400_000).toISOString()),
    db.from("claims").select("barcode").eq("store_id", storeId).gte("claim_date", new Date(Date.now() - 7 * 86_400_000).toISOString()),
    db.from("questions").select("asked_at").eq("store_id", storeId).in("status", ["new", "drafted", "needs_review", "failed"]),
  ]);
  const bbm = new Map((bb ?? []).map((b) => [b.barcode, b]));
  const vars: RVar[] = (vs ?? []).map((v) => {
    const b = bbm.get(v.barcode);
    const net = v.cost != null && v.sale_price != null && v.commission != null
      ? profit({ price: +v.sale_price, cost: +v.cost, commission: +v.commission, vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) }).net : null;
    const name = v.title + ((v.attrs as string[][])?.length ? " (" + (v.attrs as string[][]).map((a) => a[1]).join(", ") + ")" : "");
    return { barcode: v.barcode, title: name, stock: v.stock, sale_price: v.sale_price, on_sale: v.on_sale, net, bb_order: b?.buybox_order ?? null, bb_price: b?.buybox_price ?? null };
  });
  const sold7: Record<string, number> = {}, returns7: Record<string, number> = {};
  for (const l of ol ?? []) if (!CANCELLED.includes(l.status ?? "")) sold7[l.barcode] = (sold7[l.barcode] ?? 0) + l.qty;
  for (const c of cl ?? []) if (c.barcode) returns7[c.barcode] = (returns7[c.barcode] ?? 0) + 1;
  const waitingHours = (qs ?? []).map((q) => (Date.now() - new Date(q.asked_at).getTime()) / 3_600_000);
  const alerts = evalRules(rules as Rule[], vars, { sold7, returns7, waitingHours });
  if (alerts.length) await db.from("alerts").upsert(alerts.map((a) => ({ store_id: storeId, ...a })), { onConflict: "store_id,kind,ref,day", ignoreDuplicates: true });
  return { alerts: alerts.length };
}
