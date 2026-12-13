// What each provider call costs us in rupees (ADR 0013). Logged on the server only; never sent to the Student.
// The one place prices live: update them together with CHECKED.
import { recordSessionCost } from "./db";
import { normalizeProblemKey } from "./problem";

export const PRICES = {
  CHECKED: "2026-12-13",
  INR_PER_USD: 85,
  GEMINI_IN_USD_PER_M: 0.3,
  GEMINI_OUT_USD_PER_M: 2.5, // thinking tokens included
  // The coding helper's reasoning model (gemini-3.8-flash): intro rate, doubles to 1.50 / 7.50 on 1 Jan 2027.
  // Overridden by GEMINI_REASONING_IN_USD_PER_M / GEMINI_REASONING_OUT_USD_PER_M when another model is set.
  GEMINI_REASONING_IN_USD_PER_M: 0.75,
  GEMINI_REASONING_OUT_USD_PER_M: 3.75, // thinking tokens included
  STT_INR_PER_MIN: 0.49,
  TTS_INR_PER_1K_CHARS: 2,
} as const;

export const sttInr = (seconds: number) => (seconds / 60) * PRICES.STT_INR_PER_MIN;
export const ttsInr = (chars: number) => (chars / 1000) * PRICES.TTS_INR_PER_1K_CHARS;

type Usage = { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };

export function geminiInr(u: Usage | undefined, usdPerM: [number, number] = [PRICES.GEMINI_IN_USD_PER_M, PRICES.GEMINI_OUT_USD_PER_M]): number {
  const out = (u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0);
  const usd = ((u?.promptTokenCount ?? 0) * usdPerM[0] + out * usdPerM[1]) / 1e6;
  return usd * PRICES.INR_PER_USD;
}

// One provider call's cost; `units` is tokens (Gemini), seconds (Sarvam STT) or characters (Sarvam voice).
export type Cost = { provider: "gemini" | "sarvam" | "llm"; units: number; inr: number };

export const geminiCost = (u: (Usage & { totalTokenCount?: number }) | undefined, usdPerM?: [number, number]): Cost => ({
  provider: "gemini",
  units: u?.totalTokenCount ?? 0,
  inr: geminiInr(u, usdPerM),
});
// An OpenAI-compatible model's call: prices come from the env (LLM_IN_USD_PER_M, LLM_OUT_USD_PER_M), not PRICES.
export const llmCost = (u: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } | null | undefined, usdPerM: [number, number] = [0, 0]): Cost => ({
  provider: "llm",
  units: u?.total_tokens ?? 0,
  inr: (((u?.prompt_tokens ?? 0) * usdPerM[0] + (u?.completion_tokens ?? 0) * usdPerM[1]) / 1e6) * PRICES.INR_PER_USD,
});
export const sttCost = (seconds: number): Cost => ({ provider: "sarvam", units: seconds, inr: sttInr(seconds) });
export const ttsCost = (chars: number): Cost => ({ provider: "sarvam", units: chars, inr: ttsInr(chars) });

// One JSON line per call, totalled from the container logs (filter "cost", group by install),
// and atomically accumulated per session in MongoDB (`session_costs`) when MONGODB_URI is set.
export function logCost(route: string, req: Request, cost: Cost | undefined, problemKey?: string) {
  if (!cost) return;
  try {
    const install = req.headers.get("x-nischay-install")?.trim().slice(0, 128) ?? "";
    const rawKey = problemKey?.trim() || req.headers.get("x-nischay-problem")?.trim();
    const key = rawKey ? normalizeProblemKey(rawKey) : "default";
    console.log(JSON.stringify({ cost: { route, ...cost, install: install || null } }));
    if (install) recordSessionCost(install, key, route, cost).catch(() => {});
  } catch {
    // a cost line must never break a reply
  }
}
