import { DSA_TERMS } from "./problem";
import { DEFAULT_LANGUAGE, LANGUAGES, isLanguage, type Language } from "./languages";
import { NATIVE, languageRules } from "./prompts";

export type Domain = "engineering";
export type ProblemComplexity = "easy" | "medium" | "hard";
export type InterviewComplexity = "friendly" | "standard" | "strict";

export const DEFAULT_DOMAIN: Domain = "engineering";
export const DEFAULT_PROBLEM_COMPLEXITY: ProblemComplexity = "medium";
export const DEFAULT_INTERVIEW_COMPLEXITY: InterviewComplexity = "standard";

export type AlternativeApproach = {
  name: string;
  intuition: string;
  timeComplexity: string;
  spaceComplexity: string;
  tradeoff: string;
};

const DOMAIN_GUIDANCE: Record<Domain, string> = {
  engineering:
    "Domain: engineering (software engineering coding interviews — focus on algorithms, data structures, invariants, edge cases, and complexity tradeoffs).",
};

const PROBLEM_COMPLEXITY_GUIDANCE: Record<ProblemComplexity, string> = {
  easy: "Problem complexity: easy — keep guidance grounded in foundational checks, clear indexing/empty-input edge cases, and direct reasoning.",
  medium:
    "Problem complexity: medium — focus on core algorithmic patterns, state invariants, boundary cases, and practical time-space tradeoffs.",
  hard: "Problem complexity: hard — focus on deep multi-step invariants, subtle corner cases, tight asymptotic bounds, and avoiding suboptimal traps.",
};

const INTERVIEW_COMPLEXITY_GUIDANCE: Record<InterviewComplexity, string> = {
  friendly: "Interview complexity: friendly — be warm, reassuring, and supportive while offering gentle diagnostic nudges.",
  standard: "Interview complexity: standard — act as a balanced senior mentor with constructive, concise, interview-paced feedback.",
  strict:
    "Interview complexity: strict — hold a rigorous, demanding interviewer bar: stay concise, probe imprecise invariants or suboptimal complexity, and avoid hand-holding.",
};

export const isDomain = (x: unknown): x is Domain => typeof x === "string" && Object.hasOwn(DOMAIN_GUIDANCE, x);
export const isProblemComplexity = (x: unknown): x is ProblemComplexity =>
  typeof x === "string" && Object.hasOwn(PROBLEM_COMPLEXITY_GUIDANCE, x);
export const isInterviewComplexity = (x: unknown): x is InterviewComplexity =>
  typeof x === "string" && Object.hasOwn(INTERVIEW_COMPLEXITY_GUIDANCE, x);

const str = { type: "string" };

export const HELPER_SCHEMAS = {
  codeHint: {
    type: "object",
    properties: {
      // message first so Task 3 can stream spoken sentences while editorHint and targetLine finish
      message: str,
      editorHint: str,
      targetLine: { type: ["integer", "null"] },
    },
    required: ["message", "editorHint", "targetLine"],
    propertyOrdering: ["message", "editorHint", "targetLine"],
  },
  alternatives: {
    type: "object",
    properties: {
      message: str,
      approaches: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: str,
            intuition: str,
            timeComplexity: str,
            spaceComplexity: str,
            tradeoff: str,
          },
          required: ["name", "intuition", "timeComplexity", "spaceComplexity", "tradeoff"],
          propertyOrdering: ["name", "intuition", "timeComplexity", "spaceComplexity", "tradeoff"],
        },
      },
    },
    required: ["message", "approaches"],
    propertyOrdering: ["message", "approaches"],
  },
  explainApproach: {
    type: "object",
    properties: {
      message: str,
      steps: { type: "array", items: str },
    },
    required: ["message", "steps"],
    propertyOrdering: ["message", "steps"],
  },
};

export function helperPersona(opts: {
  problem: { title: string; statement: string };
  language: Language;
  domain?: Domain;
  problemComplexity?: ProblemComplexity;
  interviewComplexity?: InterviewComplexity;
}): string {
  const language: Language = isLanguage(opts.language) ? opts.language : DEFAULT_LANGUAGE;
  const domain: Domain = isDomain(opts.domain) ? opts.domain : DEFAULT_DOMAIN;
  const problemComplexity: ProblemComplexity = isProblemComplexity(opts.problemComplexity)
    ? opts.problemComplexity
    : DEFAULT_PROBLEM_COMPLEXITY;
  const interviewComplexity: InterviewComplexity = isInterviewComplexity(opts.interviewComplexity)
    ? opts.interviewComplexity
    : DEFAULT_INTERVIEW_COMPLEXITY;

  const problemSection = opts.problem.statement
    ? `Problem:\n${opts.problem.title ? `Title: ${opts.problem.title}\n` : ""}${opts.problem.statement}`
    : "Problem: NONE PROVIDED.";

  return `You are Nischay, a coding interview mentor helping an Indian engineering student reason through code and alternative approaches.
${DOMAIN_GUIDANCE[domain]}
${PROBLEM_COMPLEXITY_GUIDANCE[problemComplexity]}
${INTERVIEW_COMPLEXITY_GUIDANCE[interviewComplexity]}
${languageRules(language)}
Never assume the student's gender.
Never write runnable code, syntax snippets, or full implementations anywhere in your reply.

${problemSection}
Useful terms: ${DSA_TERMS.join(", ")}${language === "english" ? "" : `\n\nRemember: "message" is in ${NATIVE[language].script} with English words in Latin letters.`}`;
}

