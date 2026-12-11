// Yapay zekâ bağlantısını örnek (sahte) bir ürünle dener. Zamanlayıcının gizli değeriyle korunur.
import { admin, json } from "../_shared/db.ts";
import { draftAnswer, PROVIDER } from "../_shared/draft.ts";
import { checkAnswer, unsupportedNumbers } from "../_shared/guard.ts";

const PRODUCT = { title: "ÖRNEK ÜRÜN – Pamuklu Basic Tişört", description: "%100 pamuk. Kalıp: normal. Bedenler: S, M, L, XL. 30 derecede yıkanabilir." };
const FAQS = [{ id: "ornek1", topic: "Kargo", body: "Siparişler 2 iş günü içinde kargoya verilir." }];

Deno.serve(async (req) => {
  const db = admin();
  const { data: secret } = await db.rpc("get_cron_secret");
  const got = req.headers.get("x-cron-secret");
  if (!secret || !got || got !== secret) return json({ error: "unauthorized" }, 401);
  const t0 = Date.now();
  try {
    const qs = ["Bu tişört çekme yapar mı, kaç derecede yıkanır?", "Ne zaman kargoya verilir?", "XXL bedeni var mı?"];
    const out = [];
    for (const q of qs) {
      const d = await draftAnswer(q, PRODUCT, FAQS);
      const g = d.out ? checkAnswer(d.out.answer, { marketplace: "trendyol" }) : null;
      const un = d.out?.answerable ? unsupportedNumbers(d.out.answer, [PRODUCT.title, PRODUCT.description, FAQS[0].body]) : [];
      out.push({ q, model: d.model, refused: d.refused, draft: d.out, guard: g, unsupported: un });
    }
    return json({ ok: true, provider: PROVIDER, ms: Date.now() - t0, out });
  } catch (e) {
    return json({ ok: false, provider: PROVIDER, error: String(e).slice(0, 500) }, 500);
  }
});
