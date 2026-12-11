// Satıcının onayladığı fiyat/stok değişikliklerini Trendyol'a gönderir ve sonucunu sorgular.
import { admin, asUser, json } from "../_shared/db.ts";
import { TY_PROD, TY_STAGE, TyError } from "../_shared/trendyol.ts";
import { buildPriceItems, getBatch, postPriceInventory, type Change } from "../_shared/orders.ts";

const BASE = Deno.env.get("TRENDYOL_ENV") === "stage" ? TY_STAGE : TY_PROD;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = asUser(req);
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "unauthorized" }, 401);
  let b: { store_id?: string; action?: string; changes?: Change[]; job_id?: string };
  try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const { data: s } = await user.from("stores").select("id, seller_id, connected_at").eq("id", b.store_id ?? "").maybeSingle();
  if (!s) return json({ error: "not found" }, 404);
  if (!s.connected_at || !s.seller_id) return json({ error: "Önce Trendyol bağlantısını kur." }, 400);
  const db = admin();
  const { data: cred } = await db.rpc("get_store_credentials", { p_store: s.id });
  if (!cred) return json({ error: "Anahtar kaydedilmemiş." }, 400);
  const c = { sellerId: s.seller_id, key: cred.key, secret: cred.secret };

  if (b.action === "check") {
    const { data: job } = await db.from("price_jobs").select("*").eq("id", b.job_id ?? "").eq("store_id", s.id).maybeSingle();
    if (!job?.batch_id) return json({ error: "İş bulunamadı." }, 404);
    try {
      const r = await getBatch(c, job.batch_id, { base: BASE });
      const items = r.items ?? [];
      const failed = items.filter((i) => i.status && i.status !== "SUCCESS");
      const done = r.status === "COMPLETED" || (items.length > 0 && items.every((i) => i.status && i.status !== "IN_PROGRESS"));
      const status = !done ? "sent" : failed.length ? (failed.length === items.length ? "failed" : "partial") : "done";
      await db.from("price_jobs").update({ status, result: { failed: failed.map((f) => ({ barcode: f.requestItem?.barcode, reasons: f.failureReasons ?? [] })), count: items.length } }).eq("id", job.id);
      if (status === "done" || status === "partial") {
        const ok = new Set(items.filter((i) => i.status === "SUCCESS").map((i) => i.requestItem?.barcode));
        for (const it of job.items as { barcode: string; salePrice?: number; listPrice?: number; quantity?: number }[]) {
          if (!ok.has(it.barcode)) continue;
          const upd: Record<string, unknown> = {};
          if (it.salePrice != null) { upd.sale_price = it.salePrice; upd.list_price = it.listPrice; }
          if (it.quantity != null) upd.stock = it.quantity;
          await db.from("variants").update(upd).eq("store_id", s.id).eq("barcode", it.barcode);
        }
      }
      return json({ ok: true, status, failed: failed.map((f) => ({ barcode: f.requestItem?.barcode, reasons: f.failureReasons ?? [] })) });
    } catch (e) {
      return json({ error: "Sonuç alınamadı, biraz sonra tekrar dene.", status: e instanceof TyError ? e.status : 0 }, 502);
    }
  }

  if (b.action === "send") {
    const changes = Array.isArray(b.changes) ? b.changes : [];
    if (!changes.length) return json({ error: "Değişiklik yok." }, 400);
    const { data: vars } = await user.from("variants").select("barcode, sale_price, list_price, stock, min_price").eq("store_id", s.id).in("barcode", changes.map((x) => String(x.barcode)).slice(0, 1000));
    const { items, errors } = buildPriceItems(changes, (vars ?? []).map((v) => ({ ...v, sale_price: v.sale_price == null ? null : +v.sale_price, list_price: v.list_price == null ? null : +v.list_price, min_price: v.min_price == null ? null : +v.min_price })));
    if (errors.length) return json({ error: "Bazı değişiklikler kabul edilmedi.", problems: errors }, 400);
    if (!items.length) return json({ error: "Gönderilecek değişiklik yok." }, 400);
    try {
      const batch = await postPriceInventory(c, items, { base: BASE });
      const { data: job } = await db.from("price_jobs").insert({ store_id: s.id, actor: u.user.id, batch_id: batch, items }).select("id").single();
      await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "price_update_sent", detail: { count: items.length, batch } });
      return json({ ok: true, job_id: job?.id, count: items.length });
    } catch (e) {
      const st = e instanceof TyError ? e.status : 0;
      const body = e instanceof TyError ? e.body : "";
      await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "price_update_failed", detail: { status: st, error: String(e).slice(0, 300) } });
      return json({ error: /15 dakika/.test(body) ? "Aynı değişikliği 15 dakika içinde tekrar gönderemezsin." : st === 401 || st === 403 ? "Trendyol anahtarın fiyat/stok güncellemeye yetkili değil." : "Trendyol'a gönderilemedi, biraz sonra tekrar dene." }, 502);
    }
  }
  return json({ error: "unknown action" }, 400);
});
