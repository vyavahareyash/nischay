import type { Cost } from "./cost";
import { DEFAULT_MODEL, generate, type Llm } from "./llm";
import { DEFAULT_LANGUAGE, DEFAULT_SCRIPT, isLanguage, isScript, uiFor, type Language, type Script, type Ui } from "./languages";
import { MAX_GAP_QUESTIONS, MAX_HINTS } from "./session";
import { INTERVIEW_SCORE_SYSTEM, PITCH_STEPS, SCHEMAS, SCORE_SYSTEM, answerSchema, interviewerSystem, persona, pitchPersona, pitchSchema, prompts, understandSchema } from "./prompts";
import { MAX_DRILL_QUESTIONS, MAX_FOLLOW_UPS, readInterview } from "./interview";

// The understand reply (ADR 0015). message is the one spoken reply; pseudocode and interview are filled only on "restate".
export type Step = { step: string; said: boolean };
export type Move = "question" | "hint" | "restate" | "confirmed" | "rejected" | "share_problem";
export type Understanding = { steps: Step[]; move: Move; message: string; pseudocode: string[]; interview: string; display?: string; title?: string };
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
// When requireMove is true: undefined until move is known; [] if nothing to say early (yes/no, Score).
// When requireMove is false: skips the move gate and extracts sentences directly from message.
// A sentence ends at . ? ! । or ॥ followed by whitespace (so "1.5" never splits); the last piece counts once closed.
export function spokenSentences(json: string, requireMove = true): string[] | undefined {
  if (requireMove) {
    const move = /"move"\s*:\s*"(\w+)"/.exec(json)?.[1];
    if (move === undefined) return /"attempt"\s*:/.test(json) ? [] : undefined;
    if (move === "confirmed" || move === "rejected") return [];
  }
  const m = /"message"\s*:\s*"((?:[^"\\]|\\.)*)(")?/.exec(json);
  if (!m) return [];
  const text = JSON.parse(`"${m[1].replace(/\\u[0-9a-fA-F]{0,3}$/, "")}"`) as string; // drop a half-streamed \u escape
  const parts = text.split(/(?<=[.?!।॥])\s+/);
  if (!m[2]) parts.pop(); // still being written
  return parts.map((s) => s.trim()).filter(Boolean);
}

// Called by the web app's /api/coach route with the server's key; the extension reaches it through that route (ADR 0011).
export { DEFAULT_MODEL };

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

const CONFIRM_CORE = new Set([
  "yes", "yeah", "yep", "yup", "yea", "ya", "right", "correct", "exactly", "ok", "okay", "sure", "agreed", "agree", "perfect", "good", "fine",
  "haan", "ha", "han", "haanji", "sahi", "bilkul", "theek", "thik", "ho", "hoy", "barobar",
  "aama", "aam", "aamaam", "sari", "seri", "avunu", "avnu", "sare", "houdu", "howdu", "hyan",
  "हाँ", "हां", "सही", "बिल्कुल", "ठीक", "हो", "होय", "बरोबर", "ஆமா", "ஆம்", "ஆமாம்", "சரி", "అవును", "సరే", "ಹೌದು", "ಸರಿ", "হ্যাঁ", "ঠিক",
]);
const CONFIRM_WORDS = new Set([
  ...CONFIRM_CORE,
  "thats", "that", "its", "it", "is", "this", "sounds", "looks", "good", "all", "fine", "got", "you", "thanks", "thank",
  "ji", "hai", "aahe", "ache", "achhe", "जी", "है", "आहे", "ঠিক", "আছে",
]);
const REJECT_CORE = new Set([
  "no", "nope", "nah", "na", "wrong", "incorrect", "nahi", "galat", "nako", "naahi", "illa", "ledu", "kadu",
  "नहीं", "नाही", "गलत", "இல்ல", "இல்லை", "లేదు", "ಇಲ್ಲ", "না",
]);
const REJECT_WORDS = new Set([...REJECT_CORE, "thats", "that", "its", "it", "is", "this", "hai", "है"]);
const REJECT_PHRASES = new Set([
  "not right", "not correct", "thats not right", "that is not right", "its not right", "it is not right",
  "thats not correct", "that is not correct", "its not correct", "it is not correct", "no not right", "no not correct",
]);

