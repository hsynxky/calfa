// Trendyol onaylı ürünler (Product V2): https://developers.trendyol.com/v2.0/docs/product-filtering-approved-products-v2
// Başlık, açıklama, marka, kategori ve görseller içerik düzeyinde; barkod, fiyat, stok ve komisyon varyant düzeyinde.
import { tyRequest, type TyCreds } from "./trendyol.ts";

type Fetch = typeof fetch;
type Attr = { attributeName?: string; attributeValue?: string };
export type TyVariant = {
  barcode: string; commission?: number; vatRate?: number; onSale?: boolean; productUrl?: string;
  attributes?: Attr[]; stock?: { quantity?: number }; price?: { salePrice?: number; listPrice?: number };
  archived?: boolean; blacklisted?: boolean;
};
export type TyContent = {
  contentId: number | string; productMainId?: string; title: string; description?: string;
  brand?: { name?: string }; category?: { name?: string }; images?: { url?: string }[]; attributes?: Attr[]; variants?: TyVariant[];
};

export async function fetchApprovedProducts(
  c: TyCreds,
  opts: { base?: string; fetchFn?: Fetch; maxPages?: number; baseDelayMs?: number } = {},
): Promise<TyContent[]> {
  const out: TyContent[] = [];
  let token: string | undefined;
  for (let page = 0; page < (opts.maxPages ?? 50); page++) {
    const q = new URLSearchParams({ size: "100" });
    if (token) q.set("nextPageToken", token); else q.set("page", String(page));
    const r = (await tyRequest(c, `/integration/product/sellers/${encodeURIComponent(c.sellerId)}/products/approved?${q}`, { method: "GET" }, opts)) as {
      content?: TyContent[]; totalPages?: number; nextPageToken?: string;
    };
    out.push(...(r.content ?? []));
    if (!r.content?.length) break;
    if (r.nextPageToken) { token = r.nextPageToken; continue; }
    if (r.totalPages === undefined || page + 1 >= r.totalPages) break;
  }
  return out;
}

const attrMap = (a: Attr[] = []) => Object.fromEntries(a.filter((x) => x.attributeName).map((x) => [x.attributeName!, x.attributeValue ?? ""]));
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
// Açıklama HTML gelebilir; AI'a ve ekrana düz metin verilir.
export const plain = (h = "") => h.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|div)>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

// İçerikleri veritabanı satırlarına çevirir. products.ext_id = productMainId (soru API'si bunu döndürür).
export function toRows(storeId: string, list: TyContent[]) {
  const products: Record<string, unknown>[] = [];
  const variants: Record<string, unknown>[] = [];
  const now = new Date().toISOString();
  for (const c of list) {
    const ext = String(c.productMainId ?? c.contentId);
    const image = c.images?.find((i) => i.url)?.url ?? null;
    products.push({ store_id: storeId, ext_id: ext, title: c.title, description: plain(c.description ?? ""), attributes: attrMap(c.attributes),
      brand: c.brand?.name ?? null, category: c.category?.name ?? null, image, updated_at: now });
    for (const v of c.variants ?? []) {
      if (!v.barcode || v.archived || v.blacklisted) continue;
      variants.push({ store_id: storeId, barcode: v.barcode, content_id: ext, title: c.title,
        attrs: (v.attributes ?? []).filter((a) => a.attributeName).map((a) => [a.attributeName, a.attributeValue ?? ""]),
        sale_price: num(v.price?.salePrice), list_price: num(v.price?.listPrice), stock: num(v.stock?.quantity),
        commission: num(v.commission), vat_rate: num(v.vatRate), on_sale: v.onSale ?? null, product_url: v.productUrl ?? null, image, updated_at: now });
    }
  }
  return { products, variants };
}
