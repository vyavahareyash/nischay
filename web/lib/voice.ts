import * as gemini from "./geminiVoice";
import * as sarvam from "./sarvam";

// Which provider transcribes and speaks (ADR 0009): Sarvam first; Gemini when there is no Sarvam key or Sarvam
// fails (402 out of credit, outage), but not on bad input. The caller falls back to the browser on any non-200.
// Shared by the web app's API routes (server keys) and the extension's background worker (the user's keys).

type Keys = { sarvam?: string; gemini?: string; model?: string };
const NO_KEY = { status: 503, data: { error: "no speech key set" } };
const keepSarvam = (r: { status: number; data?: any } | null, k: Keys) => {
  if (r && r.status !== 200 && r.status !== 400 && k.gemini) console.warn("Sarvam failed, trying Gemini:", r.data?.error);
  return r && (r.status === 200 || r.status === 400 || !k.gemini);
};

export async function transcribe(audio: unknown, language: unknown, k: Keys): Promise<{ status: number; data: any }> {
  const r = k.sarvam ? await sarvam.transcribe(audio, language, k.sarvam) : null;
  if (keepSarvam(r, k)) return r!;
  return k.gemini ? gemini.transcribe(audio, language, k.gemini, k.model) : NO_KEY;
}

export async function speak(text: unknown, k: Keys): Promise<{ status: number; data?: any; audio?: string; type?: string }> {
  const r = k.sarvam ? await sarvam.speak(text, k.sarvam) : null;
  if (keepSarvam(r, k)) return r!;
  return k.gemini ? gemini.speak(text, k.gemini) : NO_KEY;
}
