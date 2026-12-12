// Genel JSON üretimi: araçlar (ilan yazarı, Calfa'ya sor) için. Sağlayıcı seçimi draft.ts ile aynı.
import Anthropic from "npm:@anthropic-ai/sdk";
import { GoogleGenAI } from "npm:@google/genai";
import { PROVIDER } from "./draft.ts";

const CLAUDE_MODEL = Deno.env.get("CALFA_MODEL") ?? "claude-opus-5-5";
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.8-flash";
let claude: Anthropic | undefined;
let gemini: GoogleGenAI | undefined;

export type GenResult = { data: Record<string, unknown> | null; refused: boolean; model: string };

export type Img = { mime: string; data: string };
export async function generateJson(system: string, user: string, schema: Record<string, unknown>, img?: Img): Promise<GenResult> {
  if (PROVIDER === "gemini") {
    gemini ??= new GoogleGenAI({ apiKey: Deno.env.get("GEMINI_API_KEY") });
    const res = await gemini.models.generateContent({
      model: GEMINI_MODEL, contents: img ? [{ role: "user", parts: [{ inlineData: { mimeType: img.mime, data: img.data } }, { text: user }] }] : user,
      config: { systemInstruction: system, responseMimeType: "application/json", responseJsonSchema: schema },
    });
    const f = res.candidates?.[0]?.finishReason;
    if (res.promptFeedback?.blockReason || f === "SAFETY" || f === "PROHIBITED_CONTENT") return { data: null, refused: true, model: GEMINI_MODEL };
    return { data: JSON.parse(res.text ?? "{}"), refused: false, model: GEMINI_MODEL };
  }
  claude ??= new Anthropic();
  const res = await claude.beta.messages.create({
    model: CLAUDE_MODEL, max_tokens: 6000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default", system,
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: img ? [{ type: "image", source: { type: "base64", media_type: img.mime, data: img.data } }, { type: "text", text: user }] : user }],
  } as unknown as Anthropic.Beta.MessageCreateParamsNonStreaming);
  if (res.stop_reason === "refusal") return { data: null, refused: true, model: res.model };
  const text = res.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("");
  return { data: JSON.parse(text), refused: false, model: res.model };
}
