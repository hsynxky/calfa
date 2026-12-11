// Kaynaklı cevap taslağı. Sağlayıcı ayardan seçilir:
//   AI_PROVIDER = "gemini" | "claude"  (boşsa: GEMINI_API_KEY varsa gemini, yoksa claude)
//   GEMINI_MODEL (varsayılan gemini-3.8-flash), CALFA_MODEL (Claude için, varsayılan claude-opus-5-5)
// Yeni bir sağlayıcı eklemek için buraya bir fonksiyon daha yazmak yeterli; kontroller ve şema ortak.
import Anthropic from "npm:@anthropic-ai/sdk";
import { GoogleGenAI } from "npm:@google/genai";
import { buildUserPrompt, OUTPUT_SCHEMA, parseDraft, SYSTEM, type DraftOut, type Faq, type Product } from "./prompt.ts";

export type DraftResult = { out: DraftOut | null; refused: boolean; model: string };

export const PROVIDER = (Deno.env.get("AI_PROVIDER") ?? (Deno.env.get("GEMINI_API_KEY") ? "gemini" : "claude")).toLowerCase();
const CLAUDE_MODEL = Deno.env.get("CALFA_MODEL") ?? "claude-opus-5-5";
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.8-flash";

let claude: Anthropic | undefined;
let gemini: GoogleGenAI | undefined;

async function draftClaude(user: string): Promise<DraftResult> {
  claude ??= new Anthropic(); // ANTHROPIC_API_KEY
  const res = await claude.beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    output_config: { effort: "low", format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
    messages: [{ role: "user", content: user }],
  } as unknown as Anthropic.Beta.MessageCreateParamsNonStreaming);
  if (res.stop_reason === "refusal") return { out: null, refused: true, model: res.model };
  const text = res.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("");
  return { out: parseDraft(text), refused: false, model: res.model };
}

async function draftGemini(user: string): Promise<DraftResult> {
  gemini ??= new GoogleGenAI({ apiKey: Deno.env.get("GEMINI_API_KEY") });
  const res = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: user,
    config: { systemInstruction: SYSTEM, responseMimeType: "application/json", responseJsonSchema: OUTPUT_SCHEMA },
  });
  const finish = res.candidates?.[0]?.finishReason;
  if (res.promptFeedback?.blockReason || finish === "SAFETY" || finish === "PROHIBITED_CONTENT") {
    return { out: null, refused: true, model: GEMINI_MODEL };
  }
  return { out: parseDraft(res.text ?? ""), refused: false, model: GEMINI_MODEL };
}

export function draftAnswer(question: string, product: Product | null, faqs: Faq[]): Promise<DraftResult> {
  const user = buildUserPrompt(question, product, faqs);
  return PROVIDER === "gemini" ? draftGemini(user) : draftClaude(user);
}
