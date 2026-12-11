// Hakediş kontrolü: Trendyol cari hesap ekstresinin son 30 gününü çeker (satış, iade, indirim; ödemeler, kesinti faturaları).
import { admin, asUser, json } from "../_shared/db.ts";
import { TY_PROD, TY_STAGE, TyError } from "../_shared/trendyol.ts";
import { fetchFinance, finRows, OTHER_TYPES, SETTLEMENT_TYPES } from "../_shared/finance.ts";

const BASE = Deno.env.get("TRENDYOL_ENV") === "stage" ? TY_STAGE : TY_PROD;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = asUser(req);
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "unauthorized" }, 401);
  let body: { store_id?: string };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const { data: s } = await user.from("stores").select("id, seller_id, connected_at").eq("id", body.store_id ?? "").maybeSingle();
  if (!s) return json({ error: "not found" }, 404);
  if (!s.connected_at || !s.seller_id) return json({ error: "Önce Trendyol bağlantısını kur." }, 400);
  const db = admin();
  const { count } = await db.from("events").select("id", { count: "exact", head: true }).eq("store_id", s.id).eq("kind", "finance_sync").gte("created_at", new Date(Date.now() - 60_000).toISOString());
  if (count) return json({ error: "Az önce güncellendi, bir dakika sonra tekrar dene." }, 429);
  const { data: cred } = await db.rpc("get_store_credentials", { p_store: s.id });
  if (!cred) return json({ error: "Anahtar kaydedilmemiş." }, 400);
  const c = { sellerId: s.seller_id, key: cred.key, secret: cred.secret };
  try {
    const [st, ot] = await Promise.all([fetchFinance(c, "settlements", SETTLEMENT_TYPES, 30, { base: BASE }), fetchFinance(c, "otherfinancials", OTHER_TYPES, 30, { base: BASE })]);
    const rows = [...finRows(s.id, st, "settlement"), ...finRows(s.id, ot, "other")];
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await db.from("settlements").upsert(rows.slice(i, i + 500), { onConflict: "store_id,tx_id,tx_type" });
      if (error) throw new Error(error.message);
    }
    await db.from("stores").update({ finance_synced_at: new Date().toISOString() }).eq("id", s.id);
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "finance_sync", detail: { rows: rows.length } });
    return json({ ok: true, rows: rows.length });
  } catch (e) {
    const st = e instanceof TyError ? e.status : 0;
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "sync_failed", detail: { part: "finance", status: st, error: String(e).slice(0, 300) } });
    return json({ error: st === 401 || st === 403 ? "Trendyol hakediş bilgisine erişim izni vermedi. API anahtarının finans yetkisi olduğundan emin ol." : st === 429 ? "Trendyol şu an yoğun, biraz sonra dene." : "Hakediş kayıtları alınamadı." }, 502);
  }
});
