import { LANGUAGES, isLanguage } from "./languages";
import { DSA_TERMS } from "./problem";

// Called by the web app's API routes with the server's key; the extension reaches it through those routes (ADR 0011).
// Each returns the HTTP status and body the matching /api route sends.

const fail = (e: unknown) => ({ status: 502, data: { error: e instanceof Error ? e.message : String(e) } });

export async function transcribe(audio: Blob, language: unknown, apiKey: string): Promise<{ status: number; data: any }> {
  const form = new FormData();
  // Sarvam rejects MIME params like "audio/webm;codecs=opus", so send the bare type
  const type = audio.type.split(";")[0] || "audio/webm";
  form.append("file", new Blob([audio], { type }), `speech.${type.split("/")[1]}`);
  form.append("model", "saaras:v4");
  // saaras:v4 modes (docs.sarvam.ai): transcribe = all native script, translit = all Roman, codemix = native script with
  // English words in Latin letters ("मेरा phone number है"). codemix is what the coach reads and speaks.
  form.append("mode", "codemix");
  form.append("keyterms", JSON.stringify(DSA_TERMS));
  // A hint only: Sarvam still auto-detects, so a Student who switches language mid-sentence is fine
  if (isLanguage(language)) form.append("language_code", LANGUAGES[language].stt);

  try {
    const r = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: form,
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { status: 502, data: { error: d?.error?.message ?? `Sarvam ${r.status}` } };
    return { status: 200, data: { transcript: d.transcript ?? "", language: d.language_code ?? null } };
  } catch (e) {
    return fail(e);
  }
}

// Voice code: the Language Mix's (hi-IN for Hinglish), en-IN for English cards or an unknown language (LATENCY.md).
const tts = (path: string, t: string, language: unknown, apiKey: string) =>
  fetch(`https://api.sarvam.ai/${path}`, {
    method: "POST",
    headers: { "api-subscription-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: t,
      target_language_code: isLanguage(language) ? LANGUAGES[language].stt : "en-IN",
      model: "bulbul:v4-flash",
      speaker: "simran_en_customer",
      output_audio_codec: "mp3",
    }),
  });

// Sarvam's streamed MP3: the first bytes arrive in ~0.3 s instead of the whole reply in 0.7–1.5 s (LATENCY.md).
export const speakStream = (t: string, language: unknown, apiKey: string): Promise<Response> => tts("text-to-speech/stream", t, language, apiKey);

// On success `audio` is base64 MP3; otherwise `data` holds the error.
export async function speak(t: string, language: unknown, apiKey: string): Promise<{ status: number; data?: any; audio?: string; type?: string }> {
  try {
    const r = await tts("text-to-speech", t, language, apiKey);
    const d = await r.json().catch(() => ({}));
    const audio = d.audios?.[0];
    if (!r.ok || !audio) return { status: 502, data: { error: d?.error?.message ?? `Sarvam ${r.status}` } };
    return { status: 200, audio, type: "audio/mpeg" };
  } catch (e) {
    return fail(e);
  }
}
