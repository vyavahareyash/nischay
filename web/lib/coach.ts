import { GoogleGenAI } from "@google/genai";
import { geminiCost, type Cost } from "./cost";
import { DSA_TERMS, SHARE_PROBLEM } from "./problem";
import { DEFAULT_LANGUAGE, LANGUAGES, isLanguage, type Language } from "./languages";
import { MAX_GAP_QUESTIONS } from "./session";

// Called by the web app's /api/coach route with the server's key; the extension reaches it through that route (ADR 0011).
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export const persona = (p: { title: string; statement: string }, lang: Language) => {
  const { name, ...rest } = LANGUAGES[lang];
  const tone = "tone" in rest ? ` ${rest.tone}` : "";
  const hasProblem = Boolean(p.statement);
  const problemSection = hasProblem
    ? `Problem (picked from the current window):
${p.title ? `Title: ${p.title}\n` : ""}${p.statement}
Useful terms: ${DSA_TERMS.join(", ")}`
    : `Problem: NONE FOUND IN WINDOW.
If no problem was found in the window and the student has not stated any problem in the conversation, choose move "question" and ask: "${SHARE_PROBLEM}" Leave restatement "", pseudocode [], and interview "".`;

  return `You are Nischay, a warm, encouraging senior helping an Indian engineering student practise explaining coding solutions out loud. You are a mentor, not an examiner.
Tone: simple, clear words. Reply to the student in ${name}, written in Roman script (questions, hints and restatements). Pseudocode and the interview explanation stay in plain English.${tone} Use the warm, respectful form of address a friendly senior would use. When something in their approach is right, say so first in a few words. Keep every message to 1-2 short sentences.
Never assume the student's gender. No "bro" or any other gendered word for them.
The student's words come from speech-to-text (possibly in any Indian language or English, or rougher browser recognition as a fallback). Interpret generously.
Never write real code.

${problemSection}

GUIDELINES:
1. When a problem is picked from the window, guide the student on this specific problem. If they say they don't understand or ask for help, give a warm hint that breaks down this problem into a simple first step, and include 3-5 high-level pseudocode steps in "pseudocode" so they can be written as comments in the code editor.
2. If no problem was found in the window and the student has not stated any problem in the conversation, choose move "question" and ask for the problem statement.
3. If the student shares their approach, validate their logic, point out what is right, and guide them.`;
};

// The extension sends the LeetCode page's Problem (untrusted page text); cap it without falling back to a hardcoded problem.
function readProblem(p: unknown) {
  const o = p as { title?: unknown; statement?: unknown } | null;
  const title = typeof o?.title === "string" ? o.title.trim().slice(0, 200) : "";
  const statement = typeof o?.statement === "string" ? o.statement.trim().slice(0, 6000) : "";
  return { title, statement };
}

const str = { type: "string" };
const SCHEMAS = {
  understand: {
    type: "object",
    properties: {
      move: { type: "string", enum: ["question", "hint", "restate", "confirmed", "rejected"] },
      message: str,
      restatement: str,
      pseudocode: { type: "array", items: str },
      interview: str,
    },
    required: ["move", "message", "restatement", "pseudocode", "interview"],
  },
  score: {
    type: "object",
    properties: { attempt: { type: "boolean" }, score: { type: "integer", minimum: 0, maximum: 5 }, strength: str, improve: str },
    required: ["attempt", "score", "strength", "improve"],
  },
};

const prompts = {
  understand: (t: string, asked: number) => `The conversation so far about the student's approach. "Student" lines are their speech; "Nischay" lines are what you already said:
"""${t}"""

Gap questions already asked: ${asked} of at most ${MAX_GAP_QUESTIONS}.

If the LAST line is "Student (reply to restatement)", first check whether it is only a yes or only a no, in any language:
- "confirmed": it only agrees (e.g. "haan", "yes", "sahi hai", "aama", "avunu", "houdu", "ho", "hyan"). Return the previous restatement, pseudocode and interview unchanged.
- "rejected": it only disagrees without saying what is wrong (e.g. "nahi", "no", "illa", "ledu", "nako", "na"). Return the previous restatement, pseudocode and interview unchanged.
- otherwise it is a correction: apply it and choose one of the moves below.
Never use "confirmed" or "rejected" in any other situation.

Choose ONE move:
- "question":
  * If no problem was found in the window AND the student has not stated what problem they are solving, ask: "${SHARE_PROBLEM}" Leave restatement as "", pseudocode as [], and interview as "".
  * Or if the approach would give a WRONG answer or is missing a core step, AND fewer than ${MAX_GAP_QUESTIONS} gap questions were asked, AND the student hasn't said they are stuck. Ask about something NOT already asked above, never the same point again in different words.
- "hint": the student says they don't know, are stuck, or asks for a hint or the answer, in any language (e.g. "pata nahi", "nahi aata", "hint do", "solution batao", "I don't know"); OR they answered the same gap wrongly twice; OR ${MAX_GAP_QUESTIONS} questions were already asked and the gap is still open. Explain the missing idea in plain words (no code), as one helpful step, not the whole solution. A hint is a statement that tells them the idea, never a question.
- "restate": the approach would produce correct output for the problem. Small unstated details (when to insert into a map, an edge-case check, naming) are NOT gaps: fill them in yourself in the restatement and pseudocode, don't ask about them.

Return JSON:
- move: "question" | "hint" | "restate" | "confirmed" | "rejected".
- message: the question (move "question") or the hint (move "hint") in the language you reply in, 1-2 short sentences.
- restatement: one sentence in the language you reply in restating the complete, working approach (including any small details you filled in). Leave as "" if move is "question" or if no approach has been proposed.
- pseudocode: 3-7 short English steps of that complete approach or guidance steps (e.g. if the student asks for help, hints, or pseudocode), or [] if move is "question" or no guidance/approach is available. No code syntax, no numbering.
- interview: 2-3 short spoken sentences explaining the student's approach (or "" if restatement is ""). Start with "So,", use simple words and "first", "then", "so", "because". Say complexity like "that's O of n time and O of n space". Avoid bookish words like "efficiently", "ensures", "utilize", "iterate", "thereby", "subsequently".`,
  score: (t: string, ref: string) => `Model interview explanation:
"""${ref}"""

The student's own attempt in English:
"""${t}"""

Score the student's attempt 0-5: covers every step of the approach, names time and space complexity, and uses connecting words (first, then, because, so). Accent and small grammar slips do not matter.
Be strict: a 5 has nothing left to improve. Missing time complexity or missing space complexity caps the score at 4 (both missing: at most 3). Each missing step of the approach costs at least 1 point. If you would suggest adding something, the score is below 5.
Write strength and improve in simple English.
If the student is not trying to explain the approach at all (just "okay", "hmm", or asking what to do next), set attempt false and score 0. Otherwise attempt is true.
Return JSON: attempt, score, strength (one short sentence of praise), improve (one specific phrase or step to add next time).`,
};

