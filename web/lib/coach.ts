import type { Cost } from "./cost";
import { DEFAULT_MODEL, generate, type Llm } from "./llm";
import { DEFAULT_LANGUAGE, DEFAULT_SCRIPT, isLanguage, isScript, uiFor, type Language, type Script, type Ui } from "./languages";
import { MAX_GAP_QUESTIONS, MAX_HINTS } from "./session";
import { SCHEMAS, SCORE_SYSTEM, persona, prompts, understandSchema } from "./prompts";

// The understand reply (ADR 0015). message is the one spoken reply; pseudocode and interview are filled only on "restate".
export type Step = { step: string; said: boolean };
export type Move = "question" | "hint" | "restate" | "confirmed" | "rejected" | "share_problem";
export type Understanding = { steps: Step[]; move: Move; message: string; pseudocode: string[]; interview: string; display?: string };
export type Score = { attempt: boolean; score: number; strength: string; improve: string };

const cleanPseudocode = (pseudocode: unknown) =>
  Array.isArray(pseudocode)
    ? pseudocode.map((s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "")).filter(Boolean)
    : [];

const fallbackMove = (u: Understanding, asked: number, ui: Ui, shown: Ui): Understanding => ({
  ...u,
  move: asked < MAX_GAP_QUESTIONS ? "question" : "hint",
  message: ui.gapFallback,
  display: shown.gapFallback,
  pseudocode: [],
  interview: "",
});

// The code, not the model, decides when the Student leaves the stage: a Restatement needs every core step said
// plus non-empty pseudocode and interview explanation, unless MAX_HINTS were already given (loop guard: synthesize
// missing pseudocode/interview from checklist steps if available, while still rejecting completely empty restates).
// shown: the same fixed lines in the chosen Script, so the reply carries its own display and needs no conversion.
export function gate(u: Understanding, asked: number, hints: number, ui: Ui, shown: Ui = ui): Understanding {
  // a question past the cap is a Hint, whatever the schema allowed (belt and braces for the Gap Question cap)
  if (u.move === "question" && asked >= MAX_GAP_QUESTIONS && hints < MAX_HINTS) return { ...u, move: "hint" };
  if (u.move !== "restate") return u;
  const message = u.message?.trim() ?? "";
  const pseudocode = cleanPseudocode(u.pseudocode);
  const interview = u.interview?.trim() ?? "";
  if (hints < MAX_HINTS) {
    // an empty checklist or incomplete restatement never restates
    if (!message || u.steps.length === 0 || !u.steps.every((s) => s.said) || pseudocode.length === 0 || !interview)
      return fallbackMove(u, asked, ui, shown);
    return { ...u, message, pseudocode, interview };
  }
  const checklist = u.steps.map((s) => s.step?.trim() ?? "").filter(Boolean);
  const safePseudocode = pseudocode.length ? pseudocode : checklist;
  if (!message || safePseudocode.length === 0) return fallbackMove(u, asked, ui, shown);
  const safeInterview = interview || `So, ${safePseudocode.join(", then ")}.`;
  return { ...u, message, pseudocode: safePseudocode, interview: safeInterview };
}

// Parse complete top-level JSON fields from a partially streamed object (plus an unclosed "message" string).
function scanTopLevelJson(json: string): { fields: Record<string, unknown>; messageRaw?: string; messageClosed: boolean } {
  const fields: Record<string, unknown> = {};
  let messageRaw: string | undefined;
  let messageClosed = false;
  let i = json.indexOf("{");
  if (i < 0) return { fields, messageClosed };
  i++;
  const n = json.length;
  const skipWs = () => {
    while (i < n && /\s/.test(json[i])) i++;
  };
  const readStringEnd = (start: number): { end: number; closed: boolean } => {
    let j = start + 1;
    let esc = false;
    while (j < n) {
      const ch = json[j];
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') return { end: j + 1, closed: true };
      j++;
    }
    return { end: n, closed: false };
  };
  while (i < n) {
    skipWs();
    if (i >= n || json[i] === "}") break;
    if (json[i] === ",") {
      i++;
      continue;
    }
    if (json[i] !== '"') {
      i++;
      continue;
    }
    const keySpan = readStringEnd(i);
    if (!keySpan.closed) break;
    let key: string;
    try {
      key = JSON.parse(json.slice(i, keySpan.end));
    } catch {
      break;
    }
    i = keySpan.end;
    skipWs();
    if (json[i] !== ":") break;
    i++;
    skipWs();
    if (i >= n) break;
    const valStart = i;
    const first = json[i];
    if (first === '"') {
      const strSpan = readStringEnd(i);
      if (key === "message") {
        messageRaw = json.slice(valStart + 1, strSpan.closed ? strSpan.end - 1 : strSpan.end);
        messageClosed = strSpan.closed;
      }
      if (!strSpan.closed) break;
      try {
        fields[key] = JSON.parse(json.slice(valStart, strSpan.end));
      } catch {}
      i = strSpan.end;
    } else if (first === "{" || first === "[") {
      let depth = 0;
      let j = i;
      let closed = false;
      while (j < n) {
        const ch = json[j];
        if (ch === '"') {
          const s = readStringEnd(j);
          j = s.end;
          if (!s.closed) break;
          continue;
        }
        if (ch === "{" || ch === "[") depth++;
        else if (ch === "}" || ch === "]") {
          depth--;
          if (depth === 0) {
            j++;
            closed = true;
            break;
          }
        }
        j++;
      }
      if (!closed) break;
      try {
        fields[key] = JSON.parse(json.slice(valStart, j));
      } catch {}
      i = j;
    } else {
      let j = i;
      while (j < n && json[j] !== "," && json[j] !== "}" && !/\s/.test(json[j])) j++;
      const tok = json.slice(valStart, j);
      const complete = j < n || tok === "true" || tok === "false" || tok === "null";
      if (complete) {
        try {
          fields[key] = JSON.parse(tok);
        } catch {}
      }
      if (j >= n) break;
      i = j;
    }
  }
  return { fields, messageRaw, messageClosed };
}

