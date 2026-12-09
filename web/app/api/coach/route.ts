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
  let speak = (_: string) => {};
  const early = new Promise<string>((r) => (speak = r));
  const reply = coach(await req.json().catch(() => null), apiKey, process.env.GEMINI_MODEL || undefined, speak).then((r) => {
    logCost("coach", req, r.cost);
    return r;
  });
  const first = await Promise.race([reply, early]);
  // Nothing to say early (an error, an Explanation Score, a yes/no): one JSON body with its real status, as before
  if (typeof first !== "string") return Response.json(first.data, { status: first.status });
  // Newline-delimited JSON (#28): the Session starts speaking on the first line while Gemini finishes the reply
  const line = (o: object) => new TextEncoder().encode(JSON.stringify(o) + "\n");
  const body = new ReadableStream({
    async start(c) {
      c.enqueue(line({ speak: first }));
      c.enqueue(line((await reply).data)); // a failure from here on is { error } with status 200
      c.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson" } });
}
