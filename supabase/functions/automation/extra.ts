// Otomasyonun yan etkisiz parçaları (testli): stok bitiş uyarısı ve haftalık özet.
import { unitNet, type RV } from "./reprice.ts";

export type SV = { barcode: string; title: string; stock: number | null; on_sale: boolean | null };
// Son 7 günün satış hızına göre stoğu "days" gün ya da daha kısa sürede bitecek ürünler.
export function stockDays(vars: SV[], sold7: Record<string, number>, days: number) {
  const out: { barcode: string; title: string; left: number; perDay: number; stock: number }[] = [];
  for (const v of vars) {
    if (v.on_sale === false || v.stock == null || v.stock <= 0) continue;
    const perDay = (sold7[v.barcode] ?? 0) / 7;
    if (perDay <= 0) continue;
    const left = v.stock / perDay;
    if (left <= days) out.push({ barcode: v.barcode, title: v.title, left: Math.floor(left), perDay, stock: v.stock });
  }
  return out.sort((a, b) => a.left - b.left);
}

export type WL = { barcode: string; product_name: string | null; qty: number; revenue: number; status: string | null; order_number: string };
export type WV = RV & { stock: number | null; on_sale: boolean | null };
const CANCEL = ["Cancelled", "UnSupplied", "Returned", "UnDelivered"];
export function weekly(lines: WL[], prev: WL[], vars: WV[], waiting: number) {
  const ok = lines.filter((l) => !CANCEL.includes(l.status ?? "")), okP = prev.filter((l) => !CANCEL.includes(l.status ?? ""));
  const rev = ok.reduce((t, l) => t + +l.revenue, 0), revP = okP.reduce((t, l) => t + +l.revenue, 0);
  const orders = new Set(ok.map((l) => l.order_number)).size, units = ok.reduce((t, l) => t + l.qty, 0);
  const vm = new Map(vars.map((v) => [v.barcode, v]));
  let net = 0, covered = 0;
  const by = new Map<string, { name: string; qty: number }>();
  for (const l of ok) {
    const v = vm.get(l.barcode), unit = l.qty ? +l.revenue / l.qty : 0, n = v ? unitNet(unit, v) : null;
    if (n != null) { net += n * l.qty; covered += +l.revenue; }
    const b = by.get(l.barcode) ?? { name: l.product_name || v?.title || l.barcode, qty: 0 }; b.qty += l.qty; by.set(l.barcode, b);
  }
  const top = [...by.values()].sort((a, b) => b.qty - a.qty).slice(0, 3);
  const idle = vars.filter((v) => v.on_sale !== false && (v.stock ?? 0) > 0 && !by.has(v.barcode)).length;
  const withBb = vars.filter((v) => v.bb_order != null), bbMine = withBb.filter((v) => v.bb_order === 1).length;
  const loss = vars.filter((v) => v.sale_price != null && (unitNet(v.sale_price, v) ?? 0) < 0 && v.cost != null);
  const low = vars.filter((v) => v.on_sale !== false && v.stock != null && v.stock <= 5 && by.has(v.barcode));
  const lost = withBb.filter((v) => (v.bb_order ?? 0) > 1);
  const job = loss.length ? `Zararına satan ${loss.length} ürünün fiyatını ya da maliyetini gözden geçir (ilki: ${loss[0].title}).`
    : low.length ? `Satan ama stoğu 5 ve altına inen ${low.length} ürün için tedarik siparişi ver (ilki: ${low[0].title}).`
    : lost.length ? `Buybox'ı kaybettiğin ${lost.length} ürünü Fiyat alarmı'nda kontrol et.`
    : waiting ? `Cevap bekleyen ${waiting} soruyu bugün cevapla.`
    : top.length ? `En çok satan ${top[0].name} için stoğunu ve kampanya fiyatını hazırla.` : "Bu hafta acil bir iş görünmüyor.";
  return { rev, revP, orders, units, net: covered ? net : null, netShare: rev ? covered / rev : 0, top, idle, bb: withBb.length ? [bbMine, withBb.length] as [number, number] : null, job };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";
export function weeklyHtml(store: string, w: ReturnType<typeof weekly>, waiting: number, site: string) {
  const ch = w.revP ? Math.round((w.rev - w.revP) / w.revP * 100) : null;
  const row = (k: string, v: string) => `<tr><td style="padding:8px 0;color:#5b6660">${k}</td><td style="padding:8px 0;text-align:right;font-weight:700">${v}</td></tr>`;
  return `<!doctype html><html lang="tr"><body style="margin:0;background:#f6f4ee;font-family:Arial,sans-serif;color:#17201b">
<div style="max-width:560px;margin:0 auto;padding:24px"><div style="background:#14532d;color:#fff;border-radius:16px 16px 0 0;padding:20px 24px"><b style="font-size:20px">Calfa</b><div style="opacity:.85;margin-top:4px">${esc(store)} · haftalık özet</div></div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:20px 24px"><table style="width:100%;border-collapse:collapse;font-size:15px">
${row("Ciro", tl(w.rev) + (ch != null ? ` (${ch >= 0 ? "+" : ""}%${ch})` : ""))}${row("Sipariş", String(w.orders))}${row("Satılan adet", String(w.units))}
${w.net != null ? row("Tahmini net kâr", tl(w.net) + (w.netShare < 0.95 ? ` (cironun %${Math.round(w.netShare * 100)}'i için)` : "")) : ""}
${w.bb ? row("Buybox sende", `${w.bb[0]} / ${w.bb[1]} ürün`) : ""}${row("Cevap bekleyen soru", String(waiting))}${row("Bu hafta hiç satmayan (stokta)", w.idle + " ürün")}</table>
${w.top.length ? `<p style="margin:18px 0 6px;font-weight:700">En çok satanlar</p><ol style="margin:0;padding-left:20px">${w.top.map((t) => `<li>${esc(t.name)} · ${t.qty} adet</li>`).join("")}</ol>` : ""}
<div style="margin-top:18px;background:#fff8e1;border-radius:12px;padding:14px 16px"><b>Bu haftanın işi:</b> ${esc(w.job)}</div>
<p style="margin-top:20px"><a href="${site}/panel.html#rapor" style="background:#14532d;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px;font-weight:700">Raporu panelde aç</a></p>
<p style="font-size:12px;color:#5b6660;margin-top:18px">Bu e-postayı Calfa panelindeki Bildirimler ayarından kapatabilirsin.</p></div></div></body></html>`;
}
