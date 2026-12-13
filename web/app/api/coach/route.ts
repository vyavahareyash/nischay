import { coach } from "@/lib/coach";
import { helperAlternatives, helperExplainApproach, helperHint } from "@/lib/helper";
import { helperLimited, limited } from "@/lib/rateLimit";
import { logCost } from "@/lib/cost";
import { llmFromEnv, llmKeyHint, reasoningLlmFromEnv } from "@/lib/llm";
import { romanDisplay } from "@/lib/display";
import { problemKeyOf } from "@/lib/problem";

export const dynamic = "force-dynamic"; // env is read at runtime, not baked in at build

// codeRequired: the web pages ask for the Access Code only where the server checks it (ADR 0016)
export function GET() {
  return Response.json({ keySet: !!llmFromEnv(), codeRequired: process.env.RATE_LIMIT === "on" });
}

// The reply with Roman text added: the message (unless the coach already set display from its committed lines, or it is a
// yes/no the Session never shows) and the Student's line as heard_display.
async function withDisplay(r: { status: number; data: any }, input: any, req: Request, heard: Promise<string | undefined>, problemKey?: string) {
  if (r.status !== 200) return r.data;
  const yesNo = r.data.move === "confirmed" || r.data.move === "rejected";
  const [display, heard_display] = await Promise.all([
    r.data.display || yesNo ? r.data.display : romanDisplay(req, input?.language, input?.script, r.data.message, problemKey),
    heard,
  ]);
  return { ...r.data, ...(display && { display }), ...(heard_display && { heard_display }) };
}

export async function POST(req: Request) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const input = await req.json().catch(() => null);
  const step = input?.step;
  const isHelper = step === "code_hint" || step === "alternatives" || step === "explain_approach";
  if (isHelper) {
    const slow = helperLimited(req); // the reasoning model costs more per call: a tighter limit on top of the shared one
    if (slow) return slow;
  }
  const llm = isHelper ? reasoningLlmFromEnv() : llmFromEnv();
  if (!llm) return Response.json({ error: llmKeyHint() }, { status: 503 });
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
  const problemKey = input?.problem?.title?.trim() ? problemKeyOf(input.problem) : undefined;
  // The Student's line in Roman, converted alongside the coach call and awaited only after the last { speak } line
  const heard = romanDisplay(req, input?.language, input?.script, input?.heard, problemKey);
  const speak = streams ? onSpeak : undefined;
  const call =
    step === "code_hint"
      ? helperHint(input, llm, speak)
      : step === "alternatives"
        ? helperAlternatives(input, llm, speak)
        : step === "explain_approach"
          ? helperExplainApproach(input, llm, speak)
          : coach(input, llm, speak);
  const reply = call.then((r) => {
    logCost(isHelper ? "helper" : "coach", req, r.cost, problemKey); // helper: its own line and byRoute total
    return r;
  });
  const first = await Promise.race([reply, early]);
  // Nothing to say early (an error, an Explanation Score, a yes/no): one JSON body with its real status, as before
  if (first) return Response.json(await withDisplay(first, input, req, heard, problemKey), { status: first.status });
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
      c.enqueue(line(await withDisplay(r, input, req, heard, problemKey)));
      c.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson" } });
}
