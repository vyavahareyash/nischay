import { speak } from "@/lib/voice";
import { limited } from "@/lib/rateLimit";
import { logCost } from "@/lib/cost";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const keys = { sarvam: process.env.SARVAM_API_KEY, gemini: process.env.GEMINI_API_KEY };
  const body = await req.json().catch(() => null);
  const r = await speak(body?.text, body?.language, keys);
  logCost("speak", req, r.cost);
  if (!r.audio) return Response.json(r.data, { status: r.status });
  return new Response(Buffer.from(r.audio, "base64"), { headers: { "Content-Type": r.type ?? "audio/mpeg" } });
}