function restateGateState(fields: Record<string, unknown>, hints: number): "ready" | "wait" | "block" {
  if (fields.move !== "restate") return "ready";
  if (!Array.isArray(fields.steps)) return "wait";
  if (fields.steps.length === 0) return "block";
  if (hints < MAX_HINTS) {
    if (fields.steps.some((s: any) => !s?.said)) return "block";
    if (fields.pseudocode === undefined) return "wait";
    if (cleanPseudocode(fields.pseudocode).length === 0) return "block";
    if (fields.interview === undefined) return "wait";
    if (typeof fields.interview !== "string" || !fields.interview.trim()) return "block";
    return "ready";
  }
  const checklist = fields.steps.map((s: any) => (typeof s?.step === "string" ? s.step.trim() : "")).filter(Boolean);
  if (fields.pseudocode === undefined && checklist.length === 0) return "wait";
  return cleanPseudocode(fields.pseudocode).length > 0 || checklist.length > 0 ? "ready" : "block";
}

function sentencesFromScanned(scanned: ReturnType<typeof scanTopLevelJson>): string[] | undefined {
  const { fields, messageRaw, messageClosed } = scanned;
  const move = typeof fields.move === "string" ? fields.move : undefined;
  if (move === undefined) return fields.attempt !== undefined ? [] : undefined;
  if (move === "confirmed" || move === "rejected") return [];
  if (messageRaw === undefined) return [];
  let text: string;
  try {
    // drop a half-streamed escape (e.g. trailing \ or \u12) before parsing partial string
    const safeRaw = messageClosed ? messageRaw : messageRaw.replace(/\\(?:u[0-9a-fA-F]{0,3})?$/, "");
    text = JSON.parse(`"${safeRaw}"`) as string;
  } catch {
    return [];
  }
  const parts = text.split(/(?<=[.?!।॥])\s+/);
  if (!messageClosed) parts.pop(); // still being written
  return parts.map((s) => s.trim()).filter(Boolean);
}

// From a partly streamed reply, the finished sentences of message so far, to be spoken while Gemini writes the rest.
// undefined: the move isn't known yet. []: nothing to say early (a yes/no, a Score). A sentence ends at . ? ! । or ॥
// followed by whitespace (so "1.5" never splits); the last piece counts once the JSON string has closed.
export function spokenSentences(json: string): string[] | undefined {
  return sentencesFromScanned(scanTopLevelJson(json));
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
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, "")
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.length >= 2;
}

