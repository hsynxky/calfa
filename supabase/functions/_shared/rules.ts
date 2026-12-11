// Otomatik kurallar: veriye bakıp uyarı üretir. Fiyat ya da stok değiştirmez.
export type Rule = { id: string; kind: "stock_low" | "buybox_lost" | "loss" | "return_spike" | "question_wait"; params: Record<string, number>; on: boolean };
export type RVar = { barcode: string; title: string; stock: number | null; sale_price: number | null; on_sale: boolean | null; net: number | null; bb_order: number | null; bb_price: number | null };
export type Alert = { rule_id: string; kind: string; ref: string; title: string; body: string };

export function evalRules(rules: Rule[], vars: RVar[], ctx: { returns7: Record<string, number>; sold7: Record<string, number>; waitingHours: number[] }): Alert[] {
  const out: Alert[] = [];
  for (const r of rules) {
    if (!r.on) continue;
    if (r.kind === "stock_low") {
      const lim = r.params.below ?? 5;
      for (const v of vars) if (v.on_sale !== false && v.stock != null && v.stock <= lim)
        out.push({ rule_id: r.id, kind: r.kind, ref: v.barcode, title: `Stok azaldı: ${v.title}`, body: `Stok ${v.stock} adet (sınır ${lim}).` });
    } else if (r.kind === "buybox_lost") {
      for (const v of vars) if (v.bb_order != null && v.bb_order > 1)
        out.push({ rule_id: r.id, kind: r.kind, ref: v.barcode, title: `Buybox kaybedildi: ${v.title}`, body: `Sıran ${v.bb_order}. Buybox fiyatı ${v.bb_price ?? "-"} TL, senin fiyatın ${v.sale_price ?? "-"} TL.` });
    } else if (r.kind === "loss") {
      for (const v of vars) if (v.net != null && v.net < 0)
        out.push({ rule_id: r.id, kind: r.kind, ref: v.barcode, title: `Zararına satış: ${v.title}`, body: `Birim kâr ${v.net.toFixed(2)} TL.` });
    } else if (r.kind === "return_spike") {
      const pct = r.params.pct ?? 20;
      for (const v of vars) {
        const ret = ctx.returns7[v.barcode] ?? 0, sold = ctx.sold7[v.barcode] ?? 0;
        if (sold >= 5 && (ret / sold) * 100 >= pct)
          out.push({ rule_id: r.id, kind: r.kind, ref: v.barcode, title: `İade oranı yüksek: ${v.title}`, body: `Son 7 günde ${sold} satış, ${ret} iade (%${Math.round((ret / sold) * 100)}).` });
      }
    } else if (r.kind === "question_wait") {
      const h = r.params.hours ?? 12, late = ctx.waitingHours.filter((x) => x >= h).length;
      if (late) out.push({ rule_id: r.id, kind: r.kind, ref: "q", title: `${late} soru ${h} saatten uzun süredir bekliyor`, body: "Trendyol cevap süresini mağaza puanına yansıtır." });
    }
  }
  return out;
}
