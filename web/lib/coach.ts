import { GoogleGenAI } from "@google/genai";
import { geminiCost, type Cost } from "./cost";
import { SHARE_PROBLEM } from "./problem";
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "./languages";
import { MAX_GAP_QUESTIONS } from "./session";
import { SCHEMAS, codePersona, persona, prompts } from "./prompts";

// Called by the web app's /api/coach route with the server's key; the extension reaches it through that route (ADR 0011).
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// The extension sends the LeetCode page's Problem (untrusted page text); cap it without falling back to a hardcoded problem.
function readProblem(p: unknown) {
  const o = p as { title?: unknown; statement?: unknown } | null;
  const title = typeof o?.title === "string" ? o.title.trim().slice(0, 200) : "";
  const statement = typeof o?.statement === "string" ? o.statement.trim().slice(0, 6000) : "";
  return { title, statement };
}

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
  if (step !== "understand" && step !== "score" && step !== "code")
    return { status: 400, data: { error: "bad request" } };
  if ((step === "understand" && !transcript) || (step === "score" && (!transcript || !reference)))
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

  const approach = typeof body?.approach === "string" ? body.approach.slice(0, 2000).trim() : "";
  const pseudocode = Array.isArray(body?.pseudocode)
    ? body.pseudocode.filter((x: unknown): x is string => typeof x === "string").slice(0, 12)
    : [];
  const editorLanguage = typeof body?.editor_language === "string" ? body.editor_language.slice(0, 40).trim() : "";

  if (step === "code" && !hasProblemInWindow && !approach && !pseudocode.length && !hasStudentStatedProblemOrApproach(transcript)) {
    return {
      status: 200,
      data: {
        message: "Please share the problem statement or your approach first so I can write the code.",
        language: editorLanguage || "python",
        code: "",
      },
    };
  }

  const contents =
    step === "understand"
      ? prompts.understand(transcript, asked)
      : step === "score"
        ? prompts.score(transcript, reference)
        : prompts.code(problemObj, approach, pseudocode, editorLanguage, transcript);

  const systemInstruction = step === "code" ? codePersona(problemObj) : persona(problemObj, language);

  let cost: Cost | undefined; // kept when the reply fails to parse: the call was still billed
  try {
    const stream = await new GoogleGenAI({ apiKey }).models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction,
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