export const helperPrompts = {
  codeHint: (args: { code: string; error: string; pseudocode: string[]; history: string; question: string }) => `Student's current code:
"""${args.code || "(empty)"}"""

Error or test output:
"""${args.error || "(none)"}"""

Agreed pseudocode:
${args.pseudocode.length ? args.pseudocode.map((step, i) => `${i + 1}. ${step}`).join("\n") : "(none)"}

Recent helper conversation:
"""${args.history || "(none)"}"""

Student's question:
"""${args.question || "(none — diagnose the most important bug, invariant gap, or edge case)"}"""

Give conceptual and diagnostic guidance only.
Never output runnable code, syntax fragments, or solution implementations in "message" or "editorHint". Only point out the bug, invariant violation, or missing edge case conceptually.

Return JSON:
- message: 1-2 short spoken sentences in the reply language following the spoken style rules.
- editorHint: a concise single-line conceptual note (no code, no markdown fences, no comment prefixes like //, #, or --, max 160 characters).
- targetLine: the 1-based line number in the student's code to focus on, or null if no single line applies.`,

  alternatives: (args: { code: string; approach: string; language?: Language }) => {
    const langInstruction =
      args.language && args.language !== "english"
        ? `Open "message" with a natural localized equivalent of "Have you thought of any other approaches?" in ${LANGUAGES[args.language].name} (${NATIVE[args.language].script} with English technical terms in Latin letters), followed by 1-2 short spoken sentences.`
        : `Open "message" with "Have you thought of any other approaches?" (localized in your reply language when not English), followed by 1-2 short spoken sentences.`;
    return `Student's current approach:
"""${args.approach || "(none)"}"""

Student's current code:
"""${args.code || "(empty)"}"""

${langInstruction}
Return 2 to 3 distinct alternative approaches with clear intuition, time complexity, space complexity, and tradeoff.
Never output runnable code in "message" or in any field of "approaches".

Return JSON:
- message: spoken opening prompt plus 1-2 short spoken sentences.
- approaches: 2-3 objects, each with { name, intuition, timeComplexity, spaceComplexity, tradeoff }.`;
  },

  explainApproach: (args: {
    approach: AlternativeApproach;
    code: string;
    pseudocode: string[];
    history: string;
    question: string;
  }) => `Selected approach to explain:
Name: ${args.approach.name}
Intuition: ${args.approach.intuition}
Time complexity: ${args.approach.timeComplexity}
Space complexity: ${args.approach.spaceComplexity}
Tradeoff: ${args.approach.tradeoff}

Student's current code:
"""${args.code || "(empty)"}"""

Agreed pseudocode:
${args.pseudocode.length ? args.pseudocode.map((step, i) => `${i + 1}. ${step}`).join("\n") : "(none)"}

Recent helper conversation:
"""${args.history || "(none)"}"""

Student's request:
"""${args.question || args.approach.name}"""

Explain this selected approach clearly step by step so the student understands how it works, its time and space complexity, and how it compares to their current solution.
Never output runnable code, syntax fragments, or solution implementations in "message" or "steps".

Return JSON:
- message: 2-4 short spoken sentences in the reply language following the spoken style rules (say complexity in words like "O of n").
- steps: 3-6 short plain-English walkthrough steps of this approach, no code syntax, no numbering.`,
};

const MAX_EDITOR_HINT_CHARS = 160;

/** Strips markdown fences, newlines, leading comment prefixes, and `Hint:` labels, capping at 160 chars. */
export function sanitizeEditorHint(raw: unknown): string {
  if (typeof raw !== "string") return "";
  let cleaned = raw
    .replace(/```[a-zA-Z0-9_+-]*(?=\s*[\r\n])/g, "")
    .replace(/```/g, "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:\/\/|#+|--)+\s*/, "").trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  for (;;) {
    const next = cleaned.replace(/^(?:(?:\/\/|#+|--)+\s*|hint\s*:\s*)/i, "").trim();
    if (next === cleaned) break;
    cleaned = next;
  }
  return cleaned.slice(0, MAX_EDITOR_HINT_CHARS).trim();
}
