// Müşteriye açık bağlantılar (teklif, site, seçki, bayi, bakım kartı, teslimat provası, boş saat, şube kontrolü) ve pilot başvurusu.
// Oturum gerektirmez; her kayıt yalnızca token ile bulunur. Maliyet, iç not ve kişisel bilgiler asla dışarı verilmez.
import { admin, json } from "../_shared/db.ts";

const S = (v: unknown, max = 500) => typeof v === "string" ? v.trim().slice(0, max) : "";
const N = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const TOKEN = /^[A-Za-z0-9_-]{3,40}$/;

async function ipHash(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
  const day = new Date().toISOString().slice(0, 10);
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|" + day + "|calfa"));
  return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}

type Rec = { id: string; store_id: string; kind: string; title: string; status: string; data: any; token: string; token_expires: string | null; parent_id: string | null; starts_at: string | null; ends_at: string | null; amount: number | null };

const sum = (lines: any[]) => (lines || []).reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.price) || 0), 0);
const pubLines = (lines: any[]) => (lines || []).map((l) => ({ item: S(l.item, 200), code: S(l.code, 60), qty: Number(l.qty) || 0, unit: S(l.unit, 20), price: Number(l.price) || 0 }));

function project(r: Rec, store: { name: string }) {
  const d = r.data || {};
  const base = { kind: r.kind, title: r.title, status: r.status, business: store.name };
  if (r.kind === "quote") {
    const sent = (d.versions || []).filter((v: any) => v.sent_at);
    const cur = sent[sent.length - 1], prev = sent[sent.length - 2];
    if (!cur) return { ...base, empty: true };
    const opt = (o: any) => ({ name: S(o.name, 80), days: N(o.days), lines: pubLines(o.lines), total: sum(o.lines) });
    return {
      ...base, v: cur.v, sent_at: cur.sent_at, valid_until: d.valid_until || null, note: S(cur.note, 1000), excluded: S(d.excluded, 600),
      options: (cur.options || []).map(opt),
      prev: prev ? { v: prev.v, options: (prev.options || []).map(opt) } : null,
      questions: (d.questions_public || []).map((x: string) => S(x, 200)),
      chosen: d.chosen ? { v: d.chosen.v, option: d.chosen.option, at: d.chosen.at } : null,
      approved: d.approved ? { v: d.approved.v, at: d.approved.at } : null,
      production: d.production?.v ? { v: d.production.v, direction: S(d.production.direction, 200), notes: S(d.production.public_notes, 600) } : null,
    };
  }
  if (r.kind === "site") return { ...base, site: { sector: S(d.sector, 30), headline: S(d.headline, 140), intro: S(d.intro, 800), region: S(d.region, 200), color: /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : "#14532d", price_mode: S(d.price_mode, 30), cta: S(d.cta, 60), questions: (d.questions || []).slice(0, 20), photos: (d.photos || []).slice(0, 3) } };
  if (r.kind === "selection") return { ...base, valid_until: d.valid_until || null, items: (d.items || []).map((i: any) => ({ name: S(i.name, 120), code: S(i.code, 60), price: N(i.price), note: S(i.note, 300), hex: /^#[0-9a-f]{6}$/i.test(i.hex || "") ? i.hex : null, img: typeof i.img === "string" && i.img.startsWith("data:image/") ? i.img : null })), removed: d.removed || [], room: !!d.room };
  if (r.kind === "service_card") return { ...base, card: { model: S(d.model, 120), installed_at: d.installed_at || null, interval_months: N(d.interval_months), next_due: d.next_due || null, items: (d.items || []).map((x: any) => S(x, 120)).slice(0, 20) } };
  if (r.kind === "dealer") return { ...base, dealer: S(d.name, 120), updated_at: d.prices_updated_at || null, prices: (d.prices || []).map((p: any) => ({ code: S(p.code, 60), name: S(p.name, 160), price: N(p.price), case_qty: N(p.case_qty) || 1, stock: N(p.stock) })), last_order: d.last_order || [] };
  if (r.kind === "delivery_check") return { ...base, pkg: d.pkg || null, answers: d.answers || null };
  if (r.kind === "branch_check") { const subs = d.subs || {}; return { ...base, branch: S(d.branch, 120), due: d.due || null, items: (d.items || []).slice(0, 40).map((it: any, i: number) => ({ t: S(it.t, 160), hint: S(it.hint, 300), ask_price: it.price != null && it.price !== "", sent: !!(subs[i]?.photo || subs[i]?.note), verified: !!subs[i]?.verified, rejected: subs[i]?.rejected ? S(subs[i].reason, 200) || true : false })) }; }
  if (r.kind === "booking") return { ...base, starts_at: r.starts_at, ends_at: r.ends_at, offer: S(d.offer_text, 300) };
  return base;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  if (req.method !== "POST") return json({ error: "POST bekleniyor" }, 405);
  let b: any; try { b = await req.json(); } catch { return json({ error: "Geçersiz istek" }, 400); }
  const db = admin(); const ih = await ipHash(req);
  const since = new Date(Date.now() - 3600_000).toISOString();

  if (b.action === "pilot") {
    if (S(b.hp)) return json({ ok: true });
    const row = { name: S(b.ad, 120), email: S(b.eposta, 200), phone: S(b.tel, 30), store_name: S(b.magaza, 120), marketplace: S(b.pazaryeri, 40), daily_questions: S(b.soru, 20), category: S(b.kategori, 60), try_job: S(b.is, 60) || null, monthly_volume: S(b.hacim, 40) || null, note: S(b.not, 2000) || null, ip_hash: ih };
    if (row.name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email) || row.phone.replace(/\D/g, "").length < 10 || !row.store_name || b.kvkk !== true) return json({ error: "Lütfen zorunlu alanları doldur." }, 400);
    const { count } = await db.from("pilot_applications").select("id", { count: "exact", head: true }).eq("ip_hash", ih).gte("created_at", since);
    if ((count ?? 0) >= 5) return json({ error: "Çok fazla başvuru. Bir saat sonra yeniden dene." }, 429);
    const { error } = await db.from("pilot_applications").insert(row);
    if (error) return json({ error: "Başvuru kaydedilemedi." }, 500);
    return json({ ok: true });
  }

  const token = S(b.token, 40);
  if (!TOKEN.test(token)) return json({ error: "Bağlantı geçersiz." }, 404);
  const { data: r } = await db.from("biz_records").select("id, store_id, kind, title, status, data, token, token_expires, parent_id, starts_at, ends_at, amount").eq("token", token).maybeSingle<Rec>();
  if (!r || r.status === "kapali" || (r.token_expires && new Date(r.token_expires) < new Date())) return json({ error: "Bu bağlantının süresi dolmuş ya da kapatılmış. İşletmeyle iletişime geç." }, 404);
  const { data: store } = await db.from("stores").select("name").eq("id", r.store_id).single();
  const log = (kind: string, data: unknown = {}) => db.from("biz_events").insert({ store_id: r.store_id, record_id: r.id, kind, data, ip_hash: ih });

  if (b.action === "get") {
    const out: any = project(r, store!);
    if (r.kind === "site") {
      const { data: refs } = await db.from("biz_records").select("id, title, data").eq("store_id", r.store_id).eq("kind", "reference").eq("status", "yayinda").order("updated_at", { ascending: false }).limit(12);
      out.refs = (refs || []).map((x: any) => ({ id: x.id, title: x.title, scope: S(x.data?.scope, 300), region: S(x.data?.region, 80), before: x.data?.before || null, after: x.data?.after || null }));
    }
    await log("view");
    return json({ ok: true, rec: out });
  }

  const { count } = await db.from("biz_events").select("id", { count: "exact", head: true }).eq("record_id", r.id).eq("ip_hash", ih).gte("created_at", since);
  if ((count ?? 0) >= 40) return json({ error: "Çok fazla işlem. Biraz sonra yeniden dene." }, 429);
  const d = r.data || {};
  const now = new Date().toISOString();
  const lead = async (data: Record<string, unknown>, title: string) => {
    const { count: c } = await db.from("biz_events").select("id", { count: "exact", head: true }).eq("store_id", r.store_id).eq("kind", "lead").eq("ip_hash", ih).gte("created_at", since);
    if ((c ?? 0) >= 8) return false;
    await db.from("biz_records").insert({ store_id: r.store_id, kind: "lead", parent_id: r.id, title: title.slice(0, 200), status: "yeni", data: { ...data, source: r.kind, at: now }, created_by: null });
    await log("lead", { title });
    return true;
  };

  if (r.kind === "quote") {
    const sent = (d.versions || []).filter((v: any) => v.sent_at); const cur = sent[sent.length - 1];
    if (!cur) return json({ error: "Teklif henüz gönderilmedi." }, 400);
    if (b.action === "choose") {
      const i = N(b.option); const name = S(b.name, 80);
      if (i == null || !cur.options?.[i] || name.length < 2) return json({ error: "Bir seçenek işaretle ve adını yaz." }, 400);
      d.chosen = { v: cur.v, option: i, name, at: now, note: S(b.note, 600) };
      await db.from("biz_records").update({ data: d, status: "secildi", amount: sum(cur.options[i].lines) }).eq("id", r.id);
      await log("choose", { v: cur.v, option: i, name }); return json({ ok: true });
    }
    if (b.action === "change") {
      const text = S(b.text, 1000); if (text.length < 3) return json({ error: "İstediğin değişikliği yaz." }, 400);
      d.change_requests = [...(d.change_requests || []), { v: cur.v, text, at: now, done: false }].slice(-30);
      await db.from("biz_records").update({ data: d, status: "degisiklik" }).eq("id", r.id);
      await log("change", { v: cur.v, text }); return json({ ok: true });
    }
    if (b.action === "approve") {
      const name = S(b.name, 80);
      if (!d.production?.v || d.production.v !== cur.v || d.chosen?.v !== cur.v || name.length < 2) return json({ error: "Onaylanacak güncel bir üretim özeti yok." }, 400);
      d.approved = { v: cur.v, name, at: now };
      await db.from("biz_records").update({ data: d, status: "onaylandi" }).eq("id", r.id);
      await log("approve", { v: cur.v, name }); return json({ ok: true });
    }
  }
  if (r.kind === "site" && b.action === "lead") {
    if (S(b.hp)) return json({ ok: true });
    const name = S(b.name, 80), contact = S(b.contact, 120);
    if (name.length < 2 || contact.length < 5) return json({ error: "Adını ve telefon ya da e-postanı yaz." }, 400);
    const answers: Record<string, string> = {}; for (const [k, v] of Object.entries(b.answers || {}).slice(0, 30)) answers[S(k, 40)] = S(v, 600);
    const photos = (Array.isArray(b.photos) ? b.photos : []).filter((p: unknown) => typeof p === "string" && p.startsWith("data:image/jpeg;base64,") && p.length < 90000).slice(0, 3);
    if (!(await lead({ name, contact, answers, photos, ref: S(b.ref, 40) || null, kvkk: b.kvkk === true }, name + " · " + (S(answers.hizmet, 60) || "site talebi")))) return json({ error: "Çok fazla talep. Biraz sonra yeniden dene." }, 429);
    return json({ ok: true });
  }
  if (r.kind === "selection") {
    if (b.action === "remove") { const code = S(b.code, 60); d.removed = [...new Set([...(d.removed || []), code])].slice(0, 50); await db.from("biz_records").update({ data: d }).eq("id", r.id); await log("remove", { code }); return json({ ok: true }); }
    if (b.action === "restore") { const code = S(b.code, 60); d.removed = (d.removed || []).filter((x: string) => x !== code); await db.from("biz_records").update({ data: d }).eq("id", r.id); await log("restore", { code }); return json({ ok: true }); }
    if (b.action === "request") {
      const name = S(b.name, 80), contact = S(b.contact, 120); if (name.length < 2 || contact.length < 5) return json({ error: "Adını ve telefonunu yaz." }, 400);
      const kept = (d.items || []).filter((i: any) => !(d.removed || []).includes(i.code)).map((i: any) => i.code);
      await db.from("biz_records").update({ status: "talep" }).eq("id", r.id);
      if (!(await lead({ name, contact, kept, want: S(b.want, 40), note: S(b.note, 600), sample: S(b.sample, 200) }, name + " · seçki: " + r.title))) return json({ error: "Çok fazla talep." }, 429);
      return json({ ok: true });
    }
  }
  if (r.kind === "service_card" && b.action === "request") {
    const contact = S(b.contact, 120); if (contact.length < 5) return json({ error: "Telefonunu yaz." }, 400);
    if (!(await lead({ contact, want: S(b.want, 20), note: S(b.note, 600), card: r.title }, "Bakım kartı: " + r.title))) return json({ error: "Çok fazla talep." }, 429);
    return json({ ok: true });
  }
  if (r.kind === "dealer" && b.action === "order") {
    const prices = new Map((d.prices || []).map((p: any) => [String(p.code), p]));
    const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 300).map((l: any) => ({ code: S(l.code, 60), qty: Math.floor(N(l.qty) || 0) })).filter((l: any) => l.qty > 0 && prices.has(l.code));
    const bad = lines.filter((l: any) => l.qty % (Number((prices.get(l.code) as any).case_qty) || 1) !== 0);
    if (!lines.length) return json({ error: "Sipariş boş." }, 400);
    if (bad.length) return json({ error: "Koli adedine uymayan satır var: " + bad.map((x: any) => x.code).join(", ") }, 400);
    const total = lines.reduce((a: number, l: any) => a + l.qty * (Number((prices.get(l.code) as any).price) || 0), 0);
    await db.from("biz_records").insert({ store_id: r.store_id, kind: "order", parent_id: r.id, title: (d.name || r.title) + " siparişi", status: "taslak", amount: total, data: { lines, note: S(b.note, 600), at: now, reorder: !!b.reorder }, created_by: null });
    await log("order", { n: lines.length, total }); return json({ ok: true, total });
  }
  if (r.kind === "delivery_check" && b.action === "answer") {
    const a: Record<string, unknown> = {}; for (const [k, v] of Object.entries(b.answers || {}).slice(0, 30)) a[S(k, 40)] = typeof v === "number" ? v : S(v, 300);
    d.answers = { ...a, at: now }; await db.from("biz_records").update({ data: d, status: "cevaplandi" }).eq("id", r.id); await log("answer"); return json({ ok: true });
  }
  if (r.kind === "branch_check" && b.action === "submit") {
    const i = N(b.idx); if (i == null || i < 0 || !d.items?.[i]) return json({ error: "Madde bulunamadı." }, 400);
    const photo = typeof b.photo === "string" && b.photo.startsWith("data:image/jpeg;base64,") && b.photo.length < 120000 ? b.photo : null;
    const note = S(b.note, 400), price = N(b.price);
    if (!photo && !note) return json({ error: "Fotoğraf ya da not ekle." }, 400);
    d.subs = d.subs || {}; d.subs[i] = { photo, note, price, at: now, by: S(b.name, 60) };
    await db.from("biz_records").update({ data: d, status: "geldi" }).eq("id", r.id); await log("submit", { idx: i }); return json({ ok: true });
  }
  if (r.kind === "booking" && b.action === "claim") {
    const name = S(b.name, 80); if (name.length < 2) return json({ error: "Adını yaz." }, 400);
    const { data: up } = await db.from("biz_records").update({ status: "alindi", data: { ...d, claimed: { name, contact: S(b.contact, 120), at: now } } }).eq("id", r.id).eq("status", "teklif").select("id");
    await log("claim", { name, ok: !!up?.length });
    if (!up?.length) return json({ error: "Bu saat az önce başka biri tarafından alındı." }, 409);
    return json({ ok: true });
  }
  return json({ error: "Bu işlem bu bağlantıda yapılamaz." }, 400);
});
