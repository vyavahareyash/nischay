import { GoogleGenAI } from "@google/genai";
import { DSA_TERMS, problem as demoProblem } from "@/lib/problem";
import { MAX_GAP_QUESTIONS } from "@/lib/session";

export const dynamic = "force-dynamic"; // env is read at runtime, not baked in at build

const persona = (p: { title: string; statement: string }) => `You are Nischay, a warm, encouraging senior helping an Indian engineering student practise explaining coding solutions out loud. You are a mentor, not an examiner.
Tone: respectful Hinglish. Address the student as "tum". Never use "tu", "bhai", "Soch" or "Socho". When something in their approach is right, say so first in a few words. Keep every message to 1-2 short sentences.
The student's words come from speech-to-text (Roman-script Hinglish, or rougher browser recognition as a fallback), so Hindi/Hinglish words may be oddly spelled and technical terms misheard (e.g. "has map" = hash map, "to pointer" = two pointer, "dee pee" = DP, "are ray" = array). Interpret generously.
Never write real code.

Problem: ${p.title}
${p.statement}
Useful terms: ${DSA_TERMS.join(", ")}`;

// The extension sends the LeetCode page's Problem (untrusted page text); cap it and fall back to the demo.
function readProblem(p: unknown) {
  const o = p as { title?: unknown; statement?: unknown } | null;
  const title = typeof o?.title === "string" ? o.title.trim().slice(0, 200) : "";
  const statement = typeof o?.statement === "string" ? o.statement.trim().slice(0, 6000) : "";
  return title ? { title, statement } : demoProblem;
}

const str = { type: "string" };
const SCHEMAS = {
  understand: {
    type: "object",
    properties: {
      move: { type: "string", enum: ["question", "hint", "restate"] },
      message: str,
      restatement: str,
      pseudocode: { type: "array", items: str },
      interview: str,
    },
    required: ["move", "message", "restatement", "pseudocode", "interview"],
  },
  score: {
    type: "object",
    properties: { score: { type: "integer", minimum: 0, maximum: 5 }, strength: str, improve: str },
    required: ["score", "strength", "improve"],
  },
};

const prompts = {
  understand: (t: string, asked: number) => `The conversation so far about the student's approach. "Student" lines are their speech; "Nischay" lines are what you already said:
"""${t}"""

Gap questions already asked: ${asked} of at most ${MAX_GAP_QUESTIONS}.

Choose ONE move:
- "restate": the approach would produce correct output. Small unstated details (when to insert into a map, an edge-case check, naming) are NOT gaps: fill them in yourself in the restatement and pseudocode, don't ask about them.
- "question": ONLY if the approach would give a WRONG answer or is missing a core step, AND fewer than ${MAX_GAP_QUESTIONS} gap questions were asked, AND the student hasn't said they are stuck. Ask about something NOT already asked above, never the same point again in different words.
- "hint": the student says they don't know, are stuck, or asks for a hint or the answer (e.g. "pata nahi", "nahi aata", "samajh nahi aaya", "hint do", "bata do", "solution batao"); OR they answered the same gap wrongly twice; OR ${MAX_GAP_QUESTIONS} questions were already asked and the gap is still open. Explain the missing idea in plain words (no code), as one helpful step, not the whole solution. A hint is a statement that tells them the idea, never a question.

Return JSON:
- move: "question" | "hint" | "restate".
- message: the question (move "question") or the hint (move "hint") in Roman-script Hinglish, 1-2 short sentences, starting with what is right when something is. "" for "restate".
- restatement: one sentence in casual Roman-script Hinglish restating the complete, working approach ("tum ..."), including anything from a hint or detail you filled in.
- pseudocode: 3-7 short English steps of that complete approach. No code syntax, no numbering.
- interview: 2-3 sentences of clear professional English a candidate would say in an interview to explain this approach, including time and space complexity in plain words.`,
  score: (t: string, ref: string) => `Model interview explanation:
"""${ref}"""

The student's own attempt in English:
"""${t}"""

Score the student's attempt 0-5: covers every step of the approach, names time and space complexity, and uses connecting words (first, then, because, so). Accent and small grammar slips do not matter.
Return JSON: score, strength (one short sentence of praise), improve (one specific phrase or step to add next time).`,
};

export function GET() {
  return Response.json({ keySet: !!process.env.GEMINI_API_KEY });
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "GEMINI_API_KEY not set" }, { status: 503 });

  const body = await req.json().catch(() => null);
  const step: string = body?.step;
  const transcript = typeof body?.transcript === "string" ? body.transcript.slice(0, 8000).trim() : "";
  const asked = Math.min(Math.max(Number.parseInt(body?.questions_asked, 10) || 0, 0), MAX_GAP_QUESTIONS);
  const reference = typeof body?.reference === "string" ? body.reference.slice(0, 2000) : "";
  if ((step !== "understand" && step !== "score") || !transcript || (step === "score" && !reference))
    return Response.json({ error: "bad request" }, { status: 400 });

  try {
    const res = await new GoogleGenAI({ apiKey }).models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: step === "understand" ? prompts.understand(transcript, asked) : prompts.score(transcript, reference),
      config: { systemInstruction: persona(readProblem(body?.problem)), responseMimeType: "application/json", responseJsonSchema: SCHEMAS[step] },
    });
    return Response.json(JSON.parse(res.text ?? ""));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
