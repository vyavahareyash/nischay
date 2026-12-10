import { transcribe } from "@/lib/voice";
import { limited } from "@/lib/rateLimit";
import { logCost } from "@/lib/cost";
import { romanDisplay } from "@/lib/display";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const data = await req.formData().catch(() => null);
  const keys = { sarvam: process.env.SARVAM_API_KEY, gemini: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || undefined };
  const seconds = Math.min(Math.max(Number(data?.get("seconds")) || 0, 0), 30); // client-reported; only feeds the cost log
  const r = await transcribe(data?.get("audio"), data?.get("language"), keys, seconds);
  logCost("transcribe", req, r.cost);
  const display = r.status === 200 ? await romanDisplay(req, data?.get("language"), data?.get("script"), r.data.transcript) : undefined;
  return Response.json(display ? { ...r.data, display } : r.data, { status: r.status });
}
