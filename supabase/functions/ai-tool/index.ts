// AI araçları: ilan yazarı (listing), Calfa'ya sor (ask), iade, çeviri ve işletme belgeleri (biz). Mağaza başına günlük sınır var.
import { admin, asUser, json } from "../_shared/db.ts";
import { generateJson } from "../_shared/ai.ts";
import { BIZ_MODES, BIZ_SCHEMA, BIZ_SYSTEM, buildBizPrompt, type BizMode, ASK_SCHEMA, ASK_SYSTEM, buildAskPrompt, buildListingPrompt, buildReturnsPrompt, buildTranslatePrompt, checkListing, LANGS, LISTING_SCHEMA, LISTING_SYSTEM, RETURNS_SCHEMA, RETURNS_SYSTEM, TRANSLATE_SCHEMA, TRANSLATE_SYSTEM, type AskVariant } from "../_shared/tools.ts";

const DAILY = Number(Deno.env.get("AI_DAILY_LIMIT") ?? "60");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = asUser(req);
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "unauthorized" }, 401);
  let b: { store_id?: string; action?: string; product?: string; note?: string; question?: string; lang?: string; mode?: string; text?: string; context?: string };
  try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const { data: s } = await user.from("stores").select("id").eq("id", b.store_id ?? "").maybeSingle();
  if (!s) return json({ error: "not found" }, 404);
  const db = admin();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await db.from("events").select("id", { count: "exact", head: true }).eq("store_id", s.id).eq("kind", "ai_tool").gte("created_at", since);
  if ((count ?? 0) >= DAILY) return json({ error: `Günlük ${DAILY} AI isteği sınırına ulaştın. Yarın tekrar dene.` }, 429);

  try {
    if (b.action === "listing") {
      const { data: p } = await user.from("products").select("ext_id, title, description, brand, category, attributes").eq("store_id", s.id).eq("ext_id", b.product ?? "").maybeSingle();
      if (!p) return json({ error: "Ürün bulunamadı. Önce ürünleri Trendyol'dan güncelle." }, 404);
      const { data: vs } = await user.from("variants").select("attrs").eq("store_id", s.id).eq("content_id", p.ext_id).limit(30);
      const variants = (vs ?? []).map((v) => (v.attrs as [string, string][]).map((a) => `${a[0]}: ${a[1]}`).join(", ")).filter(Boolean);
      const r = await generateJson(LISTING_SYSTEM, buildListingPrompt({ ...p, variants, note: b.note }), LISTING_SCHEMA);
      await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "ai_tool", detail: { action: "listing", model: r.model, refused: r.refused } });
      if (!r.data) return json({ error: "Bu ilan için öneri üretilemedi." }, 422);
      return json({ ok: true, result: checkListing(r.data), model: r.model });
    }
    if (b.action === "ask") {
      const q = (b.question ?? "").trim();
      if (q.length < 3 || q.length > 1000) return json({ error: "Soru 3 ile 1.000 karakter arasında olmalı." }, 400);
      const { data: vs } = await user.from("variants").select("barcode, title, attrs, sale_price, stock, commission, vat_rate, cost, cargo_cost, other_cost, on_sale").eq("store_id", s.id).order("title").limit(300);
      const { data: qs } = await user.from("questions").select("status, asked_at").eq("store_id", s.id).gte("asked_at", new Date(Date.now() - 30 * 86_400_000).toISOString());
      const stats: Record<string, number> = { son_30_gun_toplam: qs?.length ?? 0 };
      for (const x of qs ?? []) stats[x.status] = (stats[x.status] ?? 0) + 1;
      const r = await generateJson(ASK_SYSTEM, buildAskPrompt(q, (vs ?? []) as AskVariant[], stats), ASK_SCHEMA);
      await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "ai_tool", detail: { action: "ask", model: r.model, refused: r.refused } });
      if (!r.data || typeof r.data.answer !== "string") return json({ error: "Bu soruya cevap üretilemedi." }, 422);
      return json({ ok: true, answer: r.data.answer, refs: Array.isArray(r.data.refs) ? r.data.refs.map(String) : [], model: r.model });
    }
    if (b.action === "returns") {
      const { data: cl } = await user.from("claims").select("product_name, reason, customer_note").eq("store_id", s.id).gte("claim_date", new Date(Date.now() - 30 * 86_400_000).toISOString()).limit(400);
      if (!cl?.length) return json({ error: "Son 30 günde iade kaydı yok." }, 404);
      const r = await generateJson(RETURNS_SYSTEM, buildReturnsPrompt(cl), RETURNS_SCHEMA);
      await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "ai_tool", detail: { action: "returns", model: r.model, refused: r.refused } });
      if (!r.data || typeof r.data.summary !== "string") return json({ error: "Analiz üretilemedi." }, 422);
      return json({ ok: true, summary: r.data.summary, items: Array.isArray(r.data.items) ? r.data.items.slice(0, 6) : [], total: cl.length });
    }
    if (b.action === "translate") {
      if (!LANGS[b.lang ?? ""]) return json({ error: "Dil desteklenmiyor." }, 400);
      const { data: p } = await user.from("products").select("title, description, attributes").eq("store_id", s.id).eq("ext_id", b.product ?? "").maybeSingle();
      if (!p) return json({ error: "Ürün bulunamadı." }, 404);
      const r = await generateJson(TRANSLATE_SYSTEM, buildTranslatePrompt(p, b.lang!), TRANSLATE_SCHEMA);
      await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "ai_tool", detail: { action: "translate", lang: b.lang, model: r.model, refused: r.refused } });
      if (!r.data || typeof r.data.title !== "string") return json({ error: "Çeviri üretilemedi." }, 422);
      return json({ ok: true, title: String(r.data.title).slice(0, 100), description: String(r.data.description ?? ""), notes: Array.isArray(r.data.notes) ? r.data.notes.map(String) : [] });
    }
    if (b.action === "biz") {
      const mode = b.mode as BizMode;
      if (!BIZ_MODES.includes(mode)) return json({ error: "Bilinmeyen mod." }, 400);
      const text = (b.text ?? "").trim();
      if (text.length < 3 || text.length > 12000) return json({ error: "Metin 3 ile 12.000 karakter arasında olmalı." }, 400);
      const today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
      const r = await generateJson(BIZ_SYSTEM[mode], buildBizPrompt(mode, text, b.context ?? "", today), BIZ_SCHEMA[mode]);
      await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "ai_tool", detail: { action: "biz", mode, model: r.model, refused: r.refused } });
      if (!r.data) return json({ error: "Bu metin okunamadı." }, 422);
      return json({ ok: true, result: r.data, model: r.model });
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    await db.from("events").insert({ store_id: s.id, actor: u.user.id, kind: "ai_tool_failed", detail: { action: b.action, error: String(e).slice(0, 300) } });
    return json({ error: "AI servisine ulaşılamadı, biraz sonra tekrar dene." }, 502);
  }
});
