import * as gemini from "@/lib/geminiVoice";
import * as sarvam from "@/lib/sarvam";

export const dynamic = "force-dynamic";

// Sarvam when its key is set, else Gemini (ADR 0009); with neither, the browser's own transcript is used.
export async function POST(req: Request) {
  const data = await req.formData().catch(() => null);
  const [audio, language] = [data?.get("audio"), data?.get("language")];
  const r = process.env.SARVAM_API_KEY
    ? await sarvam.transcribe(audio, language, process.env.SARVAM_API_KEY)
    : process.env.GEMINI_API_KEY
      ? await gemini.transcribe(audio, language, process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL || undefined)
      : { status: 503, data: { error: "no speech key set" } };
  return Response.json(r.data, { status: r.status });
}
