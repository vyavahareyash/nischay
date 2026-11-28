import * as gemini from "@/lib/geminiVoice";
import * as sarvam from "@/lib/sarvam";

export const dynamic = "force-dynamic";

// Sarvam when its key is set, else Gemini (ADR 0009); with neither, the browser speaks.
export async function POST(req: Request) {
  const text = (await req.json().catch(() => null))?.text;
  const r = process.env.SARVAM_API_KEY
    ? await sarvam.speak(text, process.env.SARVAM_API_KEY)
    : process.env.GEMINI_API_KEY
      ? await gemini.speak(text, process.env.GEMINI_API_KEY)
      : { status: 503, data: { error: "no voice key set" } };
  if (!r.audio) return Response.json(r.data, { status: r.status });
  return new Response(Buffer.from(r.audio, "base64"), { headers: { "Content-Type": r.type ?? "audio/mpeg" } });
}