// Plain agreements/disagreements to a Restatement are handled deterministically so phrases like
// "Yes, right." or "It's correct" never trigger another restatement loop (#69).
// After "which part is wrong?" a plain yes or no names no part, so either one is still a rejection (#101).
export function classifyRestatementReply(transcript: string): "confirmed" | "rejected" | null {
  const lines = transcript.split("\n").map((l) => l.trim()).filter(Boolean);
  const last = lines.at(-1) ?? "";
  const afterClarify = /^Nischay \(clarify\):/.test(lines.at(-2) ?? "");
  const m = /^Student \(reply to restatement\):\s*(.+)$/i.exec(last) ?? (afterClarify ? /^Student:\s*(.+)$/.exec(last) : null);
  if (!m) return null;
  const reply = m[1].replace(/[‌‍]/g, ""); // joiners sit inside Indic conjuncts: drop them, don't split the word
  const norm = reply.normalize("NFC").toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  if (!norm) return null; // a "?" is no signal: speech-to-text adds it to a rising "yes?"; real questions start with "is" below
  if (REJECT_PHRASES.has(norm)) return "rejected";
  const words = norm.split(" ");
  if (words.length > 5 || words[0] === "is") return null; // "is it correct" with no "?" from speech-to-text is still a question
  if (afterClarify && words.includes("right")) return null; // can name the part: the right pointer, the right half
  if (words.every((w) => CONFIRM_WORDS.has(w)) && words.some((w) => CONFIRM_CORE.has(w))) return afterClarify ? "rejected" : "confirmed";
  // two different reject words in one clause ("galat nahi") can be a double negative: let the LLM decide.
  // "Nahi, galat hai" (two clauses) is a plain rejection.
  const doubleNegative = reply.split(/[,.;!।]+/).some((clause) => new Set(clause.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => REJECT_CORE.has(w))).size > 1);
  if (words.every((w) => REJECT_WORDS.has(w)) && words.some((w) => REJECT_CORE.has(w)) && !doubleNegative) return "rejected";
  return null;
}

