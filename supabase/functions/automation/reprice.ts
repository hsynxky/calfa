// Buybox kaybedilince otomatik fiyat kuralı: karar mantığı (yan etkisiz, testli).
export type RV = { barcode: string; title: string; sale_price: number | null; min_price: number | null; cost: number | null; commission: number | null; vat_rate: number | null; cargo_cost: number | null; other_cost: number | null; bb_order: number | null; bb_price: number | null };
export type RParams = { step?: number; min_profit?: number; daily?: number; max_drop?: number };

export function unitNet(price: number, v: RV): number | null {
  if (v.cost == null || v.commission == null) return null;
  const vat = v.vat_rate ?? 20, g = v.cargo_cost ?? 0, o = v.other_cost ?? 0, kom = price * v.commission / 100;
  const vatDue = price * vat / (100 + vat) - (v.cost * vat / (100 + vat) + (kom + g + o) * 20 / 120);
  return price - v.cost - kom - g - o - vatDue;
}

export function planReprice(vars: RV[], p: RParams, recent: Set<string>, doneToday: number) {
  const step = Math.max(0.01, p.step ?? 1), minProfit = p.min_profit ?? 0, daily = Math.min(50, Math.max(1, p.daily ?? 10)), maxDrop = Math.min(30, Math.max(1, p.max_drop ?? 10));
  const out: { barcode: string; title: string; from: number; to: number; net: number }[] = [];
  for (const v of vars) {
    if (!v.bb_order || v.bb_order <= 1 || !v.bb_price || !v.sale_price || recent.has(v.barcode)) continue;
    const to = Math.round((v.bb_price - step) * 100) / 100;
    if (to <= 0 || to >= v.sale_price) continue;
    if ((v.sale_price - to) / v.sale_price > maxDrop / 100) continue;
    if (v.min_price != null && to < v.min_price) continue;
    const net = unitNet(to, v);
    if (net == null || net < minProfit) continue;
    out.push({ barcode: v.barcode, title: v.title, from: v.sale_price, to, net });
  }
  return out.sort((a, b) => (a.from - a.to) / a.from - (b.from - b.to) / b.from).slice(0, Math.max(0, daily - doneToday));
}

// İstanbul saatiyle sessiz saat
export function quiet(n: { quiet?: boolean; qf?: number; qt?: number }, now = Date.now()) {
  if (!n.quiet) return false;
  const h = new Date(now + 3 * 3_600_000).getUTCHours(), a = n.qf ?? 23, b = n.qt ?? 8;
  return a > b ? h >= a || h < b : h >= a && h < b;
}
