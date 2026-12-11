// Satıcı panelden "Trendyol'dan güncelle" dediğinde: ürünler, siparişler, iadeler, buybox ve kurallar.
import { admin, asUser, json } from "../_shared/db.ts";
import { TY_PROD, TY_STAGE, TyError } from "../_shared/trendyol.ts";
import { runRules, syncBuybox, syncClaims, syncOrders, syncProducts } from "../_shared/sync.ts";

const BASE = Deno.env.get("TRENDYOL_ENV") === "stage" ? TY_STAGE : TY_PROD;
const PARTS = ["products", "orders", "claims", "buybox"] as const;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = asUser(req);
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "unauthorized" }, 401);
  let body: { store_id?: string; parts?: string[] };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const { data: s } = await user.from("stores").select("id, seller_id, connected_at").eq("id", body.store_id ?? "").maybeSingle();
  if (!s) return json({ error: "not found" }, 404);
  if (!s.connected_at || !s.seller_id) return json({ error: "Önce Trendyol bağlantısını kur." }, 400);
  const db = admin();
  const { count } = await db.from("events").select("id", { count: "exact", head: true }).eq("store_id", s.id).eq("kind", "store_sync").gte("created_at", new Date(Date.now() - 60_000).toISOString());
  if (count) return json({ error: "Az önce güncellendi, bir dakika sonra tekrar dene." }, 429);
  const { data: cred } = await db.rpc("get_store_credentials", { p_store: s.id });
  if (!cred) return json({ error: "Anahtar kaydedilmemiş." }, 400);
  const c = { sellerId: s.seller_id, key: cred.key, secret: cred.secret };
  const want = (body.parts?.length ? body.parts : PARTS).filter((p) => (PARTS as readonly string[]).includes(p));
  const out: Record<string, unknown> = {}, errors: Record<string, string> = {};
  const run = async (k: string, f: () => Promise<unknown>) => {
    if (!want.includes(k)) return;
    try { out[k] = await f(); } catch (e) {
      const st = e instanceof TyError ? e.status : 0;
      errors[k] = st === 401 || st === 403 ? "Trendyol bu bilgiye erişim izni vermedi." : st === 429 ? "Trendyol şu an yoğun, biraz sonra dene." : "Alınamadı.";
      await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "sync_failed", detail: { part: k, status: st, error: String(e).slice(0, 300) } });
    }
  };
  await run("products", () => syncProducts(db, s.id, c, BASE));
  await Promise.all([run("orders", () => syncOrders(db, s.id, c, BASE)), run("claims", () => syncClaims(db, s.id, c, BASE))]);
  await run("buybox", () => syncBuybox(db, s.id, c, BASE));
  try { out.rules = await runRules(db, s.id); } catch (_) { /* kurallar sonraki turda */ }
  await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "store_sync", detail: { out, errors } });
  return json({ ok: Object.keys(out).length > 0, ...out, errors });
});
