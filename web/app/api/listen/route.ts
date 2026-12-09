// Relays the Student's mic to Sarvam's real-time speech-to-text with our key (ADR 0012 stage 2), because Sarvam
// has no short-lived browser tokens. Off unless NISCHAY_REALTIME=1; the session falls back to Hands-free over HTTP.
// Runs only on Vercel (or `vc dev`): elsewhere upgradeWebSocket throws, which the client also treats as a fallback.
import { upgradeWebSocket } from "@vercel/functions";
import WebSocket from "ws";
import { realtimeUrl } from "@/lib/sarvam";
import { limited } from "@/lib/rateLimit";
import { logCost, sttCost } from "@/lib/cost";

export const dynamic = "force-dynamic";

const BYTES_PER_S = 32_000; // 16 kHz, 16-bit mono
const MAX_BYTES = 30 * BYTES_PER_S; // one turn, like the HTTP route's 30 s cap

export async function GET(req: Request) {
  const key = process.env.SARVAM_API_KEY;
  if (process.env.NISCHAY_REALTIME !== "1" || !key) return new Response(null, { status: 404 });
  const blocked = await limited(req);
  if (blocked) return blocked;
  const language = new URL(req.url).searchParams.get("language");

  return upgradeWebSocket((client) => {
    const sarvam = new WebSocket(realtimeUrl(language), { headers: { "api-subscription-key": key } });
    const early: string[] = []; // audio sent before Sarvam accepted the connection
    let bytes = 0;
    client.on("message", (data, isBinary) => {
      if (!isBinary) return; // audio only: the page can't send Sarvam commands on our key
      const pcm = Buffer.isBuffer(data) ? data : Buffer.concat(Array.isArray(data) ? data : [Buffer.from(data)]);
      bytes += pcm.length;
      if (bytes > MAX_BYTES) return client.close(1009, "turn too long");
      const frame = JSON.stringify({ event: "audio_input", audio: pcm.toString("base64") });
      if (sarvam.readyState === WebSocket.OPEN) sarvam.send(frame);
      else early.push(frame);
    });
    sarvam.on("open", () => early.splice(0).forEach((f) => sarvam.send(f)));
    sarvam.on("message", (d) => client.readyState === WebSocket.OPEN && client.send(d.toString()));
    sarvam.on("error", (e) => console.warn("Sarvam real-time failed:", e.message));
    sarvam.on("close", () => client.close());
    client.on("close", () => {
      logCost("listen", req, sttCost(Math.min(bytes, MAX_BYTES) / BYTES_PER_S));
      if (sarvam.readyState === WebSocket.OPEN) sarvam.close();
      else sarvam.terminate();
    });
  });
}
