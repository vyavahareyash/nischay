import { LANGUAGES, isLanguage } from "./languages";
import { DSA_TERMS } from "./problem";

// Shared by the web app's API routes (server key) and the extension's background worker (the user's own key).
// Each returns the HTTP status and body the matching /api route sends.

const MAX_BYTES = 5_000_000; // ~28 s of browser opus is far below this
// Bulbul bills per character (₹2 / 1,000 on v4 Flash); a Model Explanation is ~350 chars, so cap well above it.
const MAX_CHARS = 800;

const fail = (e: unknown) => ({ status: 502, data: { error: e instanceof Error ? e.message : String(e) } });

export async function transcribe(audio: unknown, language: unknown, apiKey: string): Promise<{ status: number; data: any }> {
  if (!(audio instanceof Blob) || audio.size === 0 || audio.size > MAX_BYTES) return { status: 400, data: { error: "bad request" } };

  const form = new FormData();
  // Sarvam rejects MIME params like "audio/webm;codecs=opus", so send the bare type
  const type = audio.type.split(";")[0] || "audio/webm";
  form.append("file", new Blob([audio], { type }), `speech.${type.split("/")[1]}`);
  form.append("model", "saaras:v4");
  form.append("mode", "translit"); // Roman-script output, e.g. "main ek hash map banaunga"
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

// On success `audio` is base64 MP3; otherwise `data` holds the error.
export async function speak(text: unknown, apiKey: string): Promise<{ status: number; data?: any; audio?: string; type?: string }> {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t || t.length > MAX_CHARS) return { status: 400, data: { error: "bad request" } };

  try {
    const r = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: t,
        target_language_code: "en-IN",
        model: "bulbul:v4-flash",
        speaker: "simran_en_customer",
        output_audio_codec: "mp3",
      }),
    });
    const d = await r.json().catch(() => ({}));
    const audio = d.audios?.[0];
    if (!r.ok || !audio) return { status: 502, data: { error: d?.error?.message ?? `Sarvam ${r.status}` } };
    return { status: 200, audio, type: "audio/mpeg" };
  } catch (e) {
    return fail(e);
  }
}
