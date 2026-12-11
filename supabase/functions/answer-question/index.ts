// Satıcının onayladığı (gerekirse düzenlediği) cevabı Trendyol'a gönderir.
import { admin, asUser, json } from "../_shared/db.ts";
import { postAnswer, TY_PROD, TY_STAGE, TyError } from "../_shared/trendyol.ts";
import { checkAnswer } from "../_shared/guard.ts";

const BASE = Deno.env.get("TRENDYOL_ENV") === "stage" ? TY_STAGE : TY_PROD;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = asUser(req);
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "unauthorized" }, 401);

  let body: { draft_id?: string; question_id?: string; text?: string };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!body.draft_id && !body.question_id) return json({ error: "draft_id or question_id required" }, 400);

  const db = admin();
  // Taslak hazırlanamadıysa satıcı cevabı kendisi yazar: önce soruya erişimi RLS ile doğrulanır, sonra boş bir taslak açılır.
  if (!body.draft_id) {
    const g0 = checkAnswer(body.text ?? "", { marketplace: "trendyol" });
    if (!g0.ok) return json({ error: "guard", problems: g0.problems }, 422);
    const { data: q0 } = await user.from("questions").select("id, store_id").eq("id", body.question_id!).maybeSingle();
    if (!q0) return json({ error: "not found" }, 404);
    const { data: ok0 } = await user.rpc("can_answer", { s: q0.store_id });
    if (!ok0) return json({ error: "forbidden" }, 403);
    const { data: nd, error: ne } = await db.from("drafts").insert({ question_id: q0.id, body: "", model: "satici" }).select("id").single();
    if (ne || !nd) return json({ error: "draft create failed" }, 500);
    body.draft_id = nd.id;
  }

  // RLS sayesinde kullanıcı yalnızca kendi mağazasının taslağını görebilir.
  const { data: d } = await user.from("drafts").select("id, body, sent_at, question:questions(id, ext_id, status, store_id)").eq("id", body.draft_id).maybeSingle();
  if (!d) return json({ error: "not found" }, 404);
  const q0q = d.question as unknown as { id: string; ext_id: string; status: string; store_id: string };
  // Sahip, yönetici ve müşteri hizmetleri rolü cevap gönderebilir; izleyici gönderemez.
  const { data: okA } = await user.rpc("can_answer", { s: q0q.store_id });
  if (!okA) return json({ error: "forbidden" }, 403);
  const { data: st } = await db.from("stores").select("id, seller_id").eq("id", q0q.store_id).single();
  const q = { ...q0q, store: st as { id: string; seller_id: string } };
  if (d.sent_at || q.status === "sent") return json({ error: "already sent" }, 409);

  const text = (body.text ?? d.body).trim();
  const g = checkAnswer(text, { marketplace: "trendyol" });
  if (!g.ok) return json({ error: "guard", problems: g.problems }, 422);

  const { data: cred } = await db.rpc("get_store_credentials", { p_store: q.store.id });
  if (!cred) return json({ error: "store not connected" }, 409);
  try {
    const res = (await postAnswer({ sellerId: q.store.seller_id, key: cred.key, secret: cred.secret }, q.ext_id, text, { base: BASE })) as { answerId?: string | number };
    const now = new Date().toISOString();
    await db.from("drafts").update({ final_body: text, approved_by: u.user.id, approved_at: now, sent_at: now, ext_answer_id: res?.answerId ? String(res.answerId) : null, error: null }).eq("id", d.id);
    await db.from("questions").update({ status: "sent" }).eq("id", q.id);
    await db.from("events").insert({ store_id: q.store.id, actor: u.user.id, kind: "answer_sent", detail: { question: q.id, edited: text !== d.body } });
    return json({ ok: true });
  } catch (e) {
    const msg = e instanceof TyError ? e.message : String(e);
    await db.from("drafts").update({ error: msg.slice(0, 500) }).eq("id", d.id);
    await db.from("events").insert({ store_id: q.store.id, actor: u.user.id, kind: "answer_failed", detail: { question: q.id, error: msg.slice(0, 300) } });
    return json({ error: "trendyol", detail: msg.slice(0, 300) }, 502);
  }
});
