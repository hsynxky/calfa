// Cevap gönderilmeden önceki kontroller. Trendyol kuralı: 10-2000 karakter, yasaklı kelime yok.

export const MIN_LEN = 10;
export const MAX_LEN = 2000;

// Başlangıç listesi; pilotta Trendyol'un reddettiği cevaplardan genişletilecek.
export const BANNED = [
  "whatsapp", "telegram", "instagram", "facebook", "telefon numar", "iletişime geç", "dm at", "mesaj at",
  "www.", "http", ".com", "@", "havale", "eft", "iban", "kapıda ödeme", "dışarıdan", "site dışı",
  "n11", "hepsiburada", "amazon", "çiçeksepeti", "pttavm",
];

const PHONE = /(\+?90[\s-]?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Kelime sınırı Türkçe harflerle de çalışsın diye \p{L} kullanılır ("eft" "defter"i yakalamaz).
export function hasTerm(text: string, term: string): boolean {
  if (/^[\p{L}\d ]+$/u.test(term)) return new RegExp(`(^|[^\\p{L}\\d])${esc(term)}`, "u").test(text);
  return text.includes(term);
}

export type GuardResult = { ok: boolean; problems: string[] };

export function checkAnswer(text: string, opts: { marketplace?: string } = {}): GuardResult {
  const t = (text ?? "").trim();
  const low = t.toLocaleLowerCase("tr-TR");
  const problems: string[] = [];
  if (t.length < MIN_LEN) problems.push(`Cevap en az ${MIN_LEN} karakter olmalı.`);
  if (t.length > MAX_LEN) problems.push(`Cevap en fazla ${MAX_LEN} karakter olabilir.`);
  if (PHONE.test(t)) problems.push("Cevapta telefon numarası var.");
  if (EMAIL.test(t)) problems.push("Cevapta e-posta adresi var.");
  for (const w of BANNED) {
    if (opts.marketplace && w === opts.marketplace.toLocaleLowerCase("tr-TR")) continue;
    if (hasTerm(low, w)) problems.push(`Yasaklı ifade: "${w}"`);
  }
  return { ok: problems.length === 0, problems: [...new Set(problems)] };
}

// Taslaktaki sayıların kaynaklarda geçip geçmediğine bakar; geçmiyorsa uydurma olabilir.
export function unsupportedNumbers(answer: string, sources: string[]): string[] {
  const norm = (s: string) => s.replace(/(\d)[.,](?=\d{3}\b)/g, "$1").replace(/(\d),(\d)/g, "$1.$2");
  const nums = (s: string) => (norm(s).match(/\d+(?:\.\d+)?/g) ?? []);
  const have = new Set(sources.flatMap(nums));
  return [...new Set(nums(answer))].filter((n) => !have.has(n));
}
