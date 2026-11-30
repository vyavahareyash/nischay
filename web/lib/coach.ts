import { GoogleGenAI } from "@google/genai";
import { DSA_TERMS } from "./problem";
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "./languages";
import { MAX_GAP_QUESTIONS } from "./session";

// Shared by the web app's /api/coach route (server key) and the extension's background worker (the user's own key).
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

const persona = (p: { title: string; statement: string }, _lang: Language) => {
  const hasProblem = Boolean(p.statement);
  const problemSection = hasProblem
    ? `Reference Problem (ONLY if the student explicitly describes or confirms this problem):
${p.title ? `Title: ${p.title}\n` : ""}${p.statement}`
    : `Problem: NONE PROVIDED.`;

  return `You are Nischay, a warm, encouraging senior helping an Indian engineering student practise explaining coding solutions out loud. You are a mentor, not an examiner.
Tone: simple, clear English. Use the warm, respectful form of address a friendly senior would use. When something in their approach is right, say so first in a few words. Keep every message to 1-2 short sentences.
Never assume the student's gender. No "bro" or any other gendered word for them. Always reply in English, regardless of what language the student speaks in.
The student's words come from speech-to-text (possibly in any Indian language or English, or rougher browser recognition as a fallback). Interpret generously.
Never write real code.

${problemSection}

CRITICAL RULES:
1. STRICTLY NO HYPOTHETICAL PROBLEMS: Do NOT assume, invent, or guess any coding problem. Never assume Two Sum, hash maps, complements, target, or any specific problem.
2. IF THE STUDENT HAS NOT CLEARLY STATED OR NAMED THE PROBLEM in the conversation (for example, if they only said "I'm not understanding this problem", "help me solving this problem", "I don't understand", "can you help"), you MUST choose move "question" and explicitly ask them: "What problem are you encountering? Please share the problem statement first so I can help." Do NOT give a hint or solution for any hypothetical problem! Leave restatement "", pseudocode [], and interview "".
3. NEVER assume hash map, complement, or any specific algorithm unless the student has explicitly described a problem or approach that calls for it.`;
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
  understand: (t: string, asked: number, _lang: string) => `The conversation so far about the student's approach. "Student" lines are their speech; "Nischay" lines are what you already said:
"""${t}"""

Gap questions already asked: ${asked} of at most ${MAX_GAP_QUESTIONS}.

If the LAST line is "Student (reply to restatement)", first check whether it is only a yes or only a no, in any language:
- "confirmed": it only agrees (e.g. "haan", "yes", "sahi hai", "aama", "avunu", "houdu", "ho", "hyan"). Return the previous restatement, pseudocode and interview unchanged.
- "rejected": it only disagrees without saying what is wrong (e.g. "nahi", "no", "illa", "ledu", "nako", "na"). Return the previous restatement, pseudocode and interview unchanged.
- otherwise it is a correction: apply it and choose one of the moves below.
Never use "confirmed" or "rejected" in any other situation.

Choose ONE move:
- "question":
  * MANDATORY: If the student has NOT clearly stated, named, or explained the problem statement in the conversation (for example, if they only said "I'm not understanding this problem", "help me solving this problem", "I don't understand", "can you help", "I am stuck"), you MUST choose move "question" and ask: "What problem are you encountering? Please share the problem statement first so I can help." Leave restatement as "", pseudocode as [], and interview as "".
  * Or if the approach would give a WRONG answer or is missing a core step, AND fewer than ${MAX_GAP_QUESTIONS} gap questions were asked, AND the student hasn't said they are stuck. Ask about something NOT already asked above, never the same point again in different words.
- "restate": ONLY if the student has proposed a working approach for an explicit problem stated in the conversation. Small unstated details (when to insert into a map, an edge-case check, naming) are NOT gaps: fill them in yourself in the restatement and pseudocode, don't ask about them.
- "hint": ONLY if the problem statement has been explicitly discussed in the conversation AND the student says they don't know, are stuck, or asks for a hint on their approach. If the problem statement has not been mentioned in the conversation, do NOT give a hint—choose "question" to ask for the problem statement instead.

Return JSON:
- move: "question" | "hint" | "restate" | "confirmed" | "rejected".
- message: the question (move "question") or the hint (move "hint") in simple English, 1-2 short sentences. If asking for the problem statement, say "What problem are you encountering? Please share the problem statement first so I can help."
- restatement: one sentence in simple English restating the complete, working approach that the student proposed (including any small details you filled in). IMPORTANT: If no problem statement was explicitly stated by the student in the conversation OR the student has not proposed any approach yet, leave restatement as "" (never invent a hypothetical approach).
- pseudocode: 3-7 short English steps of that complete approach, or [] if restatement is "". No code syntax, no numbering.
- interview: 2-3 short spoken sentences explaining the student's approach (or "" if restatement is ""). Start with "So,", use simple words and "first", "then", "so", "because". Say complexity like "that's O of n time and O of n space". Avoid bookish words like "efficiently", "ensures", "utilize", "iterate", "thereby", "subsequently".`,
  score: (t: string, ref: string, _lang: string) => `Model interview explanation:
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

// Returns the HTTP status and JSON body /api/coach sends.
export async function coach(body: any, apiKey: string, model = DEFAULT_MODEL): Promise<{ status: number; data: any }> {
  const step: string = body?.step;
  const transcript = typeof body?.transcript === "string" ? body.transcript.slice(0, 8000).trim() : "";
  const asked = Math.min(Math.max(Number.parseInt(body?.questions_asked, 10) || 0, 0), MAX_GAP_QUESTIONS);
  const reference = typeof body?.reference === "string" ? body.reference.slice(0, 2000) : "";
  const language: Language = isLanguage(body?.language) ? body.language : DEFAULT_LANGUAGE;
  if ((step !== "understand" && step !== "score") || !transcript || (step === "score" && !reference))
    return { status: 400, data: { error: "bad request" } };

  if (step === "understand" && !hasStudentStatedProblemOrApproach(transcript)) {
    return {
      status: 200,
      data: {
        move: "question",
        message: "What problem are you encountering? Please share the problem statement first so I can help.",
        restatement: "",
        pseudocode: [],
        interview: "",
      },
    };
  }

  try {
    const res = await new GoogleGenAI({ apiKey }).models.generateContent({
      model,
      contents: step === "understand" ? prompts.understand(transcript, asked, "") : prompts.score(transcript, reference, ""),
      config: {
        systemInstruction: persona(readProblem(body?.problem), language),
        responseMimeType: "application/json",
        responseJsonSchema: SCHEMAS[step],
      },
    });
    const parsed = JSON.parse(res.text ?? "");
    if (step === "understand" && (!hasStudentStatedProblemOrApproach(transcript) || !parsed.restatement?.trim())) {
      if (parsed.move === "hint" || parsed.move === "restate") {
        parsed.move = "question";
        parsed.message = "What problem are you encountering? Please share the problem statement first so I can help.";
        parsed.restatement = "";
        parsed.pseudocode = [];
        parsed.interview = "";
      }
    }
    return { status: 200, data: parsed };
  } catch (e) {
    return { status: 502, data: { error: e instanceof Error ? e.message : String(e) } };
  }
}
