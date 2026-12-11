// Claude ile kaynaklı cevap taslağı.
import Anthropic from "npm:@anthropic-ai/sdk";
import { buildUserPrompt, OUTPUT_SCHEMA, parseDraft, SYSTEM, type DraftOut, type Faq, type Product } from "./prompt.ts";

export const MODEL = Deno.env.get("CALFA_MODEL") ?? "claude-opus-5-5";
let client: Anthropic | undefined; // ANTHROPIC_API_KEY Supabase secret'ından okunur; ilk kullanımda oluşturulur

export async function draftAnswer(question: string, product: Product | null, faqs: Faq[]): Promise<{ out: DraftOut | null; refused: boolean; model: string }> {
  client ??= new Anthropic();
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    output_config: { effort: "low", format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
    messages: [{ role: "user", content: buildUserPrompt(question, product, faqs) }],
  } as unknown as Anthropic.Beta.MessageCreateParamsNonStreaming);
  if (res.stop_reason === "refusal") return { out: null, refused: true, model: res.model };
  const text = res.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("");
  return { out: parseDraft(text), refused: false, model: res.model };
}
