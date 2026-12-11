// Zamanlanmış iş (5 dakikada bir): otomatik fiyat kuralı, anlık bildirim (Web Push) ve pazartesi özeti.
// pg_cron, Vault'taki calfa_cron_secret ile çağırır. Ücretli servis kullanmaz.
import { admin, json } from "../_shared/db.ts";
import { newVapid, sendPush, type Vapid } from "./webpush.ts";
import { planReprice, quiet, type RV } from "./reprice.ts";
import { stockDays, weekly, weeklyHtml, type WV } from "./extra.ts";

const RESEND = Deno.env.get("RESEND_API_KEY");
const FROM = Deno.env.get("REPORT_FROM") ?? "Calfa <calfa@lyeli.com>";
const SITE = Deno.env.get("SITE_URL") ?? "https://calfa.kyhsynn.workers.dev";
async function mail(to: string[], subject: string, html: string) {
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: FROM, to, subject, html }) });
  await r.body?.cancel(); return r.status;
}

const BASE = Deno.env.get("TRENDYOL_ENV") === "stage" ? "https://stageapigw.trendyol.com" : "https://apigw.trendyol.com";
type C = { sellerId: string; key: string; secret: string };
async function ty(c: C, path: string, init: RequestInit = {}) {
  const r = await fetch(BASE + path, { ...init, headers: { Authorization: "Basic " + btoa(`${c.key}:${c.secret}`), "User-Agent": `${c.sellerId} - SelfIntegration`, "Content-Type": "application/json", Accept: "application/json" } });
  const t = await r.text();
  if (!r.ok) throw new Error(`Trendyol ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}
const PENDING = ["new", "drafted", "needs_review", "failed"];
const CANCEL = ["Cancelled", "UnSupplied", "Returned", "UnDelivered"];
const tl0 = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";

Deno.serve(async (req) => {
  const db = admin();
  const { data: secret } = await db.rpc("get_cron_secret");
  if (req.method === "OPTIONS") return json({ ok: true });
  const got = req.headers.get("x-cron-secret");
  let body: { test_push?: { endpoint: string; p256dh: string; auth: string }; self_test?: boolean } = {};
  try { body = await req.json(); } catch { /* boş */ }
  // Panelden "deneme bildirimi": yalnızca giriş yapmış kullanıcının kendi cihazlarına gider.
  let selfUser: string | null = null;
  if (!secret || !got || got !== secret) {
    const tok = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = tok && body.self_test ? await db.auth.getUser(tok) : { data: { user: null } };
    if (!u?.user) return json({ error: "unauthorized" }, 401);
    selfUser = u.user.id;
  }

  // VAPID anahtarı: ilk çalışmada üretilir, veritabanında kalır.
  let { data: vk } = await db.rpc("app_key_get", { p: "vapid" });
  if (!vk) { const fresh = await newVapid("mailto:destek@calfa.app"); ({ data: vk } = await db.rpc("app_key_init", { p: "vapid", v: fresh })); }
  const vapid = vk as Vapid;
  if (selfUser) {
    const { data: subs } = await db.from("push_subs").select("endpoint, p256dh, auth").eq("user_id", selfUser);
    let sent = 0;
    for (const sub of subs ?? []) { try { const st = await sendPush(sub, { title: "Calfa", body: "Anlık bildirimler çalışıyor. Panel kapalıyken de haber vereceğim.", url: "/panel.html#bildirim", tag: "calfa-test" }, vapid); if (st === 404 || st === 410) await db.from("push_subs").delete().eq("endpoint", sub.endpoint); else if (st < 300) sent++; } catch { /* geç */ } }
    return json({ ok: true, sent, devices: subs?.length ?? 0 });
  }
  if (got && body.test_push) return json({ status: await sendPush(body.test_push, { title: "Calfa", body: "Deneme" }, vapid) });

  const { data: stores } = await db.from("stores").select("id, name, owner_id, seller_id, connected_at, notify, push_at, weekly_push_at, weekly_mail_at").not("connected_at", "is", null);
  const report: Record<string, unknown>[] = [];
  for (const s of stores ?? []) {
    const r: Record<string, unknown> = { store: s.id };
    try {
      // 1) Önceki otomatik fiyat işlerinin sonucunu al
      const { data: jobs } = await db.from("price_jobs").select("id, batch_id, items, created_at").eq("store_id", s.id).is("actor", null).eq("status", "sent").lt("created_at", new Date(Date.now() - 60_000).toISOString()).limit(5);
      const { data: rule } = await db.from("rules").select("id, params").eq("store_id", s.id).eq("kind", "buybox_reprice").eq("on", true).maybeSingle();
      let cred: C | null = null;
      if (jobs?.length || rule) {
        const { data: k } = await db.rpc("get_store_credentials", { p_store: s.id });
        if (k && s.seller_id) cred = { sellerId: s.seller_id, key: k.key, secret: k.secret };
      }
      for (const j of (cred ? jobs : []) ?? []) {
        try {
          const b = await ty(cred!, `/integration/product/sellers/${encodeURIComponent(cred!.sellerId)}/products/batch-requests/${encodeURIComponent(j.batch_id)}`);
          const items = (b.items ?? []) as { requestItem?: { barcode?: string }; status?: string; failureReasons?: string[] }[];
          const done = b.status === "COMPLETED" || (items.length > 0 && items.every((i) => i.status && i.status !== "IN_PROGRESS"));
          if (!done) { if (Date.now() - new Date(j.created_at).getTime() > 3_600_000) await db.from("price_jobs").update({ status: "failed" }).eq("id", j.id); continue; }
          const ok = new Set(items.filter((i) => i.status === "SUCCESS").map((i) => i.requestItem?.barcode));
          for (const it of j.items as { barcode: string; salePrice: number; listPrice: number }[]) if (ok.has(it.barcode)) await db.from("variants").update({ sale_price: it.salePrice, list_price: it.listPrice }).eq("store_id", s.id).eq("barcode", it.barcode);
          const failed = items.filter((i) => i.status !== "SUCCESS");
          await db.from("price_jobs").update({ status: failed.length ? (ok.size ? "partial" : "failed") : "done", result: { failed: failed.map((f) => ({ barcode: f.requestItem?.barcode, reasons: f.failureReasons ?? [] })) } }).eq("id", j.id);
        } catch (e) { r.batch_error = String(e).slice(0, 150); }
      }

      // 2) Otomatik fiyat kuralı
      if (rule && cred) {
        const since = new Date(Date.now() - 90 * 60_000).toISOString(), day = new Date(Date.now() - 86_400_000).toISOString();
        const [{ data: vs }, { data: bb }, { data: ev }] = await Promise.all([
          db.from("variants").select("barcode, title, attrs, sale_price, list_price, min_price, cost, commission, vat_rate, cargo_cost, other_cost, on_sale").eq("store_id", s.id).limit(2000),
          db.from("buybox").select("barcode, buybox_order, buybox_price").eq("store_id", s.id),
          db.from("events").select("detail, created_at").eq("store_id", s.id).eq("kind", "auto_reprice").gte("created_at", day),
        ]);
        const bbm = new Map((bb ?? []).map((b) => [b.barcode, b]));
        const recent = new Set((ev ?? []).filter((e) => e.created_at >= since).map((e) => (e.detail as { barcode: string }).barcode));
        const vars: RV[] = (vs ?? []).filter((v) => v.on_sale !== false).map((v) => ({ barcode: v.barcode, title: v.title + ((v.attrs as string[][])?.length ? " (" + (v.attrs as string[][]).map((a) => a[1]).join(", ") + ")" : ""),
          sale_price: v.sale_price == null ? null : +v.sale_price, min_price: v.min_price == null ? null : +v.min_price, cost: v.cost == null ? null : +v.cost, commission: v.commission == null ? null : +v.commission,
          vat_rate: v.vat_rate == null ? null : +v.vat_rate, cargo_cost: v.cargo_cost == null ? null : +v.cargo_cost, other_cost: v.other_cost == null ? null : +v.other_cost,
          bb_order: bbm.get(v.barcode)?.buybox_order ?? null, bb_price: bbm.get(v.barcode)?.buybox_price == null ? null : +bbm.get(v.barcode)!.buybox_price }));
        const plan = planReprice(vars, rule.params ?? {}, recent, ev?.length ?? 0);
        if (plan.length) {
          const lp = new Map((vs ?? []).map((v) => [v.barcode, v.list_price == null ? null : +v.list_price]));
          const items = plan.map((x) => ({ barcode: x.barcode, salePrice: x.to, listPrice: Math.max(x.to, lp.get(x.barcode) ?? x.to) }));
          const res = await ty(cred, `/integration/inventory/sellers/${encodeURIComponent(cred.sellerId)}/products/price-and-inventory`, { method: "POST", body: JSON.stringify({ items }) });
          await db.from("price_jobs").insert({ store_id: s.id, actor: null, batch_id: res.batchRequestId ?? null, items, status: res.batchRequestId ? "sent" : "failed" });
          await db.from("events").insert(plan.map((x) => ({ store_id: s.id, kind: "auto_reprice", detail: { barcode: x.barcode, from: x.from, to: x.to, net: x.net, rule: rule.id } })));
          await db.from("alerts").upsert(plan.map((x) => ({ store_id: s.id, rule_id: rule.id, kind: "auto_reprice", ref: x.barcode + "@" + x.to, title: `Fiyat otomatik düşürüldü: ${x.title}`, body: `${x.from} TL → ${x.to} TL. Buybox'ı geri almak için. Birim kâr ${x.net.toFixed(2)} TL.` })), { onConflict: "store_id,kind,ref,day", ignoreDuplicates: true });
          r.repriced = plan.length;
        }
      }

      // 2b) Stok bitmeden uyarı: son 7 günün satış hızına göre kalan gün
      const { data: sd } = await db.from("rules").select("id, params").eq("store_id", s.id).eq("kind", "stock_days").eq("on", true).maybeSingle();
      if (sd) {
        const [{ data: sv }, { data: sl }] = await Promise.all([
          db.from("variants").select("barcode, title, stock, on_sale").eq("store_id", s.id).limit(2000),
          db.from("order_lines").select("barcode, qty, status").eq("store_id", s.id).gte("order_date", new Date(Date.now() - 7 * 86_400_000).toISOString()).limit(10000),
        ]);
        const sold7: Record<string, number> = {};
        for (const l of sl ?? []) if (!CANCEL.includes(l.status ?? "")) sold7[l.barcode] = (sold7[l.barcode] ?? 0) + l.qty;
        const days = Math.min(90, Math.max(1, +(sd.params?.days ?? 7)));
        const list = stockDays(sv ?? [], sold7, days);
        if (list.length) await db.from("alerts").upsert(list.map((x) => ({ store_id: s.id, rule_id: sd.id, kind: "stock_days", ref: x.barcode, title: `${x.left} günde bitecek: ${x.title}`, body: `Stok ${x.stock} adet, günde ortalama ${x.perDay.toFixed(1)} satış. Tedarik siparişini şimdi ver.` })), { onConflict: "store_id,kind,ref,day", ignoreDuplicates: true });
        r.stock_days = list.length;
      }

      // 2c) Reklam günlük bütçe sınırı (rapor satırlarından)
      const { data: ab } = await db.from("rules").select("id, params").eq("store_id", s.id).eq("kind", "ad_budget").eq("on", true).maybeSingle();
      if (ab && +ab.params?.daily > 0) {
        const { data: ar } = await db.from("ad_reports").select("spend, period_start, period_end").eq("store_id", s.id).gte("period_end", new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10));
        if (ar?.length) {
          const days = Math.max(1, Math.round((Math.max(...ar.map((x) => +new Date(x.period_end))) - Math.min(...ar.map((x) => +new Date(x.period_start)))) / 86_400_000) + 1);
          const perDay = ar.reduce((t, x) => t + +x.spend, 0) / days;
          if (perDay > +ab.params.daily) await db.from("alerts").upsert({ store_id: s.id, rule_id: ab.id, kind: "ad_budget", ref: "b", title: "Reklam bütçesi sınırı aşıldı", body: `Günlük ortalama ${tl0(perDay)}, sınırın ${tl0(+ab.params.daily)}. Trendyol reklam panelinde bütçeyi düşür.` }, { onConflict: "store_id,kind,ref,day", ignoreDuplicates: true });
        }
      }

      // 3) Anlık bildirim
      const n = { questions: true, alerts: true, weekly: true, push: true, ...((s.notify as Record<string, unknown>) ?? {}) } as Record<string, unknown> & { quiet?: boolean; qf?: number; qt?: number };
      const { data: mem } = await db.from("store_members").select("user_id").eq("store_id", s.id).not("accepted_at", "is", null);
      const users = [s.owner_id, ...(mem ?? []).map((m) => m.user_id)].filter(Boolean);
      const { data: subs } = n.push === false ? { data: [] } : await db.from("push_subs").select("endpoint, p256dh, auth").in("user_id", users);
      const send = async (data: Record<string, unknown>) => {
        let sent = 0;
        for (const sub of subs ?? []) {
          try { const st = await sendPush(sub, data, vapid); if (st === 404 || st === 410) await db.from("push_subs").delete().eq("endpoint", sub.endpoint); else if (st < 300) sent++; } catch { /* tek abonelik hatası diğerlerini durdurmaz */ }
        }
        return sent;
      };
      // Zamanı gelen hatırlatmalar (kampanya bitişi, şikâyet süresi, sezon hazırlığı): uyarıya düşer, anlık bildirim gider.
      const { data: due } = await db.from("reminders").select("id, title, note, url").eq("store_id", s.id).is("pushed_at", null).is("done_at", null).lte("due_at", new Date().toISOString()).limit(20);
      if (due?.length && !quiet(n)) {
        await db.from("alerts").upsert(due.map((x) => ({ store_id: s.id, kind: "reminder", ref: x.id, title: `Hatırlatma: ${x.title}`, body: x.note ?? "" })), { onConflict: "store_id,kind,ref,day", ignoreDuplicates: true });
        if (subs?.length) r.reminded = await send({ title: `${s.name} · hatırlatma`, body: due.map((x) => x.title).slice(0, 3).join("\n"), url: due[0].url ?? "/panel.html#ozet", tag: "calfa-rem-" + s.id });
        await db.from("reminders").update({ pushed_at: new Date().toISOString() }).in("id", due.map((x) => x.id));
      }

      // Pazartesi 08:00 (İstanbul) haftalık rapor e-postası (e-posta anahtarı tanımlıysa)
      const istE = new Date(Date.now() + 3 * 3_600_000);
      if (RESEND && n.email !== false && n.weekly_email && istE.getUTCDay() === 1 && istE.getUTCHours() >= 8 && (!s.weekly_mail_at || Date.now() - new Date(s.weekly_mail_at).getTime() > 3 * 86_400_000)) {
        const wk = Date.now() - 7 * 86_400_000, wk2 = Date.now() - 14 * 86_400_000;
        const [{ data: ol }, { data: op }, { data: wv }, { data: bbx }, { count: waiting }] = await Promise.all([
          db.from("order_lines").select("barcode, product_name, qty, revenue, status, order_number").eq("store_id", s.id).gte("order_date", new Date(wk).toISOString()).limit(10000),
          db.from("order_lines").select("barcode, product_name, qty, revenue, status, order_number").eq("store_id", s.id).gte("order_date", new Date(wk2).toISOString()).lt("order_date", new Date(wk).toISOString()).limit(10000),
          db.from("variants").select("barcode, title, sale_price, min_price, cost, commission, vat_rate, cargo_cost, other_cost, stock, on_sale").eq("store_id", s.id).limit(2000),
          db.from("buybox").select("barcode, buybox_order, buybox_price").eq("store_id", s.id),
          db.from("questions").select("id", { count: "exact", head: true }).eq("store_id", s.id).in("status", PENDING),
        ]);
        const bm = new Map((bbx ?? []).map((b) => [b.barcode, b]));
        const vars = (wv ?? []).map((v) => ({ ...v, sale_price: v.sale_price == null ? null : +v.sale_price, cost: v.cost == null ? null : +v.cost, commission: v.commission == null ? null : +v.commission, vat_rate: v.vat_rate == null ? null : +v.vat_rate, cargo_cost: v.cargo_cost == null ? null : +v.cargo_cost, other_cost: v.other_cost == null ? null : +v.other_cost, min_price: null, bb_order: bm.get(v.barcode)?.buybox_order ?? null, bb_price: bm.get(v.barcode)?.buybox_price == null ? null : +bm.get(v.barcode)!.buybox_price })) as WV[];
        const w = weekly(ol ?? [], op ?? [], vars, waiting ?? 0);
        const { data: own } = await db.auth.admin.getUserById(s.owner_id);
        const extra = Array.isArray(n.email_to) ? (n.email_to as string[]).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)).slice(0, 5) : [];
        const to = [...new Set([own?.user?.email, ...extra].filter(Boolean) as string[])];
        if (to.length) r.mail = await mail(to, `${s.name} · haftalık özet: ${Math.round(w.rev).toLocaleString("tr-TR")} TL ciro`, weeklyHtml(s.name, w, waiting ?? 0, SITE));
        await db.from("stores").update({ weekly_mail_at: new Date().toISOString() }).eq("id", s.id);
      }

      if (subs?.length) {
        const from = s.push_at ?? new Date(Date.now() - 10 * 60_000).toISOString(), now = new Date().toISOString();
        const [{ data: nq }, { data: na }] = await Promise.all([
          n.questions ? db.from("questions").select("product_name").eq("store_id", s.id).in("status", PENDING).gt("created_at", from) : { data: [] },
          n.alerts ? db.from("alerts").select("title").eq("store_id", s.id).is("read_at", null).gt("created_at", from).order("created_at", { ascending: false }) : { data: [] },
        ]);
        const q = nq ?? [], a = na ?? [];
        if ((q.length || a.length) && !quiet(n)) {
          const title = q.length && a.length ? `${q.length} yeni soru, ${a.length} uyarı` : q.length ? `${q.length} yeni müşteri sorusu` : a.length === 1 ? a[0].title : `${a.length} yeni uyarı`;
          const lines = [...(q.length ? [`Soru: ${q.slice(0, 2).map((x) => x.product_name || "ürün").join(", ")}`] : []), ...a.slice(0, 3).map((x) => x.title)];
          r.pushed = await send({ title: `${s.name} · ${title}`, body: lines.join("\n"), url: q.length ? "/panel.html#sorular" : "/panel.html#ozet", tag: "calfa-" + s.id });
          await db.from("stores").update({ push_at: now }).eq("id", s.id);
        } else if (!q.length && !a.length) await db.from("stores").update({ push_at: now }).eq("id", s.id);

        // Pazartesi 08:00 (İstanbul) haftalık özet
        const ist = new Date(Date.now() + 3 * 3_600_000);
        if (n.weekly && ist.getUTCDay() === 1 && ist.getUTCHours() >= 8 && (!s.weekly_push_at || Date.now() - new Date(s.weekly_push_at).getTime() > 3 * 86_400_000)) {
          const { data: ol } = await db.from("order_lines").select("order_number, revenue, status, product_name, qty").eq("store_id", s.id).gte("order_date", new Date(Date.now() - 7 * 86_400_000).toISOString()).limit(5000);
          const ok = (ol ?? []).filter((l) => !CANCEL.includes(l.status ?? "")), rev = ok.reduce((t, l) => t + +l.revenue, 0), orders = new Set(ok.map((l) => l.order_number)).size;
          const by: Record<string, number> = {}; for (const l of ok) by[l.product_name ?? "-"] = (by[l.product_name ?? "-"] ?? 0) + l.qty;
          const top = Object.entries(by).sort((x, y) => y[1] - x[1])[0];
          r.weekly = await send({ title: `${s.name} · haftalık özet`, body: `Geçen 7 gün: ${orders} sipariş, ${tl0(rev)} ciro.${top ? ` En çok satan: ${top[0]} (${top[1]} adet).` : ""} Bu haftanın işi raporda.`, url: "/panel.html#rapor", tag: "calfa-week-" + s.id });
          await db.from("stores").update({ weekly_push_at: new Date().toISOString() }).eq("id", s.id);
        }
      }
    } catch (e) {
      r.error = String(e).slice(0, 300);
      await db.from("events").insert({ store_id: s.id, kind: "automation_failed", detail: { error: String(e).slice(0, 300) } });
    }
    report.push(r);
  }
  return json({ ok: true, report });
});
