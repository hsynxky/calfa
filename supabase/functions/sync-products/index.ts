// Satıcı "Trendyol'dan güncelle" dediğinde ürünleri çeker.
import { admin, asUser, json } from "../_shared/db.ts";
import { TY_PROD, TY_STAGE, TyError } from "../_shared/trendyol.ts";
import { syncProducts } from "../_shared/sync.ts";

const BASE = Deno.env.get("TRENDYOL_ENV") === "stage" ? TY_STAGE : TY_PROD;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = asUser(req);
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "unauthorized" }, 401);
  let body: { store_id?: string };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const { data: s } = await user.from("stores").select("id, seller_id, connected_at, products_synced_at").eq("id", body.store_id ?? "").maybeSingle();
  if (!s) return json({ error: "not found" }, 404);
  if (!s.connected_at || !s.seller_id) return json({ error: "Önce Trendyol bağlantısını kur." }, 400);
  if (s.products_synced_at && Date.now() - new Date(s.products_synced_at).getTime() < 60_000) return json({ error: "Ürünler az önce güncellendi, bir dakika sonra tekrar dene." }, 429);
  const db = admin();
  const { data: cred } = await db.rpc("get_store_credentials", { p_store: s.id });
  if (!cred) return json({ error: "Anahtar kaydedilmemiş." }, 400);
  try {
    const r = await syncProducts(db, s.id, { sellerId: s.seller_id, key: cred.key, secret: cred.secret }, BASE);
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "products_synced", detail: r });
    return json({ ok: true, ...r });
  } catch (e) {
    const st = e instanceof TyError ? e.status : 0;
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "products_sync_failed", detail: { status: st, error: String(e).slice(0, 300) } });
    return json({ ok: false, error: st === 401 || st === 403 ? "Trendyol anahtarın ürünleri okumaya yetkili değil ya da hatalı." : "Ürünler alınamadı, biraz sonra tekrar dene." }, 400);
  }
});