const CONFIRM_CORE = new Set([
  "yes", "yeah", "yep", "yup", "yea", "ya", "right", "correct", "exactly", "ok", "okay", "sure", "agreed", "agree", "perfect", "good", "fine", "alright",
  "haan", "ha", "han", "haanji", "sahi", "bilkul", "theek", "thik", "ho", "hoy", "barobar",
  "aama", "aam", "aamaam", "sari", "seri", "avunu", "avnu", "sare", "sarigga", "houdu", "howdu", "sariyaagide", "hyan",
  "हाँ", "हां", "हाँजी", "हांजी", "सही", "बिल्कुल", "ठीक", "हो", "होय", "बरोबर",
  "ஆமா", "ஆம்", "ஆமாம்", "சரி", "சரிதான்", "అవును", "సరే", "సరిగ్గా", "ಹೌದು", "ಸರಿ", "ಸರಿಯಾಗಿದೆ", "হ্যাঁ", "ঠিক",
]);
const CONFIRM_WORDS = new Set([
  ...CONFIRM_CORE,
  "i", "thats", "that", "its", "it", "is", "this", "sounds", "looks", "good", "all", "fine", "got", "you", "youre", "go", "ahead", "please", "thanks", "thank",
  "ji", "hai", "aahe", "ache", "achhe", "yeh", "ye", "thaan", "undi",
  "जी", "है", "यह", "ये", "आहे", "ఉంది", "ঠিক", "আছে",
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
export function classifyRestatementReply(transcript: string): "confirmed" | "rejected" | null {
  const last = transcript.split("\n").map((l) => l.trim()).filter(Boolean).at(-1) ?? "";
  const m = /^Student \(reply to restatement\):\s*(.+)$/i.exec(last);
  if (!m) return null;
  const reply = m[1].replace(/[‌‍]/g, "").normalize("NFC"); // joiners sit inside Indic conjuncts: drop them, don't split the word
  const norm = reply.toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  if (!norm) return null; // a "?" is no signal: speech-to-text adds it to a rising "yes?"; real questions start with "is" below
  if (REJECT_PHRASES.has(norm)) return "rejected";
  const words = norm.split(" ");
  if (words.length > 5 || words[0] === "is") return null; // "is it correct" with no "?" from speech-to-text is still a question
  if (words.every((w) => CONFIRM_WORDS.has(w)) && words.some((w) => CONFIRM_CORE.has(w))) return "confirmed";
  // two different reject words in one clause ("galat nahi") can be a double negative: let the LLM decide.
  // "Nahi, galat hai" (two clauses) is a plain rejection.
  const doubleNegative = reply.split(/[,.;!।]+/).some((clause) => new Set(clause.toLowerCase().replace(/['’]/g, "").split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => REJECT_CORE.has(w))).size > 1);
  if (words.every((w) => REJECT_WORDS.has(w)) && words.some((w) => REJECT_CORE.has(w)) && !doubleNegative) return "rejected";
  return null;
}

export function parseCoachInput(body: any) {
  const step: string = body?.step;
  // keep the tail: the Student's latest line is last
  const transcript = typeof body?.transcript === "string" ? body.transcript.slice(-8000).trim() : "";
  const clamp = (x: unknown, max: number) => Math.min(Math.max(Number.parseInt(x as string, 10) || 0, 0), max);
  const asked = clamp(body?.questions_asked, MAX_GAP_QUESTIONS);
  const hints = clamp(body?.hints_given, MAX_HINTS);
  const reference = typeof body?.reference === "string" ? body.reference.slice(0, 2000) : "";
  const language: Language = isLanguage(body?.language) ? body.language : DEFAULT_LANGUAGE;
  const script: Script = isScript(body?.script) ? body.script : DEFAULT_SCRIPT;
  if ((step !== "understand" && step !== "score") || !transcript || (step === "score" && !reference)) return null;
  return { step: step as "understand" | "score", transcript, asked, hints, reference, language, script };
}

// Returns the HTTP status and JSON body /api/coach sends, and what the Gemini call cost (logged, never sent).
// onSpeak gets each finished sentence of message (spokenSentences) while the rest of the reply is still being generated.
export async function coach(
  body: any,
  llm: Llm,
  onSpeak?: (text: string) => void,
): Promise<{ status: number; data: any; cost?: Cost }> {
  const input = parseCoachInput(body);
  if (!input) return { status: 400, data: { error: "bad request" } };
  const { step, transcript, asked, hints, reference, language, script } = input;

  const problemObj = readProblem(body?.problem);
  const ui = uiFor(language, "native"); // spoken text is always native script
  const shown = uiFor(language, script); // fixed lines come with their committed display text, no Gemini call

  if (step === "understand") {
    const replyMove = classifyRestatementReply(transcript);
    if (replyMove) return { status: 200, data: { steps: [], move: replyMove, message: "", pseudocode: [], interview: "" } };
    if (!problemObj.statement && !hasStudentStatedProblemOrApproach(transcript)) {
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
        system: step === "understand" ? persona(problemObj, language) : SCORE_SYSTEM,
        prompt: step === "understand" ? prompts.understand(transcript, asked, hints) : prompts.score(transcript, reference),
        schema: step === "understand" ? understandSchema(asked, hints) : SCHEMAS.score,
      },
      (text) => {
        if (quiet) return;
        const scanned = scanTopLevelJson(text);
        const said = sentencesFromScanned(scanned);
        if (said === undefined) return;
        // Wait until restate prerequisites (steps, pseudocode, interview) pass gating regardless of JSON field order
        const gateState = restateGateState(scanned.fields, hints);
        if (gateState === "block") {
          quiet = true;
          return;
        }
        if (gateState === "wait") return;
        for (; spoken < said.length; spoken++) onSpeak!(said[spoken]);
      },
    );
    cost = r.cost;
    const text = r.text;
    const parsed = JSON.parse(text);
    if (step === "score") return { status: 200, data: parsed as Score, cost };
    const u: Understanding = { steps: [], pseudocode: [], interview: "", ...parsed }; // pseudocode and interview are optional
    return { status: 200, data: gate(u, asked, hints, ui, shown), cost };
  } catch (e) {
    return { status: 502, data: { error: e instanceof Error ? e.message : String(e) }, cost };
  }
}

