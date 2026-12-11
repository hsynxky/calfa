// Satıcının girdiği Trendyol anahtarını dener. Çalışırsa mağazayı "bağlı" yapar.
import { admin, asUser, json } from "../_shared/db.ts";
import { fetchWaitingQuestions, TY_PROD, TY_STAGE, TyError } from "../_shared/trendyol.ts";

const BASE = Deno.env.get("TRENDYOL_ENV") === "stage" ? TY_STAGE : TY_PROD;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = asUser(req);
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "unauthorized" }, 401);
  let body: { store_id?: string };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }

  // RLS: yalnızca kendi mağazası döner.
  const { data: s } = await user.from("stores").select("id, seller_id, marketplace").eq("id", body.store_id ?? "").maybeSingle();
  if (!s) return json({ error: "not found" }, 404);
  if (s.marketplace !== "trendyol") return json({ error: "Şimdilik yalnızca Trendyol destekleniyor." }, 400);
  if (!s.seller_id) return json({ error: "Satıcı numarası eksik." }, 400);

  const db = admin();
  const { data: cred } = await db.rpc("get_store_credentials", { p_store: s.id });
  if (!cred) return json({ error: "Anahtar kaydedilmemiş." }, 400);
  try {
    const qs = await fetchWaitingQuestions({ sellerId: s.seller_id, key: cred.key, secret: cred.secret }, { base: BASE, maxPages: 1 });
    await db.from("stores").update({ connected_at: new Date().toISOString() }).eq("id", s.id);
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "store_connected", detail: { waiting: qs.length } });
    return json({ ok: true, waiting: qs.length });
  } catch (e) {
    const st = e instanceof TyError ? e.status : 0;
    const msg = st === 401 || st === 403
      ? "Trendyol anahtarı ya da satıcı numarası hatalı görünüyor."
      : "Trendyol'a şu an ulaşılamadı, biraz sonra tekrar dene.";
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "connect_failed", detail: { status: st } });
    return json({ ok: false, error: msg, status: st }, 400);
  }
});
