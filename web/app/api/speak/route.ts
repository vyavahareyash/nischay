export const dynamic = "force-dynamic";

// Bulbul bills per character (₹2 / 1,000 on v4 Flash); a Model Explanation is ~350 chars, so cap well above it.
const MAX_CHARS = 800;

export async function POST(req: Request) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) return Response.json({ error: "SARVAM_API_KEY not set" }, { status: 503 });

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > MAX_CHARS) return Response.json({ error: "bad request" }, { status: 400 });

  try {
    const r = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        target_language_code: "en-IN",
        model: "bulbul:v4-flash",
        speaker: "simran_en_customer",
        output_audio_codec: "mp3",
      }),
    });
    const d = await r.json().catch(() => ({}));
    const audio = d.audios?.[0];
    if (!r.ok || !audio) return Response.json({ error: d?.error?.message ?? `Sarvam ${r.status}` }, { status: 502 });
    return new Response(Buffer.from(audio, "base64"), { headers: { "Content-Type": "audio/mpeg" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
