import { sttCost, ttsCost, type Cost } from "./cost";
import { isLanguage } from "./languages";
import * as gemini from "./geminiVoice";
import type { Llm } from "./llm";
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

// speak, with Sarvam's MP3 as a stream the route pipes through. If Sarvam's stream fails, speak's whole reply.
export async function speakStream(text: unknown, language: unknown, k: Keys): Promise<Awaited<ReturnType<typeof speak>> & { stream?: ReadableStream<Uint8Array> }> {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t || t.length > MAX_CHARS) return BAD_REQUEST;
  const r = k.sarvam ? await sarvam.speakStream(t, language, k.sarvam).catch(() => null) : null;
  if (r?.ok && r.body) return { status: 200, stream: r.body, cost: ttsCost(t.length) };
  if (r) console.warn("Sarvam stream failed, trying the whole reply:", r.status);
  return speak(t, language, k);
}

// Splits text for transliteration: at sentence ends (as spokenSentences does), then at spaces, each piece at most max long.
export function romanChunks(text: string, max = 1000): string[] {
  const out: string[] = [];
  let cur = "";
  const flush = () => cur && (out.push(cur), (cur = ""));
  for (const s of text.trim().split(/(?<=[.?!।॥])\s+/)) {
    if (cur && cur.length + 1 + s.length > max) flush();
    if (s.length <= max) { cur = cur ? cur + " " + s : s; continue; }
    flush();
    for (const w of s.split(/\s+/)) {
      if (cur && cur.length + 1 + w.length > max) flush();
      for (let i = 0; i < w.length; i += max) { // a single word over max (no spaces at all): cut it, nothing else to do
        const p = w.slice(i, i + max);
        cur = cur ? cur + " " + p : p;
        if (p.length === max) flush();
      }
    }
  }
  flush();
  return out;
}

// Gemini's Roman rewrite is accepted only if it is plausibly the same text: Latin letters, digits, punctuation,
// symbols and spaces; between half and twice the input length; no word repeated more than 5 times in a row.
export function validRoman(input: string, output: string): boolean {
  const n = output.length;
  return (
    /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]*$/u.test(output) &&
    n >= input.length / 2 && n <= input.length * 2 &&
    !/(?:^|\s)(\S+)(?:\s+\1){5}(?=\s|$)/iu.test(output)
  );
}

// Native script -> Roman letters via Gemini only: Sarvam's /transliterate drifted into other words on Tamil and
// looped on Marathi (Task 2), so it is not used. Any failure returns non-200 and the caller shows the native text.
// English needs no conversion: 200 with the text unchanged.
export async function transliterate(text: unknown, language: unknown, llm: Llm | undefined): Promise<{ status: number; data: { text?: string; error?: string }; cost?: Cost }> {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t || !isLanguage(language)) return BAD_REQUEST;
  if (language === "english") return { status: 200, data: { text: t } };
  if (!llm) return NO_KEY;
  const rs = await Promise.all(romanChunks(t).map((c) => gemini.transliterate(c, language, llm)));
  const cost = rs.every((r) => r.cost) ? { provider: rs[0].cost!.provider, units: rs.reduce((a, r) => a + r.cost!.units, 0), inr: rs.reduce((a, r) => a + r.cost!.inr, 0) } : undefined;
  const bad = rs.find((r) => r.status !== 200);
  if (bad) return { ...bad, cost };
  const out = rs.map((r) => r.data.text).join(" ");
  if (!validRoman(t, out)) return { status: 502, data: { error: "Roman text failed validation" }, cost };
  return { status: 200, data: { text: out }, cost };
}
