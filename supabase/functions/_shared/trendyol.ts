// Trendyol soru-cevap API istemcisi.
// Belgeler: https://developers.trendyol.com/v2.0/docs/getting-customer-questions
//           https://developers.trendyol.com/v2.0/docs/answering-customer-questions

export type TyCreds = { sellerId: string; key: string; secret: string };
export type TyQuestion = {
  id: number | string;
  text: string;
  status: string;
  creationDate: number;
  productName?: string;
  productMainId?: string;
  webUrl?: string;
};

export const TY_PROD = "https://apigw.trendyol.com";
export const TY_STAGE = "https://stageapigw.trendyol.com";

export class TyError extends Error {
  constructor(public status: number, public body: string) {
    super(`Trendyol ${status}: ${body.slice(0, 300)}`);
  }
}

type Fetch = typeof fetch;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function tyHeaders(c: TyCreds): Record<string, string> {
  const token = btoa(`${c.key}:${c.secret}`);
  return {
    Authorization: `Basic ${token}`,
    "User-Agent": `${c.sellerId} - SelfIntegration`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

// 429 ve 5xx hatalarında artan beklemeyle tekrar dener.
export async function tyRequest(
  c: TyCreds,
  path: string,
  init: RequestInit = {},
  opts: { base?: string; fetchFn?: Fetch; retries?: number; baseDelayMs?: number } = {},
): Promise<unknown> {
  const { base = TY_PROD, fetchFn = fetch, retries = 4, baseDelayMs = 1000 } = opts;
  let last: TyError | undefined;
  for (let i = 0; i <= retries; i++) {
    const res = await fetchFn(base + path, { ...init, headers: { ...tyHeaders(c), ...(init.headers ?? {}) } });
    const body = await res.text();
    if (res.ok) return body ? JSON.parse(body) : {};
    last = new TyError(res.status, body);
    if (res.status !== 429 && res.status < 500) throw last;
    const ra = Number(res.headers.get("retry-after"));
    await sleep(Number.isFinite(ra) && ra > 0 ? ra * 1000 : baseDelayMs * 2 ** i);
  }
  throw last!;
}

// Cevap bekleyen soruları sayfa sayfa çeker (en fazla 50'şer).
export async function fetchWaitingQuestions(
  c: TyCreds,
  opts: { base?: string; fetchFn?: Fetch; startDate?: number; endDate?: number; maxPages?: number; baseDelayMs?: number } = {},
): Promise<TyQuestion[]> {
  const out: TyQuestion[] = [];
  const maxPages = opts.maxPages ?? 10;
  for (let page = 0; page < maxPages; page++) {
    const q = new URLSearchParams({
      supplierId: c.sellerId,
      status: "WAITING_FOR_ANSWER",
      page: String(page),
      size: "50",
      orderByField: "CreatedDate",
      orderByDirection: "ASC",
    });
    if (opts.startDate) q.set("startDate", String(opts.startDate));
    if (opts.endDate) q.set("endDate", String(opts.endDate));
    const r = (await tyRequest(c, `/integration/qna/sellers/${encodeURIComponent(c.sellerId)}/questions/filter?${q}`, { method: "GET" }, opts)) as {
      content?: TyQuestion[];
      totalPages?: number;
    };
    out.push(...(r.content ?? []));
    if (r.totalPages === undefined || page + 1 >= r.totalPages) break;
  }
  return out;
}

export async function postAnswer(
  c: TyCreds,
  questionId: string | number,
  text: string,
  opts: { base?: string; fetchFn?: Fetch; baseDelayMs?: number } = {},
): Promise<unknown> {
  return tyRequest(
    c,
    `/integration/qna/sellers/${encodeURIComponent(c.sellerId)}/questions/${encodeURIComponent(String(questionId))}/answers`,
    { method: "POST", body: JSON.stringify({ text }) },
    { ...opts, retries: 2 },
  );
}
