import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import OpenAI from "openai";
import { PRICES, geminiCost, llmCost, type Cost } from "./cost";

// The text model behind the coach and the Roman rewrite. Gemini by default; LLM_PROVIDER=openai points it at any
// OpenAI-compatible API (a gateway, Sarvam, OpenAI itself): switching provider is env only. Audio stays Gemini/Sarvam.
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
export type ThinkingLevelName = "minimal" | "low" | "medium" | "high";
export const DEFAULT_REASONING_MODEL = "gemini-3.8-flash";
export const DEFAULT_THINKING_LEVEL: ThinkingLevelName = "medium";

const THINKING_MAP: Record<ThinkingLevelName, ThinkingLevel> = {
  minimal: ThinkingLevel.MINIMAL,
  low: ThinkingLevel.LOW,
  medium: ThinkingLevel.MEDIUM,
  high: ThinkingLevel.HIGH,
};

export type Llm = {
  provider: "gemini" | "openai";
  apiKey: string;
  model: string;
  baseUrl?: string;
  usdPerM?: [number, number];
  thinkingLevel?: ThinkingLevelName;
};

function parseThinkingLevel(raw: string | undefined): ThinkingLevelName {
  const normalized = raw?.trim().toLowerCase();
  return normalized && Object.prototype.hasOwnProperty.call(THINKING_MAP, normalized)
    ? (normalized as ThinkingLevelName)
    : DEFAULT_THINKING_LEVEL;
}

function openaiLlmFromEnv(env: Record<string, string | undefined>, model: string | undefined, usdPerM: [number, number]): Llm | undefined {
  const { LLM_API_KEY: apiKey, LLM_BASE_URL: baseUrl } = env;
  // prices are optional: unset, the cost line logs ₹0 (tokens are still counted)
  return apiKey && baseUrl && model
    ? { provider: "openai", apiKey, baseUrl, model, usdPerM }
    : undefined;
}

// undefined when the chosen provider isn't fully configured: the routes answer 503.
export function llmFromEnv(env: Record<string, string | undefined> = process.env): Llm | undefined {
  if (env.LLM_PROVIDER === "openai") return openaiLlmFromEnv(env, env.LLM_MODEL, [Number(env.LLM_IN_USD_PER_M) || 0, Number(env.LLM_OUT_USD_PER_M) || 0]);
  return env.GEMINI_API_KEY ? { provider: "gemini", apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL || DEFAULT_MODEL } : undefined;
}

// Reasoning-capable model for background coding analysis; keeps the fast coach model untouched.
export function reasoningLlmFromEnv(env: Record<string, string | undefined> = process.env): Llm | undefined {
  // its own prices, so its cost isn't logged at the coach model's rate; each falls back to the coach's when unset
  if (env.LLM_PROVIDER === "openai")
    return openaiLlmFromEnv(env, env.LLM_REASONING_MODEL || env.LLM_MODEL, [
      Number(env.LLM_REASONING_IN_USD_PER_M || env.LLM_IN_USD_PER_M) || 0,
      Number(env.LLM_REASONING_OUT_USD_PER_M || env.LLM_OUT_USD_PER_M) || 0,
    ]);
  return env.GEMINI_API_KEY
    ? {
        provider: "gemini",
        apiKey: env.GEMINI_API_KEY,
        model: env.GEMINI_REASONING_MODEL || DEFAULT_REASONING_MODEL,
        thinkingLevel: parseThinkingLevel(env.GEMINI_THINKING_LEVEL),
        usdPerM: [
          Number(env.GEMINI_REASONING_IN_USD_PER_M) || PRICES.GEMINI_REASONING_IN_USD_PER_M,
          Number(env.GEMINI_REASONING_OUT_USD_PER_M) || PRICES.GEMINI_REASONING_OUT_USD_PER_M,
        ],
      }
    : undefined;
}

export const llmKeyHint = () => (process.env.LLM_PROVIDER === "openai" ? "LLM_API_KEY, LLM_BASE_URL and LLM_MODEL" : "GEMINI_API_KEY") + " not set";

// propertyOrdering is a Gemini-only schema keyword; other providers may reject unknown keywords.
export const portableSchema = (schema: object) => JSON.parse(JSON.stringify(schema, (k, v) => (k === "propertyOrdering" ? undefined : v)));

// One streamed generation. onText gets the whole reply so far after each chunk. With a schema the reply is JSON.
// Throws on a provider error.
export async function generate(
  llm: Llm,
  req: { system?: string; prompt: string; schema?: object },
  onText?: (text: string) => void,
): Promise<{ text: string; cost: Cost }> {
  let text = "";
  if (llm.provider === "gemini") {
    const stream = await new GoogleGenAI({ apiKey: llm.apiKey }).models.generateContentStream({
      model: llm.model,
      contents: req.prompt,
      // No thinkingConfig: gemini-3.5-flash-lite reports 0 thinking tokens by default (checked 10 Dec 2026), and thinkingBudget 0 is rejected
      config: {
        systemInstruction: req.system,
        ...(req.schema && { responseMimeType: "application/json", responseJsonSchema: req.schema }),
        ...(llm.thinkingLevel && { thinkingConfig: { thinkingLevel: THINKING_MAP[llm.thinkingLevel] } }),
      },
    });
    let usage;
    for await (const chunk of stream) {
      text += chunk.text ?? "";
      usage = chunk.usageMetadata ?? usage; // the last chunk carries the totals
      onText?.(text);
    }
    return { text, cost: geminiCost(usage, llm.usdPerM) }; // usdPerM unset: the coach model's PRICES
  }
  const stream = await new OpenAI({ apiKey: llm.apiKey, baseURL: llm.baseUrl }).chat.completions.create({
    model: llm.model,
    stream: true,
    stream_options: { include_usage: true },
    messages: [...(req.system ? [{ role: "system" as const, content: req.system }] : []), { role: "user" as const, content: req.prompt }],
    ...(req.schema && { response_format: { type: "json_schema" as const, json_schema: { name: "reply", schema: portableSchema(req.schema) } } }),
  });
  let usage;
  for await (const chunk of stream) {
    text += chunk.choices[0]?.delta?.content ?? "";
    usage = chunk.usage ?? usage;
    onText?.(text);
  }
  return { text, cost: llmCost(usage, llm.usdPerM) };
}
