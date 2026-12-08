import { GoogleGenAI } from "@google/genai";
import { DEFAULT_MODEL } from "./coach";
import { geminiCost, type Cost } from "./cost";
import { LANGUAGES, isLanguage } from "./languages";
import { DSA_TERMS } from "./problem";

// Gemini stand-ins for sarvam.ts, used when only a Gemini key is set (ADR 0009). Same signatures and replies,
// so callers pick a provider by which key they have.

export const TTS_MODEL = "gemini-3.8-flash-lite-tts"; // ~4 s for a Model Explanation; 3.8-flash-tts took ~8.5 s

const fail = (e: unknown) => ({ status: 502, data: { error: e instanceof Error ? e.message : String(e) } });

export async function transcribe(audio: Blob, language: unknown, apiKey: string, model = DEFAULT_MODEL): Promise<{ status: number; data: any; cost?: Cost }> {
  const name = isLanguage(language) ? LANGUAGES[language].name : LANGUAGES.hinglish.name;
  // shortcut: audio input is priced at the text rate, so this undercounts. Fine while this is only the fallback.
  let bin = "";
  for (const b of new Uint8Array(await audio.arrayBuffer())) bin += String.fromCharCode(b);

  let cost: Cost | undefined; // kept if reading the reply throws: the call was still billed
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
    cost = geminiCost(res.usageMetadata);
    return { status: 200, data: { transcript: (res.text ?? "").trim(), language: null }, cost };
  } catch (e) {
    return { ...fail(e), cost };
  }
}

// On success `audio` is base64 audio of MIME `type` (the API returns WAV); otherwise `data` holds the error.
export async function speak(t: string, apiKey: string): Promise<{ status: number; data?: any; audio?: string; type?: string; cost?: Cost }> {
  let cost: Cost | undefined; // kept if reading the reply throws: the call was still billed
  try {
    // TTS models and speechConfig exist only on v1beta; the SDK defaults to v1.
    const res = await new GoogleGenAI({ apiKey, apiVersion: "v1beta" }).models.generateContent({
      model: TTS_MODEL,
      // Text only: with a style instruction in front ("Say in an Indian accent: …") it sometimes read the instruction aloud.
      contents: t,
      config: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } },
    });
    // shortcut: priced at the text model's rates; TTS audio tokens cost more. Fine while this is only the fallback.
    cost = geminiCost(res.usageMetadata);
    const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!part?.data) return { status: 502, data: { error: "Gemini returned no audio" }, cost };
    return { status: 200, audio: part.data, type: part.mimeType ?? "audio/wav", cost };
  } catch (e) {
    return { ...fail(e), cost };
  }
}