export function hasStudentStatedProblemOrApproach(transcript: string): boolean {
  const studentLines = transcript
    .split("\n")
    .filter((l) => l.trim().startsWith("Student:"))
    .map((l) => l.replace(/^Student(\s*\([^)]*\))?:\s*/i, "").trim().toLowerCase());

  const allStudentText = studentLines.join(" ");
  const cleaned = allStudentText
    .replace(/\b(i('?m| am)?|not|understand(ing)?|understood|didn'?t|don'?t|can|could|you|please|help|me|with|this|the|problem|solve|solving|solution|stuck|kijiye|karo|batao|samajh|nahi|aa|raha|hai|pata|mujhe|yeh|ye|kya|karu|hint|do|give|tell|theriyala|puriyala|purila|solla|solle|theriyadhu|teliyadu|ardham|kaledu|gothilla)\b/gi, " ")
    .replace(/[^\w\s]/g, "")
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.length >= 2;
}

// From a partly streamed reply, what the Session will say first, once that JSON string has closed (#28):
// the message of a question or hint, the restatement of a restate. "" when nothing new is said; undefined: not yet known.
export function spokenPart(json: string): string | undefined {
  const field = (k: string) => {
    const m = new RegExp(`"${k}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(json);
    return m ? (JSON.parse(`"${m[1]}"`) as string) : undefined;
  };
  const move = field("move");
  if (move === undefined) return undefined;
  const key = move === "question" || move === "hint" ? "message" : move === "restate" ? "restatement" : null;
  return key ? field(key) : ""; // untrimmed: the Session matches it against the card text it shows
}

// Returns the HTTP status and JSON body /api/coach sends, and what the Gemini call cost (logged, never sent).
// onSpeak gets spokenPart() as soon as it's known, while the rest of the reply is still being generated.
export async function coach(
  body: any,
  apiKey: string,
  model = DEFAULT_MODEL,
  onSpeak?: (text: string) => void,
): Promise<{ status: number; data: any; cost?: Cost }> {
  const step: string = body?.step;
  const transcript = typeof body?.transcript === "string" ? body.transcript.slice(0, 8000).trim() : "";
  const asked = Math.min(Math.max(Number.parseInt(body?.questions_asked, 10) || 0, 0), MAX_GAP_QUESTIONS);
  const reference = typeof body?.reference === "string" ? body.reference.slice(0, 2000) : "";
  const language: Language = isLanguage(body?.language) ? body.language : DEFAULT_LANGUAGE;
  if ((step !== "understand" && step !== "score") || !transcript || (step === "score" && !reference))
    return { status: 400, data: { error: "bad request" } };

  const problemObj = readProblem(body?.problem);
  const hasProblemInWindow = Boolean(problemObj.statement);

  if (step === "understand" && !hasProblemInWindow && !hasStudentStatedProblemOrApproach(transcript)) {
    return {
      status: 200,
      data: {
        move: "question",
        message: SHARE_PROBLEM,
        restatement: "",
        pseudocode: [],
        interview: "",
      },
    };
  }

  let cost: Cost | undefined; // kept when the reply fails to parse: the call was still billed
  try {
    const stream = await new GoogleGenAI({ apiKey }).models.generateContentStream({
      model,
      contents: step === "understand" ? prompts.understand(transcript, asked) : prompts.score(transcript, reference),
      config: {
        systemInstruction: persona(problemObj, language),
        responseMimeType: "application/json",
        responseJsonSchema: SCHEMAS[step],
      },
    });
    let text = "";
    let spoke = !onSpeak;
    for await (const chunk of stream) {
      text += chunk.text ?? "";
      if (chunk.usageMetadata) cost = geminiCost(chunk.usageMetadata); // the last chunk carries the totals
      if (spoke) continue;
      const s = spokenPart(text);
      if (s === undefined) continue;
      spoke = true;
      if (s.trim()) onSpeak!(s);
    }
    const parsed = JSON.parse(text);
    return { status: 200, data: parsed, cost };
  } catch (e) {
    return { status: 502, data: { error: e instanceof Error ? e.message : String(e) }, cost };
  }
}
