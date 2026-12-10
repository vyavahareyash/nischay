import { GoogleGenAI } from "@google/genai";
import { geminiCost, type Cost } from "./cost";
import { DEFAULT_LANGUAGE, DEFAULT_SCRIPT, isLanguage, isScript, uiFor, type Language, type Script, type Ui } from "./languages";
import { MAX_GAP_QUESTIONS, MAX_HINTS } from "./session";
import { SCHEMAS, SCORE_SYSTEM, persona, prompts, understandSchema } from "./prompts";

// The understand reply (ADR 0015). message is the one spoken reply; pseudocode and interview are filled only on "restate".
export type Step = { step: string; said: boolean };
export type Move = "question" | "hint" | "restate" | "confirmed" | "rejected" | "share_problem";
export type Understanding = { steps: Step[]; move: Move; message: string; pseudocode: string[]; interview: string; display?: string };
export type Score = { attempt: boolean; score: number; strength: string; improve: string };

// The code, not the model, decides when the Student leaves the stage: a Restatement needs every core step said,
// unless MAX_HINTS were already given (loop guard: the prompt then restates, filling in the unsaid steps).
// shown: the same fixed lines in the chosen Script, so the reply carries its own display and needs no conversion.
export function gate(u: Understanding, asked: number, hints: number, ui: Ui, shown: Ui = ui): Understanding {
  // a question past the cap is a Hint, whatever the schema allowed (belt and braces for the Gap Question cap)
  if (u.move === "question" && asked >= MAX_GAP_QUESTIONS && hints < MAX_HINTS) return { ...u, move: "hint" };
  // an empty checklist never restates: a model that skips it doesn't get to skip the gate
  if (u.move !== "restate" || (u.steps.length > 0 && u.steps.every((s) => s.said)) || hints >= MAX_HINTS) return u;
  return { ...u, move: asked < MAX_GAP_QUESTIONS ? "question" : "hint", message: ui.gapFallback, display: shown.gapFallback, pseudocode: [], interview: "" };
}

// From a partly streamed reply, the finished sentences of message so far, to be spoken while Gemini writes the rest.
// undefined: the move isn't known yet. []: nothing to say early (a yes/no, a Score). A sentence ends at . ? ! । or ॥
// followed by whitespace (so "1.5" never splits); the last piece counts once the JSON string has closed.
export function spokenSentences(json: string): string[] | undefined {
  const move = /"move"\s*:\s*"(\w+)"/.exec(json)?.[1];
  if (move === undefined) return /"attempt"\s*:/.test(json) ? [] : undefined;
  if (move === "confirmed" || move === "rejected") return [];
  const m = /"message"\s*:\s*"((?:[^"\\]|\\.)*)(")?/.exec(json);
  if (!m) return [];
  const text = JSON.parse(`"${m[1].replace(/\\u[0-9a-fA-F]{0,3}$/, "")}"`) as string; // drop a half-streamed \u escape
  const parts = text.split(/(?<=[.?!।॥])\s+/);
  if (!m[2]) parts.pop(); // still being written
  return parts.map((s) => s.trim()).filter(Boolean);
}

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

// Returns the HTTP status and JSON body /api/coach sends, and what the Gemini call cost (logged, never sent).
// onSpeak gets each finished sentence of message (spokenSentences) while the rest of the reply is still being generated.
export async function coach(
  body: any,
  apiKey: string,
  model = DEFAULT_MODEL,
  onSpeak?: (text: string) => void,
): Promise<{ status: number; data: any; cost?: Cost }> {
  const step: string = body?.step;
  const transcript = typeof body?.transcript === "string" ? body.transcript.slice(0, 8000).trim() : "";
  const clamp = (x: unknown, max: number) => Math.min(Math.max(Number.parseInt(x as string, 10) || 0, 0), max);
  const asked = clamp(body?.questions_asked, MAX_GAP_QUESTIONS);
  const hints = clamp(body?.hints_given, MAX_HINTS);
  const reference = typeof body?.reference === "string" ? body.reference.slice(0, 2000) : "";
  const language: Language = isLanguage(body?.language) ? body.language : DEFAULT_LANGUAGE;
  const script: Script = isScript(body?.script) ? body.script : DEFAULT_SCRIPT;
  if ((step !== "understand" && step !== "score") || !transcript || (step === "score" && !reference))
    return { status: 400, data: { error: "bad request" } };

  const problemObj = readProblem(body?.problem);
  const ui = uiFor(language, "native"); // spoken text is always native script
  const shown = uiFor(language, script); // fixed lines come with their committed display text, no Gemini call

  if (step === "understand" && !problemObj.statement && !hasStudentStatedProblemOrApproach(transcript)) {
    const share: Understanding = { steps: [], move: "share_problem", message: ui.shareProblem, display: shown.shareProblem, pseudocode: [], interview: "" };
    return { status: 200, data: share };
  }

  let cost: Cost | undefined; // kept when the reply fails to parse: the call was still billed
  try {
    const stream = await new GoogleGenAI({ apiKey }).models.generateContentStream({
      model,
      contents: step === "understand" ? prompts.understand(transcript, asked, hints) : prompts.score(transcript, reference),
      // No thinkingConfig: gemini-3.5-flash-lite reports 0 thinking tokens by default (checked 10 Dec 2026), and thinkingBudget 0 is rejected
      config: {
        systemInstruction: step === "understand" ? persona(problemObj, language) : SCORE_SYSTEM,
        responseMimeType: "application/json",
        responseJsonSchema: step === "understand" ? understandSchema(asked, hints) : SCHEMAS.score,
      },
    });
    let text = "";
    let spoken = 0;
    let quiet = !onSpeak;
    for await (const chunk of stream) {
      text += chunk.text ?? "";
      if (chunk.usageMetadata) cost = geminiCost(chunk.usageMetadata); // the last chunk carries the totals
      if (quiet) continue;
      const said = spokenSentences(text);
      if (said === undefined) continue;
      // A Restatement with an unsaid core step is replaced by gate(): say nothing early, the Session speaks the reply
      if (hints < MAX_HINTS && /"move"\s*:\s*"restate"/.test(text) && /"said"\s*:\s*false|"steps"\s*:\s*\[\s*\]/.test(text)) quiet = true;
      else for (; spoken < said.length; spoken++) onSpeak!(said[spoken]);
    }
    const parsed = JSON.parse(text);
    if (step === "score") return { status: 200, data: parsed as Score, cost };
    const u: Understanding = { steps: [], pseudocode: [], interview: "", ...parsed }; // pseudocode and interview are optional
    return { status: 200, data: gate(u, asked, hints, ui, shown), cost };
  } catch (e) {
    return { status: 502, data: { error: e instanceof Error ? e.message : String(e) }, cost };
  }
}

