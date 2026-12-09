// What each provider call costs us in rupees (ADR 0013). Logged on the server only; never sent to the Student.
// The one place prices live: update them together with CHECKED.

export const PRICES = {
  CHECKED: "2026-12-08",
  INR_PER_USD: 85,
  GEMINI_IN_USD_PER_M: 0.3,
  GEMINI_OUT_USD_PER_M: 2.5, // thinking tokens included
  STT_INR_PER_MIN: 0.49,
  TTS_INR_PER_1K_CHARS: 2,
} as const;

export const sttInr = (seconds: number) => (seconds / 60) * PRICES.STT_INR_PER_MIN;
export const ttsInr = (chars: number) => (chars / 1000) * PRICES.TTS_INR_PER_1K_CHARS;

type Usage = { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };

export function geminiInr(u: Usage | undefined): number {
  const out = (u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0);
  const usd = ((u?.promptTokenCount ?? 0) * PRICES.GEMINI_IN_USD_PER_M + out * PRICES.GEMINI_OUT_USD_PER_M) / 1e6;
  return usd * PRICES.INR_PER_USD;
}

// One provider call's cost; `units` is tokens (Gemini), seconds (Sarvam STT) or characters (Sarvam voice).
export type Cost = { provider: "gemini" | "sarvam"; units: number; inr: number };

export const geminiCost = (u: (Usage & { totalTokenCount?: number }) | undefined): Cost => ({
  provider: "gemini",
  units: u?.totalTokenCount ?? 0,
  inr: geminiInr(u),
});
export const sttCost = (seconds: number): Cost => ({ provider: "sarvam", units: seconds, inr: sttInr(seconds) });
export const ttsCost = (chars: number): Cost => ({ provider: "sarvam", units: chars, inr: ttsInr(chars) });

// The install ID: a header, or `?install=` on /api/listen (a browser WebSocket can't set headers).
export const installOf = (req: Request) =>
  req.headers.get("x-nischay-install") ?? new URL(req.url).searchParams.get("install");

// One JSON line per call, totalled from the Vercel logs (filter "cost", group by install).
export function logCost(route: string, req: Request, cost: Cost | undefined) {
  if (!cost) return;
  try {
    console.log(JSON.stringify({ cost: { route, ...cost, install: installOf(req) } }));
  } catch {
    // a cost line must never break a reply
  }
}
