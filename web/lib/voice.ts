import { sttCost, ttsCost, type Cost } from "./cost";
import * as gemini from "./geminiVoice";
import * as sarvam from "./sarvam";

// Which provider transcribes and speaks (ADR 0009): Sarvam first; Gemini when there is no Sarvam key or Sarvam
// fails (402 out of credit, outage), but not on bad input. The caller falls back to the browser on any non-200.
// Called by the web app's API routes with the server's keys; the extension reaches it through those routes (ADR 0011).

const MAX_BYTES = 5_000_000; // ~28 s of browser opus is far below this
// Bulbul bills per character (₹2 / 1,000 on v4 Flash); a Model Explanation is ~350 chars, so cap well above it.
const MAX_CHARS = 800;
const BAD_REQUEST = { status: 400, data: { error: "bad request" } };

type Keys = { sarvam?: string; gemini?: string; model?: string };
const NO_KEY = { status: 503, data: { error: "no speech key set" } };
const keepSarvam = (r: { status: number; data?: any } | null, k: Keys) => {
  if (r && r.status !== 200 && r.status !== 400 && k.gemini) console.warn("Sarvam failed, trying Gemini:", r.data?.error);
  return r && (r.status === 200 || r.status === 400 || !k.gemini);
};

// Each result carries what the call cost us (ADR 0013): logged by the route, never sent to the client.
// `seconds` is the clip length the session measured; the server can't cheaply read a webm clip's duration.
export async function transcribe(audio: unknown, language: unknown, k: Keys, seconds: number): Promise<{ status: number; data: any; cost?: Cost }> {
  if (!(audio instanceof Blob) || audio.size === 0 || audio.size > MAX_BYTES) return BAD_REQUEST;
  const r = k.sarvam ? await sarvam.transcribe(audio, language, k.sarvam) : null;
  if (keepSarvam(r, k)) return r!.status === 200 ? { ...r!, cost: sttCost(seconds) } : r!;
  return k.gemini ? gemini.transcribe(audio, language, k.gemini, k.model) : NO_KEY;
}

export async function speak(text: unknown, language: unknown, k: Keys): Promise<{ status: number; data?: any; audio?: string; type?: string; cost?: Cost }> {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t || t.length > MAX_CHARS) return BAD_REQUEST;
  const r = k.sarvam ? await sarvam.speak(t, language, k.sarvam) : null;
  if (keepSarvam(r, k)) return r!.status === 200 ? { ...r!, cost: ttsCost(t.length) } : r!;
  // shortcut: the Gemini fallback ignores `language` (one voice for every card). Fine while it's only the fallback.
  return k.gemini ? gemini.speak(t, k.gemini) : NO_KEY;
}
