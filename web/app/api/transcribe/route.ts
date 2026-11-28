import { transcribe } from "@/lib/sarvam";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) return Response.json({ error: "SARVAM_API_KEY not set" }, { status: 503 });
  const data = await req.formData().catch(() => null);
  const r = await transcribe(data?.get("audio"), data?.get("language"), apiKey);
  return Response.json(r.data, { status: r.status });
}
