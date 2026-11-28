import { GoogleGenAI } from "@google/genai";
import { DEFAULT_MODEL } from "./coach";
import { LANGUAGES, isLanguage } from "./languages";
import { DSA_TERMS } from "./problem";

// Gemini stand-ins for sarvam.ts, used when only a Gemini key is set (ADR 0009). Same signatures and replies,
// so callers pick a provider by which key they have.

const MAX_BYTES = 5_000_000;
const MAX_CHARS = 800;
export const TTS_MODEL = "gemini-3.8-flash-lite-tts"; // ~4 s for a Model Explanation; 3.8-flash-tts took ~8.5 s

const fail = (e: unknown) => ({ status: 502, data: { error: e instanceof Error ? e.message : String(e) } });

export async function transcribe(audio: unknown, language: unknown, apiKey: string, model = DEFAULT_MODEL): Promise<{ status: number; data: any }> {
  if (!(audio instanceof Blob) || audio.size === 0 || audio.size > MAX_BYTES) return { status: 400, data: { error: "bad request" } };
  const name = isLanguage(language) ? LANGUAGES[language].name : LANGUAGES.hinglish.name;
  let bin = "";
  for (const b of new Uint8Array(await audio.arrayBuffer())) bin += String.fromCharCode(b);

  try {
    const res = await new GoogleGenAI({ apiKey }).models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: audio.type.split(";")[0] || "audio/webm", data: btoa(bin) } },
            {
              text: `Transcribe this speech word for word. The speaker mixes ${name}, explaining a coding solution.
Write everything in Roman (Latin) script, never native script: Indian-language words transliterated the way people type them in chat (e.g. "main ek hash map banaunga"), English words in normal English spelling.
Technical terms likely to appear: ${DSA_TERMS.join(", ")}.
Do not translate, fix grammar, or add anything. Output only the transcript; if there is no speech, output nothing.`,
            },
          ],
        },
      ],
    });
    return { status: 200, data: { transcript: (res.text ?? "").trim(), language: null } };
  } catch (e) {
    return fail(e);
  }
}

// On success `audio` is base64 audio of MIME `type` (the API returns WAV); otherwise `data` holds the error.
export async function speak(text: unknown, apiKey: string): Promise<{ status: number; data?: any; audio?: string; type?: string }> {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t || t.length > MAX_CHARS) return { status: 400, data: { error: "bad request" } };

  try {
    // TTS models and speechConfig exist only on v1beta; the SDK defaults to v1.
    const res = await new GoogleGenAI({ apiKey, apiVersion: "v1beta" }).models.generateContent({
      model: TTS_MODEL,
      // Text only: with a style instruction in front ("Say in an Indian accent: …") it sometimes read the instruction aloud.
      contents: t,
      config: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } },
    });
    const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!part?.data) return { status: 502, data: { error: "Gemini returned no audio" } };
    return { status: 200, audio: part.data, type: part.mimeType ?? "audio/wav" };
  } catch (e) {
    return fail(e);
  }
}
