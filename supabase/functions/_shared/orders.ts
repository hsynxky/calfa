// Siparişler (Order V2) ve iadeler (claims). Belgeler:
// https://developers.trendyol.com/v2.0/docs/get-order-packages-getshipmentpackages
// https://developers.trendyol.com/v2.0/docs/getting-returned-orders-getclaims
import { tyRequest, type TyCreds } from "./trendyol.ts";

type Fetch = typeof fetch;
type Opts = { base?: string; fetchFn?: Fetch; baseDelayMs?: number };
const DAY = 86_400_000;
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export type TyLine = { lineId?: number | string; id?: number | string; barcode?: string; productName?: string; quantity?: number; lineUnitPrice?: number; lineGrossAmount?: number;
  lineSellerDiscount?: number; lineTyDiscount?: number; commission?: number; vatRate?: number; orderLineItemStatusName?: string; price?: number; amount?: number; discount?: number };
export type TyPackage = { shipmentPackageId?: number | string; id?: number | string; orderNumber: string; orderDate: number; status?: string; shipmentPackageStatus?: string; cargoProviderName?: string; lines?: TyLine[] };

// Son `days` gün (en fazla 30). API tek istekte en fazla 14 günlük aralık kabul ediyor.
export async function fetchOrders(c: TyCreds, days = 30, opts: Opts & { now?: number } = {}): Promise<TyPackage[]> {
  const out: TyPackage[] = [];
  const end = opts.now ?? Date.now();
  let from = end - Math.min(days, 30) * DAY;
  while (from < end) {
    const to = Math.min(from + 14 * DAY, end);
    for (let page = 0; page < 100; page++) {
      const q = new URLSearchParams({ startDate: String(from), endDate: String(to), page: String(page), size: "200", orderByField: "CreatedDate", orderByDirection: "ASC" });
      const r = (await tyRequest(c, `/integration/order/sellers/${encodeURIComponent(c.sellerId)}/v2/orders?${q}`, { method: "GET" }, opts)) as { content?: TyPackage[]; totalPages?: number };
      out.push(...(r.content ?? []));
      if (!r.content?.length || r.totalPages === undefined || page + 1 >= r.totalPages) break;
    }
    from = to;
  }
  return out;
}

// Satıcının geliri = brüt tutar - satıcı indirimi (Trendyol'un karşıladığı indirim satıcıdan düşmez).
export function orderRows(storeId: string, pk: TyPackage[]) {
  const rows: Record<string, unknown>[] = [];
  for (const p of pk) {
    const pkg = String(p.shipmentPackageId ?? p.id ?? p.orderNumber);
    (p.lines ?? []).forEach((l, i) => {
      if (!l.barcode) return;
      const qty = n(l.quantity) ?? 1;
      const unit = n(l.lineUnitPrice) ?? n(l.price) ?? 0;
      const gross = n(l.lineGrossAmount) ?? n(l.amount) ?? unit * qty;
      const sellerDisc = n(l.lineSellerDiscount) ?? n(l.discount) ?? 0;
      rows.push({ store_id: storeId, line_key: `${pkg}:${l.lineId ?? l.id ?? i}`, order_number: p.orderNumber, package_id: pkg,
        order_date: new Date(p.orderDate).toISOString(), status: l.orderLineItemStatusName ?? p.shipmentPackageStatus ?? p.status ?? null,
        barcode: l.barcode, product_name: l.productName ?? null, qty, gross, seller_discount: sellerDisc, revenue: Math.max(gross - sellerDisc, 0),
        commission: n(l.commission), vat_rate: n(l.vatRate), cargo_provider: p.cargoProviderName ?? null, updated_at: new Date().toISOString() });
    });
  }
  return rows;
}
export const CANCELLED = ["Cancelled", "UnSupplied", "Returned", "UnDelivered"];

export type TyClaim = { id?: string; claimId?: string; orderNumber: string; claimDate: number; lastModifiedDate?: number;
  items?: { orderLine?: { barcode?: string; productName?: string; price?: number }; claimItems?: { id: string; customerClaimItemReason?: { name?: string; code?: string }; claimItemStatus?: { name?: string }; customerNote?: string; note?: string }[] }[] };

export async function fetchClaims(c: TyCreds, days = 30, opts: Opts & { now?: number } = {}): Promise<TyClaim[]> {
  const out: TyClaim[] = [];
  const end = opts.now ?? Date.now();
  for (let page = 0; page < 50; page++) {
    const q = new URLSearchParams({ startDate: String(end - days * DAY), endDate: String(end), page: String(page), size: "100" });
    const r = (await tyRequest(c, `/integration/order/sellers/${encodeURIComponent(c.sellerId)}/claims?${q}`, { method: "GET" }, opts)) as { content?: TyClaim[]; totalPages?: number };
    out.push(...(r.content ?? []));
    if (!r.content?.length || r.totalPages === undefined || page + 1 >= r.totalPages) break;
  }
  return out;
}

