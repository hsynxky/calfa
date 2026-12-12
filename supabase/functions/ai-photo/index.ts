// Fotoğraftan yayına: ürün fotoğrafından yeni Trendyol ilanı taslağı. ai-tool ile aynı günlük sınırı paylaşır.
import { admin, asUser, json } from "../_shared/db.ts";
import { generateJson } from "../_shared/ai.ts";
import { buildNewListingPrompt, checkNewListing, NEWLISTING_SCHEMA, NEWLISTING_SYSTEM } from "../_shared/newlisting.ts";

const DAILY = Number(Deno.env.get("AI_DAILY_LIMIT") ?? "60");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = asUser(req);
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "unauthorized" }, 401);
  let b: { store_id?: string; note?: string; image?: string; mime?: string };
  try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const { data: s } = await user.from("stores").select("id").eq("id", b.store_id ?? "").maybeSingle();
  if (!s) return json({ error: "not found" }, 404);
  const mime = b.mime ?? "image/jpeg", img = b.image ?? "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(mime) || img.length < 1000 || img.length > 1_500_000 || !/^[A-Za-z0-9+/=]+$/.test(img)) return json({ error: "Fotoğraf okunamadı (en fazla yaklaşık 1 MB JPEG, PNG ya da WebP)." }, 400);
  const db = admin();
  const { count } = await db.from("events").select("id", { count: "exact", head: true }).eq("store_id", s.id).eq("kind", "ai_tool").gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if ((count ?? 0) >= DAILY) return json({ error: `Günlük ${DAILY} AI isteği sınırına ulaştın. Yarın tekrar dene.` }, 429);
  try {
    const r = await generateJson(NEWLISTING_SYSTEM, buildNewListingPrompt(b.note ?? ""), NEWLISTING_SCHEMA, { mime, data: img });
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "ai_tool", detail: { action: "newlisting", model: r.model, refused: r.refused } });
    if (!r.data) return json({ error: "Bu fotoğraftan ilan hazırlanamadı." }, 422);
    const out = checkNewListing(r.data);
    if (!out.title) return json({ error: out.verify[0] || "Fotoğrafta satılabilir bir ürün göremedim." }, 422);
    return json({ ok: true, result: out, model: r.model });
  } catch (e) {
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "ai_tool_failed", detail: { action: "newlisting", error: String(e).slice(0, 300) } });
    return json({ error: "AI servisine ulaşılamadı, biraz sonra tekrar dene." }, 502);
  }
});
