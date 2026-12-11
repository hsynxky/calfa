// Cari hesap ekstresi (hakediş) entegrasyonu.
// https://developers.trendyol.com/v2.0/docs/current-account-statement-integration
// Tek istekte en fazla 15 günlük aralık; kayıtlar sipariş teslim edildikten sonra oluşur.
import { tyRequest, type TyCreds } from "./trendyol.ts";

type Fetch = typeof fetch;
type Opts = { base?: string; fetchFn?: Fetch; baseDelayMs?: number; now?: number };
const DAY = 86_400_000;
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export const SETTLEMENT_TYPES = ["Sale", "Return", "Discount", "DiscountCancel", "Coupon", "CouponCancel", "ProvisionPositive", "ProvisionNegative"];
export const OTHER_TYPES = ["PaymentOrder", "DeductionInvoices", "Stoppage", "ReturnInvoice", "CommissionAgreementInvoice", "CashAdvance"];

export type TyFin = { id?: string | number; transactionDate?: number; barcode?: string | null; transactionType?: string; receiptId?: number | string | null;
  description?: string | null; debt?: number; credit?: number; paymentPeriod?: number | null; commissionRate?: number | null; commissionAmount?: number | null;
  sellerRevenue?: number | null; orderNumber?: string | null; paymentOrderId?: number | string | null; paymentDate?: number | null; shipmentPackageId?: number | string | null };

// Bir uç nokta için bir tür; 15 günlük parçalar, sayfa sayfa. Bir tür desteklenmezse (400) atlanır.
export async function fetchFinance(c: TyCreds, kind: "settlements" | "otherfinancials", types: string[], days = 30, opts: Opts = {}): Promise<TyFin[]> {
  const out: TyFin[] = [];
  const end = opts.now ?? Date.now();
  for (const t of types) {
    let from = end - days * DAY;
    try {
      while (from < end) {
        const to = Math.min(from + 15 * DAY - 1, end);
        for (let page = 0; page < 40; page++) {
          const q = new URLSearchParams({ startDate: String(from), endDate: String(to), transactionType: t, page: String(page), size: "1000", supplierId: c.sellerId });
          const r = (await tyRequest(c, `/integration/finance/che/sellers/${encodeURIComponent(c.sellerId)}/${kind}?${q}`, { method: "GET", headers: { storeFrontCode: "TR" } }, opts)) as { content?: TyFin[]; totalPages?: number };
          out.push(...(r.content ?? []).map((x) => ({ ...x, transactionType: x.transactionType ?? t })));
          if (!r.content?.length || r.totalPages === undefined || page + 1 >= r.totalPages) break;
        }
        from = to + 1;
      }
    } catch (e) {
      // Bu hesapta olmayan ya da adı değişmiş bir tür bütün senkronu bozmasın.
      if ((e as { status?: number }).status === 400) continue;
      throw e;
    }
  }
  return out;
}

export function finRows(storeId: string, list: TyFin[], kind: "settlement" | "other") {
  const seen = new Set<string>();
  const rows: Record<string, unknown>[] = [];
  for (const x of list) {
    const type = x.transactionType ?? "?";
    const id = String(x.id ?? `${x.orderNumber ?? ""}:${x.barcode ?? ""}:${x.transactionDate ?? ""}:${x.receiptId ?? ""}`);
    const key = id + "|" + type;
    if (seen.has(key)) continue; seen.add(key);
    rows.push({ store_id: storeId, tx_id: id, tx_type: type, kind, tx_date: new Date(x.transactionDate ?? 0).toISOString(),
      barcode: x.barcode ?? null, order_number: x.orderNumber ?? null, package_id: x.shipmentPackageId != null ? String(x.shipmentPackageId) : null,
      description: (x.description ?? "").slice(0, 300) || null, debt: n(x.debt) ?? 0, credit: n(x.credit) ?? 0,
      commission_rate: n(x.commissionRate), commission_amount: n(x.commissionAmount), seller_revenue: n(x.sellerRevenue),
      payment_date: x.paymentDate ? new Date(x.paymentDate).toISOString() : null, payment_order_id: x.paymentOrderId != null ? String(x.paymentOrderId) : null,
      payment_period: n(x.paymentPeriod), updated_at: new Date().toISOString() });
  }
  return rows;
}