export function claimRows(storeId: string, cl: TyClaim[]) {
  const rows: Record<string, unknown>[] = [];
  for (const c of cl) for (const it of c.items ?? []) for (const ci of it.claimItems ?? []) {
    rows.push({ store_id: storeId, item_id: String(ci.id), claim_id: String(c.claimId ?? c.id ?? ""), order_number: c.orderNumber,
      claim_date: new Date(c.claimDate).toISOString(), barcode: it.orderLine?.barcode ?? null, product_name: it.orderLine?.productName ?? null,
      price: n(it.orderLine?.price), reason: ci.customerClaimItemReason?.name ?? null, reason_code: ci.customerClaimItemReason?.code ?? null,
      status: ci.claimItemStatus?.name ?? null, customer_note: (ci.customerNote ?? "").slice(0, 1000) || null, updated_at: new Date().toISOString() });
  }
  return rows;
}

// Buybox (en fazla 10 barkod/istek). https://developers.trendyol.com/v3.0/docs/12-product-buybox-check
export type Buybox = { barcode: string; buyboxOrder?: number; buyboxPrice?: number; hasMultipleSeller?: boolean; secondBuyboxPrice?: number };
export async function fetchBuybox(c: TyCreds, barcodes: string[], opts: Opts = {}): Promise<Buybox[]> {
  const out: Buybox[] = [];
  for (let i = 0; i < barcodes.length; i += 10) {
    const r = (await tyRequest(c, `/integration/product/sellers/${encodeURIComponent(c.sellerId)}/products/buybox-information`,
      { method: "POST", body: JSON.stringify({ barcodes: barcodes.slice(i, i + 10) }), headers: { storeFrontCode: "TR" } }, opts)) as { buyboxInfo?: Buybox[] };
    out.push(...(r.buyboxInfo ?? []));
  }
  return out;
}

// Fiyat/stok güncelleme. https://developers.trendyol.com/v2.0/docs/stock-and-price-update-updatepriceandinventory
export type PriceItem = { barcode: string; quantity?: number; salePrice?: number; listPrice?: number };
export async function postPriceInventory(c: TyCreds, items: PriceItem[], opts: Opts = {}): Promise<string> {
  const r = (await tyRequest(c, `/integration/inventory/sellers/${encodeURIComponent(c.sellerId)}/products/price-and-inventory`,
    { method: "POST", body: JSON.stringify({ items }) }, { ...opts, retries: 1 })) as { batchRequestId?: string };
  if (!r.batchRequestId) throw new Error("batchRequestId yok");
  return r.batchRequestId;
}
export async function getBatch(c: TyCreds, id: string, opts: Opts = {}) {
  return (await tyRequest(c, `/integration/product/sellers/${encodeURIComponent(c.sellerId)}/products/batch-requests/${encodeURIComponent(id)}`, { method: "GET" }, opts)) as {
    status?: string; items?: { requestItem?: { barcode?: string }; status?: string; failureReasons?: string[] }[]; failedItemCount?: number; itemCount?: number };
}

// Satıcının istediği değişikliği doğrular; Trendyol'a gidecek kalemleri döndürür.
export type Change = { barcode: string; price?: number; stock?: number };
export type VarRow = { barcode: string; sale_price: number | null; list_price: number | null; stock: number | null; min_price: number | null };
export function buildPriceItems(changes: Change[], vars: VarRow[]): { items: PriceItem[]; errors: string[] } {
  const by = new Map(vars.map((v) => [v.barcode, v]));
  const items: PriceItem[] = [], errors: string[] = [];
  if (changes.length > 1000) errors.push("Tek seferde en fazla 1000 ürün gönderilebilir.");
  for (const ch of changes.slice(0, 1000)) {
    const v = by.get(ch.barcode);
    if (!v) { errors.push(`${ch.barcode}: ürün bulunamadı`); continue; }
    const it: PriceItem = { barcode: ch.barcode };
    if (ch.price != null) {
      const p = Math.round(ch.price * 100) / 100;
      if (!(p > 0) || p > 1_000_000) { errors.push(`${ch.barcode}: geçersiz fiyat`); continue; }
      if (v.min_price != null && p < v.min_price) { errors.push(`${ch.barcode}: ${p} TL, belirlediğin taban fiyatın (${v.min_price} TL) altında`); continue; }
      if (v.sale_price && Math.abs(p - v.sale_price) / v.sale_price > 0.5) { errors.push(`${ch.barcode}: fiyat tek seferde %50'den fazla değiştirilemez`); continue; }
      it.salePrice = p; it.listPrice = Math.max(p, v.list_price ?? p);
    }
    if (ch.stock != null) {
      if (!Number.isInteger(ch.stock) || ch.stock < 0 || ch.stock > 20000) { errors.push(`${ch.barcode}: geçersiz stok`); continue; }
      it.quantity = ch.stock;
    }
    if (it.salePrice == null && it.quantity == null) continue;
    items.push(it);
  }
  return { items, errors };
}
