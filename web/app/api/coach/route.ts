import { coach } from "@/lib/coach";
import { limited } from "@/lib/rateLimit";
import { logCost } from "@/lib/cost";

export const dynamic = "force-dynamic"; // env is read at runtime, not baked in at build

export function GET() {
  return Response.json({ keySet: !!process.env.GEMINI_API_KEY });
}

export async function POST(req: Request) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "GEMINI_API_KEY not set" }, { status: 503 });
  const r = await coach(await req.json().catch(() => null), apiKey, process.env.GEMINI_MODEL || undefined);
  logCost("coach", req, r.cost);
  return Response.json(r.data, { status: r.status });
}
