import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchWaitingQuestions, postAnswer, tyHeaders, TyError } from "../supabase/functions/_shared/trendyol.ts";

const c = { sellerId: "12345", key: "k", secret: "s" };
const res = (status: number, body: unknown, h: Record<string, string> = {}) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: h });

test("başlıklar doğru", () => {
  const h = tyHeaders(c);
  assert.equal(h.Authorization, "Basic " + btoa("k:s"));
  assert.equal(h["User-Agent"], "12345 - SelfIntegration");
});
test("sayfalı çekme ve URL", async () => {
  const urls: string[] = [];
  const fetchFn = async (u: any) => {
    urls.push(String(u));
    const page = Number(new URL(String(u)).searchParams.get("page"));
    return res(200, { content: [{ id: page, text: "s", status: "WAITING_FOR_ANSWER", creationDate: 1 }], totalPages: 3 });
  };
  const qs = await fetchWaitingQuestions(c, { fetchFn: fetchFn as any });
  assert.equal(qs.length, 3);
  assert.equal(urls.length, 3);
  assert.match(urls[0], /^https:\/\/apigw\.trendyol\.com\/integration\/qna\/sellers\/12345\/questions\/filter\?/);
  assert.match(urls[0], /status=WAITING_FOR_ANSWER/);
  assert.match(urls[0], /size=50/);
});
test("429 sonrası tekrar dener", async () => {
  let n = 0;
  const fetchFn = async () => (++n === 1 ? res(429, "yavaş") : res(200, { content: [], totalPages: 1 }));
  const qs = await fetchWaitingQuestions(c, { fetchFn: fetchFn as any, baseDelayMs: 1 });
  assert.equal(n, 2);
  assert.deepEqual(qs, []);
});
test("400 hemen hata verir, cevap gövdesi doğru", async () => {
  let body = "";
  let n = 0;
  const fetchFn = async (_u: any, init: any) => { n++; body = init.body; return res(400, "yasakli kelime"); };
  await assert.rejects(postAnswer(c, 77, "Merhaba, stokta var.", { fetchFn: fetchFn as any, baseDelayMs: 1 }), (e: any) => e instanceof TyError && e.status === 400);
  assert.equal(n, 1);
  assert.deepEqual(JSON.parse(body), { text: "Merhaba, stokta var." });
});
test("5xx'te postAnswer en fazla 3 kez dener", async () => {
  let n = 0;
  const fetchFn = async () => { n++; return res(503, "down"); };
  await assert.rejects(postAnswer(c, 1, "Merhaba, stokta var.", { fetchFn: fetchFn as any, baseDelayMs: 1 }));
  assert.equal(n, 3);
});
