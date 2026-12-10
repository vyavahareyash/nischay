import { speak, speakStream } from "@/lib/voice";
import { limited } from "@/lib/rateLimit";
import { logCost } from "@/lib/cost";

export const dynamic = "force-dynamic";

// { text, language, stream?: true }: with stream, Sarvam's MP3 is piped through as it arrives (the web page plays
// it from the first bytes); a fallback reply (Gemini WAV) comes whole, as without stream.
export async function POST(req: Request) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const keys = { sarvam: process.env.SARVAM_API_KEY, gemini: process.env.GEMINI_API_KEY };
  const body = await req.json().catch(() => null);
  const r: Awaited<ReturnType<typeof speakStream>> = await (body?.stream ? speakStream : speak)(body?.text, body?.language, keys);
  logCost("speak", req, r.cost);
  if (r.stream) return new Response(r.stream, { headers: { "Content-Type": "audio/mpeg" } });
  if (!r.audio) return Response.json(r.data, { status: r.status });
  return new Response(Buffer.from(r.audio, "base64"), { headers: { "Content-Type": r.type ?? "audio/mpeg" } });
}
