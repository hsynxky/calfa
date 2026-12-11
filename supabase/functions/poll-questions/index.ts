// Zamanlanmış iş: bağlı mağazaların cevap bekleyen sorularını çeker ve taslak hazırlar.
// pg_cron ile 5 dakikada bir, Vault'taki calfa_cron_secret başlığıyla çağrılır.
import { admin, json } from "../_shared/db.ts";
import { fetchWaitingQuestions, postAnswer, TY_PROD, TY_STAGE, type TyCreds } from "../_shared/trendyol.ts";
import { checkAnswer, unsupportedNumbers } from "../_shared/guard.ts";
import { decideStatus } from "../_shared/prompt.ts";
import { draftAnswer } from "../_shared/draft.ts";
import { runRules, syncBuybox, syncClaims, syncOrders, syncProducts } from "../_shared/sync.ts";

const BASE = Deno.env.get("TRENDYOL_ENV") === "stage" ? TY_STAGE : TY_PROD;

Deno.serve(async (req) => {
  const db = admin();
  // Gizli değer Vault'ta üretildi; pg_cron aynı değeri başlıkta gönderir.
  const { data: secret } = await db.rpc("get_cron_secret");
  const got = req.headers.get("x-cron-secret");
  if (!secret || !got || got !== secret) return json({ error: "unauthorized" }, 401);
  const { data: stores, error } = await db.from("stores").select("id, seller_id, answer_mode, marketplace, products_synced_at, orders_synced_at, buybox_synced_at").not("connected_at", "is", null).eq("marketplace", "trendyol");
  if (error) return json({ error: error.message }, 500);
  const report: Record<string, unknown>[] = [];

  for (const s of stores ?? []) {
    const r: Record<string, unknown> = { store: s.id, fetched: 0, drafted: 0, errors: [] as string[] };
    try {
      const { data: cred } = await db.rpc("get_store_credentials", { p_store: s.id });
      if (!cred || !s.seller_id) throw new Error("credentials missing");
      const c: TyCreds = { sellerId: s.seller_id, key: cred.key, secret: cred.secret };
      // Taslaklar ilan bilgisine dayanır: ürünler 6 saatte bir tazelenir.
      if (!s.products_synced_at || Date.now() - new Date(s.products_synced_at).getTime() > 6 * 3_600_000) {
        try { r.products = await syncProducts(db, s.id, c, BASE); }
        catch (e) { (r.errors as string[]).push("products: " + String(e).slice(0, 200)); }
      }
      const old = (t: string | null, min: number) => !t || Date.now() - new Date(t).getTime() > min * 60_000;
      if (old(s.orders_synced_at, 30)) {
        try { r.orders = await syncOrders(db, s.id, c, BASE); r.claims = await syncClaims(db, s.id, c, BASE); }
        catch (e) { (r.errors as string[]).push("orders: " + String(e).slice(0, 200)); }
      }
      if (old(s.buybox_synced_at, 60)) {
        try { r.buybox = await syncBuybox(db, s.id, c, BASE); }
        catch (e) { (r.errors as string[]).push("buybox: " + String(e).slice(0, 200)); }
      }
      const qs = await fetchWaitingQuestions(c, { base: BASE });
      r.fetched = qs.length;

      const { data: faqs } = await db.from("faqs").select("id, topic, body").eq("store_id", s.id).eq("approved", true);

      for (const q of qs) {
        const ins = await db.from("questions").upsert({
          store_id: s.id, ext_id: String(q.id), text: q.text, product_name: q.productName ?? null,
          product_ext_id: q.productMainId ?? null, asked_at: new Date(q.creationDate).toISOString(),
        }, { onConflict: "store_id,ext_id", ignoreDuplicates: true }).select("id").maybeSingle();
        if (!ins.data) continue; // daha önce alınmış soru

        const { data: prod } = q.productMainId
          ? await db.from("products").select("title, description, attributes").eq("store_id", s.id).eq("ext_id", q.productMainId).maybeSingle()
          : { data: null };
        const product = prod ?? (q.productName ? { title: q.productName } : null);

        try {
          const d = await draftAnswer(q.text, product, faqs ?? []);
          if (!d.out) {
            await db.from("questions").update({ status: "needs_review" }).eq("id", ins.data.id);
            await db.from("events").insert({ store_id: s.id, kind: "draft_refused", detail: { question: ins.data.id } });
            continue;
          }
          const g = checkAnswer(d.out.answer, { marketplace: "trendyol" });
          const srcText = [product?.title ?? "", (product as { description?: string })?.description ?? "", ...(faqs ?? []).map((f) => f.body)];
          const un = d.out.answerable ? unsupportedNumbers(d.out.answer, srcText) : [];
          const status = decideStatus(d.out, g.ok, un, s.answer_mode);
          const flags = [...g.problems, ...un.map((n) => `Kaynakta olmayan sayı: ${n}`), ...(d.out.needs_seller ? [`Satıcıya sor: ${d.out.needs_seller}`] : [])];
          const { data: dr } = await db.from("drafts").insert({
            question_id: ins.data.id, body: d.out.answer, sources: d.out.sources, confidence: d.out.confidence, flags, model: d.model,
          }).select("id").single();
          await db.from("questions").update({ status }).eq("id", ins.data.id);
          r.drafted = (r.drafted as number) + 1;

          if (status === "approved" && dr) {
            const res = (await postAnswer(c, q.id, d.out.answer, { base: BASE })) as { answerId?: string | number };
            await db.from("drafts").update({ final_body: d.out.answer, approved_at: new Date().toISOString(), sent_at: new Date().toISOString(), ext_answer_id: res?.answerId ? String(res.answerId) : null }).eq("id", dr.id);
            await db.from("questions").update({ status: "sent" }).eq("id", ins.data.id);
            await db.from("events").insert({ store_id: s.id, kind: "auto_answer_sent", detail: { question: ins.data.id } });
          }
        } catch (e) {
          (r.errors as string[]).push(String(e).slice(0, 300));
          await db.from("questions").update({ status: "failed" }).eq("id", ins.data.id);
        }
      }
      await db.from("stores").update({ last_polled_at: new Date().toISOString() }).eq("id", s.id);
      try { r.rules = await runRules(db, s.id); } catch (e) { (r.errors as string[]).push("rules: " + String(e).slice(0, 200)); }
    } catch (e) {
      (r.errors as string[]).push(String(e).slice(0, 300));
      await db.from("events").insert({ store_id: s.id, kind: "poll_failed", detail: { error: String(e).slice(0, 300) } });
    }
    report.push(r);
  }
  return json({ ok: true, report });
});