// Returns the HTTP status and JSON body /api/coach sends, and what the Gemini call cost (logged, never sent).
// onSpeak gets each finished sentence of message (spokenSentences) while the rest of the reply is still being generated.
export async function coach(
  body: any,
  llm: Llm,
  onSpeak?: (text: string) => void,
): Promise<{ status: number; data: any; cost?: Cost }> {
  const step: string = body?.step;
  // keep the tail: the Student's latest line is last
  const transcript = typeof body?.transcript === "string" ? body.transcript.slice(-8000).trim() : "";
  const clamp = (x: unknown, max: number) => Math.min(Math.max(Number.parseInt(x as string, 10) || 0, 0), max);
  const asked = clamp(body?.questions_asked, MAX_GAP_QUESTIONS);
  const hints = clamp(body?.hints_given, MAX_HINTS);
  const reference = typeof body?.reference === "string" ? body.reference.slice(0, 2000) : "";
  const language: Language = isLanguage(body?.language) ? body.language : DEFAULT_LANGUAGE;
  const script: Script = isScript(body?.script) ? body.script : DEFAULT_SCRIPT;
  const interview = body?.mode === "interview" ? readInterview(body) : null;
  const isInterview = interview !== null;
  // Depth step inputs (untrusted): the Pitch, earlier questions with their content scores, the open question, follow-ups so far
  const pitch = typeof body?.pitch === "string" ? body.pitch.slice(0, 2000).trim() : "";
  const drill = Array.isArray(body?.drill)
    ? body.drill.slice(0, MAX_DRILL_QUESTIONS).map((d: any) => ({ question: String(d?.question ?? "").slice(0, 300), content: clamp(d?.content, 5) }))
    : null;
  const question = typeof body?.question === "string" ? body.question.slice(0, 300).trim() : "";
  const followUps = clamp(body?.follow_ups, MAX_FOLLOW_UPS);
  if (
    (body?.mode !== undefined && body.mode !== "interview") ||
    (body?.mode === "interview" && !interview) ||
    !["understand", "score", ...(isInterview ? ["ask", "answer"] : [])].includes(step) ||
    !transcript ||
    (step === "score" && !reference) ||
    (step === "ask" && !(pitch && drill)) ||
    (step === "answer" && !question)
  )
    return { status: 400, data: { error: "bad request" } };

  const problemObj = readProblem(body?.problem);
  const ui = uiFor(language, "native"); // spoken text is always native script
  const shown = uiFor(language, script); // fixed lines come with their committed display text, no Gemini call

  if (step === "understand") {
    const replyMove = classifyRestatementReply(transcript);
    if (replyMove) return { status: 200, data: { steps: [], move: replyMove, message: "", pseudocode: [], interview: "" } };
    if (!isInterview && !problemObj.statement && !hasStudentStatedProblemOrApproach(transcript)) {
      const share: Understanding = { steps: [], move: "share_problem", message: ui.shareProblem, display: shown.shareProblem, pseudocode: [], interview: "" };
      return { status: 200, data: share };
    }
  }

  let cost: Cost | undefined; // kept when the reply fails to parse: the call was still billed
  try {
    let spoken = 0;
    let quiet = !onSpeak;
    const r = await generate(
      llm,
      {
        ...(step === "ask"
          ? { system: interviewerSystem(interview!.role, interview!.interviewer), prompt: prompts.ask(pitch, drill), schema: SCHEMAS.ask }
          : step === "answer"
            ? { system: pitchPersona(interview!.role, language), prompt: prompts.answer(question, transcript, followUps), schema: answerSchema(followUps) }
            : step === "score"
              ? { system: interview ? INTERVIEW_SCORE_SYSTEM : SCORE_SYSTEM, prompt: (interview ? prompts.interviewScore : prompts.score)(transcript, reference), schema: SCHEMAS.score }
              : { system: interview ? pitchPersona(interview.role, language) : persona(problemObj, language), prompt: interview ? prompts.pitch(transcript, asked, hints) : prompts.understand(transcript, asked, hints), schema: interview ? pitchSchema(asked, hints) : understandSchema(asked, hints) }),
      },
      (text) => {
        if (quiet) return;
        const said = spokenSentences(text);
        if (said === undefined) return;
        // A Restatement with an unsaid core step is replaced by gate(): say nothing early, the Session speaks the reply
        if (hints < MAX_HINTS && /"move"\s*:\s*"restate"/.test(text) && (isInterview || /"said"\s*:\s*false|"steps"\s*:\s*\[\s*\]/.test(text))) quiet = true; // interview: the checklist is fixed, so gate() decides, never the stream
        else for (; spoken < said.length; spoken++) onSpeak!(said[spoken]);
      },
    );
    cost = r.cost;
    const text = r.text;
    const parsed = JSON.parse(text);
    if (step === "ask") return { status: 200, data: { question: String(parsed.question ?? "") }, cost };
    if (step === "answer" && parsed.move === "follow_up" && followUps >= MAX_FOLLOW_UPS) return { status: 502, data: { error: "follow-up cap" }, cost };
    if (step === "answer" && parsed.move === "follow_up" && !String(parsed.message ?? "").trim()) return { status: 502, data: { error: "empty follow-up" }, cost };
    if (step === "answer") {
      if (parsed.move !== "follow_up" && !(typeof parsed.interview === "string" && parsed.interview.trim())) return { status: 502, data: { error: "empty answer" }, cost };
      const c = parsed.content ?? {};
      parsed.content = { score: Math.min(5, Math.max(0, Math.round(Number(c.score)) || 0)), strength: typeof c.strength === "string" ? c.strength : "", improve: typeof c.improve === "string" ? c.improve : "" };
      return { status: 200, data: parsed, cost };
    }
    if (step === "score") return { status: 200, data: parsed as Score, cost };
    const u: Understanding = { steps: [], pseudocode: [], interview: "", ...parsed }; // pseudocode and interview are optional
    if (interview) u.steps = PITCH_STEPS.map((name) => ({ step: name, said: u.steps.some((s) => s.step === name && s.said) })); // the Pitch checklist is fixed: a missing item is unsaid
    return { status: 200, data: gate(u, asked, hints, ui, shown), cost };
  } catch (e) {
    return { status: 502, data: { error: e instanceof Error ? e.message : String(e) }, cost };
  }
}

