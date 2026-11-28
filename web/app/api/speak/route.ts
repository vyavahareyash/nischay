import { speak } from "@/lib/sarvam";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) return Response.json({ error: "SARVAM_API_KEY not set" }, { status: 503 });
  const r = await speak((await req.json().catch(() => null))?.text, apiKey);
  if (!r.audio) return Response.json(r.data, { status: r.status });
  return new Response(Buffer.from(r.audio, "base64"), { headers: { "Content-Type": "audio/mpeg" } });
}
