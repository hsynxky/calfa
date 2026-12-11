// Kâr formülü. Panel (web/assets/panel.js) aynı formülü kullanır.

// Birim kâr. Bütün tutarlar KDV dahil TL. Komisyon KDV dahil satış fiyatı üzerinden alınır;
// komisyon, kargo ve diğer giderlerin faturaları %20 KDV'li kabul edilir ve indirilir.
export type ProfitIn = { price: number; cost: number; commission: number; vat: number; cargo?: number; other?: number };
export type ProfitOut = { commission: number; vatDue: number; net: number; margin: number; breakeven: number | null };

export function profit(i: ProfitIn): ProfitOut {
  const g = i.cargo ?? 0, o = i.other ?? 0, v = i.vat, k = i.commission;
  const kom = (i.price * k) / 100;
  const outVat = (i.price * v) / (100 + v);
  const inVat = (i.cost * v) / (100 + v) + ((kom + g + o) * 20) / 120;
  const vatDue = outVat - inVat;
  const net = i.price - i.cost - kom - g - o - vatDue;
  return { commission: kom, vatDue, net, margin: i.price ? net / i.price : 0, breakeven: priceFor(0, i) };
}

// Hedef marj (0.15 = %15) için gereken satış fiyatı. Ulaşılamıyorsa null.
export function priceFor(margin: number, i: Omit<ProfitIn, "price">): number | null {
  const v = i.vat, k = i.commission;
  const a = 1 - v / (100 + v) - (k / 100) * (5 / 6) - margin;
  if (a <= 0) return null;
  return ((i.cost * 100) / (100 + v) + ((i.cargo ?? 0) + (i.other ?? 0)) * (5 / 6)) / a;
}
