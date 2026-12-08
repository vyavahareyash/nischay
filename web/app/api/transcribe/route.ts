import { transcribe } from "@/lib/voice";
import { limited } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const data = await req.formData().catch(() => null);
  const keys = { sarvam: process.env.SARVAM_API_KEY, gemini: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || undefined };
  const r = await transcribe(data?.get("audio"), data?.get("language"), keys);
  return Response.json(r.data, { status: r.status });
}
