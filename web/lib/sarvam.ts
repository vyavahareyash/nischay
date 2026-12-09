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

// Real-time speech-to-text (ADR 0012 stage 2): 16 kHz 16-bit mono PCM in, partial and final transcripts out.
// Sarvam's voice detection ends the turn after the same quiet as the loudness meter (SILENCE_MS in session.ts).
export const realtimeUrl = (language: unknown) =>
  "wss://api.sarvam.ai/speech-to-text-realtime/ws?" +
  new URLSearchParams({
    model: "saaras:v4",
    mode: "translit", // final transcript in Roman script, like the HTTP route
    language_code: isLanguage(language) ? LANGUAGES[language].stt : "en-IN",
    encoding: "linear16",
    sample_rate: "16000",
    silence_duration_ms: "1200",
    keyterms: JSON.stringify(DSA_TERMS),
  });

// On success `audio` is base64 MP3; otherwise `data` holds the error.
// Voice code: the Language Mix's (hi-IN for Hinglish), en-IN for English cards or an unknown language (LATENCY.md).
export async function speak(t: string, language: unknown, apiKey: string): Promise<{ status: number; data?: any; audio?: string; type?: string }> {
  try {
    const r = await fetch("https://api.sarvam.ai/text-to-speech", {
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
    const d = await r.json().catch(() => ({}));
    const audio = d.audios?.[0];
    if (!r.ok || !audio) return { status: 502, data: { error: d?.error?.message ?? `Sarvam ${r.status}` } };
    return { status: 200, audio, type: "audio/mpeg" };
  } catch (e) {
    return fail(e);
  }
}
