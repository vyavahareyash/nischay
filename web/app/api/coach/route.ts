import { coach } from "@/lib/coach";
import { limited } from "@/lib/rateLimit";
import { logCost } from "@/lib/cost";
import { romanDisplay } from "@/lib/display";

export const dynamic = "force-dynamic"; // env is read at runtime, not baked in at build

export function GET() {
  return Response.json({ keySet: !!process.env.GEMINI_API_KEY });
}

export async function POST(req: Request) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "GEMINI_API_KEY not set" }, { status: 503 });
  // Only clients that ask for the stream get it: extension builds from before #28 read one JSON body
  const streams = req.headers.get("accept")?.includes("application/x-ndjson");
  // Sentences spoken before the stream opens wait here; once it opens, each goes out as it arrives
  const said: string[] = [];
  let send = (s: string): void => {
    said.push(s);
  };
  let started = () => {};
  const early = new Promise<void>((r) => (started = r));
  const onSpeak = (s: string) => {
    send(s);
    started();
  };
  const input = await req.json().catch(() => null);
  const reply = coach(input, apiKey, process.env.GEMINI_MODEL || undefined, streams ? onSpeak : undefined).then((r) => {
    logCost("coach", req, r.cost);
    return r;
  });
  const first = await Promise.race([reply, early]);
  // Nothing to say early (an error, an Explanation Score, a yes/no): one JSON body with its real status, as before
  if (first) {
    const display = first.status === 200 ? await romanDisplay(req, input?.language, input?.script, first.data.message) : undefined;
    return Response.json(display ? { ...first.data, display } : first.data, { status: first.status });
  }
  // Newline-delimited JSON (#28): one { speak } line per sentence, so the Session starts speaking while Gemini finishes the reply
  const line = (o: object) => new TextEncoder().encode(JSON.stringify(o) + "\n");
  const body = new ReadableStream({
    async start(c) {
      said.forEach((s) => c.enqueue(line({ speak: s })));
      send = (s) => c.enqueue(line({ speak: s }));
      const r = await reply;
      // a failure from here on is { error } with status 200, so log it: 5xx counts won't see it
      if (r.status !== 200) console.error(JSON.stringify({ coachStreamError: r.data?.error }));
      // after the last { speak } line is out, so the conversion never delays the voice
      const display = r.status === 200 ? await romanDisplay(req, input?.language, input?.script, r.data.message) : undefined;
      c.enqueue(line(display ? { ...r.data, display } : r.data));
      c.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson" } });
}
