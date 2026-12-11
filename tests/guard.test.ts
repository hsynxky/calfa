import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAnswer, hasTerm, unsupportedNumbers } from "../supabase/functions/_shared/guard.ts";

test("kısa cevap reddedilir", () => {
  assert.equal(checkAnswer("Evet.").ok, false);
});
test("uzun cevap reddedilir", () => {
  assert.equal(checkAnswer("a".repeat(2001)).ok, false);
});
test("temiz cevap geçer", () => {
  const r = checkAnswer("Merhaba, ürünümüz 42 numara kalıbında üretilmektedir. İyi alışverişler.");
  assert.deepEqual(r, { ok: true, problems: [] });
});
test("telefon ve e-posta yakalanır", () => {
  assert.equal(checkAnswer("Bize 0532 123 45 67 numarasından ulaşın lütfen.").ok, false);
  assert.equal(checkAnswer("Detay için ornek@alanadi.com adresine yazın.").ok, false);
});
test("yasaklı kelime yakalanır, kelime içinde yanlış alarm yok", () => {
  assert.equal(checkAnswer("Siparişinizi WhatsApp üzerinden de sorabilirsiniz.").ok, false);
  assert.equal(hasTerm("bu defter çok güzel", "eft"), false);
  assert.equal(hasTerm("eft ile ödeyin", "eft"), true);
});
test("kendi pazaryerinin adı serbest", () => {
  assert.equal(checkAnswer("Hepsiburada mağazamızdan güvenle alabilirsiniz.", { marketplace: "hepsiburada" }).ok, true);
  assert.equal(checkAnswer("Hepsiburada mağazamızdan güvenle alabilirsiniz.", { marketplace: "trendyol" }).ok, false);
});
test("kaynakta olmayan sayılar işaretlenir", () => {
  assert.deepEqual(unsupportedNumbers("Kumaş %100 pamuk, 2 yıl garanti.", ["%100 pamuk"]), ["2"]);
  assert.deepEqual(unsupportedNumbers("Fiyat 1.250,50 TL", ["1250,50 TL"]), []);
});
test("birden fazla ondalıklı sayı", () => {
  assert.deepEqual(unsupportedNumbers("En 2,5 boy 3,5 metre", ["2,5 x 3,5 m"]), []);
});
