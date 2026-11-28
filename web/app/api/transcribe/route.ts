import { LANGUAGES, isLanguage } from "@/lib/languages";
import { DSA_TERMS } from "@/lib/problem";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5_000_000; // ~28 s of browser opus is far below this

export async function POST(req: Request) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) return Response.json({ error: "SARVAM_API_KEY not set" }, { status: 503 });

  const data = await req.formData().catch(() => null);
  const audio = data?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0 || audio.size > MAX_BYTES)
    return Response.json({ error: "bad request" }, { status: 400 });
  const language = data?.get("language");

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
    if (!r.ok) return Response.json({ error: d?.error?.message ?? `Sarvam ${r.status}` }, { status: 502 });
    return Response.json({ transcript: d.transcript ?? "", language: d.language_code ?? null });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
