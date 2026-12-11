import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { fetchApprovedProducts, toRows } from "./products.ts";
import type { TyCreds } from "./trendyol.ts";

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
