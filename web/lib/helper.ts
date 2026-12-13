import type { Cost } from "./cost";
import { spokenSentences } from "./coach";
import { generate, type Llm } from "./llm";
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "./languages";
import {
  DEFAULT_DOMAIN,
  DEFAULT_INTERVIEW_COMPLEXITY,
  DEFAULT_PROBLEM_COMPLEXITY,
  HELPER_SCHEMAS,
  helperPersona,
  helperPrompts,
  isDomain,
  isInterviewComplexity,
  isProblemComplexity,
  sanitizeEditorHint,
  type AlternativeApproach,
  type Domain,
  type InterviewComplexity,
  type ProblemComplexity,
} from "./helperPrompts";

export { sanitizeEditorHint };

const MAX_CODE_CHARS = 12000;
const MAX_ERROR_CHARS = 3000;
const MAX_HISTORY_CHARS = 4000;
const MAX_QUESTION_CHARS = 1000;
const MAX_APPROACH_CHARS = 4000;
const MAX_PSEUDOCODE_ITEMS = 20;
const MAX_PSEUDOCODE_ITEM_CHARS = 300;
const MAX_APPROACHES = 3;
const MAX_EXPLAIN_STEPS = 6;

// ADR 0004 for the voice: the prompt forbids code in "message", this enforces it. Spoken text never needs these
// (SPOKEN_STYLE bans symbols), so a sentence with one is dropped rather than read aloud.
export const looksLikeCode = (s: string) => /`|[{};]|=>|==|!=|\w\[\w*\]|\b(?:def|elif)\b|\b(?!O\()\w+\(\w*\)/.test(s);
const spokenOnly = (message: string, fallback: string) => {
  const kept = (message.match(/[^.!?。।]+[.!?。।]*/g) ?? []).filter((x) => !looksLikeCode(x)).join("").trim();
  return kept || fallback;
};

function readProblem(p: unknown): { title: string; statement: string } {
  const o = p as { title?: unknown; statement?: unknown } | null;
  const title = typeof o?.title === "string" ? o.title.trim().slice(0, 200) : "";
  const statement = typeof o?.statement === "string" ? o.statement.trim().slice(0, 6000) : "";
  return { title, statement };
}

function parseContext(body: any): {
  problem: { title: string; statement: string };
  language: Language;
  domain: Domain;
  problemComplexity: ProblemComplexity;
  interviewComplexity: InterviewComplexity;
} {
  return {
    problem: readProblem(body?.problem),
    language: isLanguage(body?.language) ? body.language : DEFAULT_LANGUAGE,
    domain: isDomain(body?.domain) ? body.domain : DEFAULT_DOMAIN,
    problemComplexity: isProblemComplexity(body?.problemComplexity) ? body.problemComplexity : DEFAULT_PROBLEM_COMPLEXITY,
    interviewComplexity: isInterviewComplexity(body?.interviewComplexity) ? body.interviewComplexity : DEFAULT_INTERVIEW_COMPLEXITY,
  };
}

function normalizeApproaches(raw: unknown): AlternativeApproach[] {
  if (!Array.isArray(raw)) return [];
  const cap = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item))
    .map((item) => ({
      name: cap(item.name, 120),
      intuition: cap(item.intuition, 500),
      timeComplexity: cap(item.timeComplexity, 80),
      spaceComplexity: cap(item.spaceComplexity, 80),
      tradeoff: cap(item.tradeoff, 400),
    }))
    .filter(
      (a) =>
        a.name.length > 0 &&
        a.intuition.length > 0 &&
        !looksLikeCode(a.name) &&
        !looksLikeCode(a.intuition) &&
        !looksLikeCode(a.tradeoff),
    )
    .slice(0, MAX_APPROACHES);
}

async function runHelperCall<T>(
  llm: Llm,
  req: { system: string; prompt: string; schema: object },
  normalize: (parsed: Record<string, unknown>) => T,
  onSpeak?: (text: string) => void,
): Promise<{ status: number; data: T | { error: string }; cost?: Cost }> {
  let cost: Cost | undefined;
  try {
    let spoken = 0;
    const r = await generate(
      llm,
      req,
      onSpeak
        ? (text) => {
            const said = spokenSentences(text, false) ?? [];
            for (; spoken < said.length; spoken++) if (!looksLikeCode(said[spoken])) onSpeak(said[spoken]);
          }
        : undefined,
    );
    cost = r.cost;
    const parsed = JSON.parse(r.text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("invalid helper response");
    }
    return { status: 200, data: normalize(parsed as Record<string, unknown>), cost };
  } catch (e) {
    return { status: 502, data: { error: e instanceof Error ? e.message : String(e) }, cost };
  }
}

function capStringList(raw: unknown, maxItems: number, maxChars: number): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is string => typeof x === "string")
    .map((s) =>
      s
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^(?:\d+[.)]|[-*•])\s+/, "")
        .trim()
        .slice(0, maxChars),
    )
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizeSelectedApproach(raw: unknown): AlternativeApproach | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const cap = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
  const name = cap(o.name, 120);
  if (!name) return null;
  return {
    name,
    intuition: cap(o.intuition, 500),
    timeComplexity: cap(o.timeComplexity, 80),
    spaceComplexity: cap(o.spaceComplexity, 80),
    tradeoff: cap(o.tradeoff, 400),
  };
}

export async function helperHint(
  body: any,
  llm: Llm,
  onSpeak?: (text: string) => void,
): Promise<{ status: number; data: any; cost?: Cost }> {
  const ctx = parseContext(body);
  // Keep start of code (slice from 0) so 1-based targetLine numbers stay aligned.
  const code = typeof body?.code === "string" ? body.code.slice(0, MAX_CODE_CHARS) : "";
  const error = typeof body?.error === "string" ? body.error.trim().slice(0, MAX_ERROR_CHARS) : "";
  const pseudocode = capStringList(body?.pseudocode, MAX_PSEUDOCODE_ITEMS, MAX_PSEUDOCODE_ITEM_CHARS);
  const history = typeof body?.history === "string" ? body.history.slice(-MAX_HISTORY_CHARS).trim() : "";
  const question = typeof body?.question === "string" ? body.question.trim().slice(0, MAX_QUESTION_CHARS) : "";

  return runHelperCall(
    llm,
    {
      system: helperPersona(ctx),
      prompt: helperPrompts.codeHint({ code, error, pseudocode, history, question }),
      schema: HELPER_SCHEMAS.codeHint,
    },
    (parsed) => {
      const rawMsg = typeof parsed.message === "string" ? parsed.message.trim() : "";
      const targetLine =
        typeof parsed.targetLine === "number" && Number.isInteger(parsed.targetLine) && parsed.targetLine > 0 ? parsed.targetLine : null;
      return {
        message: spokenOnly(rawMsg, "Take a closer look at your logic and trace an edge case step by step."),
        editorHint: sanitizeEditorHint(parsed.editorHint),
        targetLine,
      };
    },
    onSpeak,
  );
}

export async function helperAlternatives(
  body: any,
  llm: Llm,
  onSpeak?: (text: string) => void,
): Promise<{ status: number; data: any; cost?: Cost }> {
  const ctx = parseContext(body);
  const code = typeof body?.code === "string" ? body.code.slice(0, MAX_CODE_CHARS) : "";
  const approach = typeof body?.approach === "string" ? body.approach.trim().slice(0, MAX_APPROACH_CHARS) : "";

  return runHelperCall(
    llm,
    {
      system: helperPersona(ctx),
      prompt: helperPrompts.alternatives({ code, approach, language: ctx.language }),
      schema: HELPER_SCHEMAS.alternatives,
    },
    (parsed) => {
      const rawMsg = typeof parsed.message === "string" ? parsed.message.trim() : "";
      return {
        message: spokenOnly(rawMsg, "Have you thought of any other approaches?"),
        approaches: normalizeApproaches(parsed.approaches),
      };
    },
    onSpeak,
  );
}

export async function helperExplainApproach(
  body: any,
  llm: Llm,
  onSpeak?: (text: string) => void,
): Promise<{ status: number; data: any; cost?: Cost }> {
  const ctx = parseContext(body);
  const approach = normalizeSelectedApproach(body?.selectedApproach);
  if (!approach) return { status: 400, data: { error: "bad request" } };
  const code = typeof body?.code === "string" ? body.code.slice(0, MAX_CODE_CHARS) : "";
  const pseudocode = capStringList(body?.pseudocode, MAX_PSEUDOCODE_ITEMS, MAX_PSEUDOCODE_ITEM_CHARS);
  const history = typeof body?.history === "string" ? body.history.slice(-MAX_HISTORY_CHARS).trim() : "";
  const question = typeof body?.question === "string" ? body.question.trim().slice(0, MAX_QUESTION_CHARS) : "";

  const safeName = spokenOnly(approach.name, "the selected approach");
  const safeFallback = spokenOnly(approach.intuition, `Here is how ${safeName} works.`);

  return runHelperCall(
    llm,
    {
      system: helperPersona(ctx),
      prompt: helperPrompts.explainApproach({ approach, code, pseudocode, history, question }),
      schema: HELPER_SCHEMAS.explainApproach,
    },
    (parsed) => {
      const rawMsg = typeof parsed.message === "string" ? parsed.message.trim() : "";
      const steps = capStringList(parsed.steps, MAX_EXPLAIN_STEPS, MAX_PSEUDOCODE_ITEM_CHARS).filter(
        (s) => !looksLikeCode(s),
      );
      return {
        message: spokenOnly(rawMsg, safeFallback),
        steps,
      };
    },
    onSpeak,
  );
}
