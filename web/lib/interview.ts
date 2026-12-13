// Project interview constants and request validation. No imports from session.ts: prompts.ts imports this side.
export const ROLES = ["SDE", "Frontend", "Backend", "Data/ML"] as const;
export const INTERVIEWERS = { friendly: "Friendly HR", lead: "Technical lead", tough: "Tough" } as const;
export type Interviewer = keyof typeof INTERVIEWERS;
export const MAX_DRILL_QUESTIONS = 4;
export const MAX_FOLLOW_UPS = 1;

// Role is untrusted free text that goes into a prompt: collapse whitespace and cap it.
export function readInterview(body: any): { role: string; interviewer: Interviewer } | null {
  const interviewer = body?.interviewer;
  if (typeof interviewer !== "string" || !Object.hasOwn(INTERVIEWERS, interviewer)) return null;
  const role = typeof body?.role === "string" ? body.role.replace(/\s+/g, " ").trim().slice(0, 60).trim() : "";
  return role ? { role, interviewer: interviewer as Interviewer } : null;
}

export type DrillResult = { question: string; content: number; strength: string; improve: string; sayBack: number };
export type InterviewReport = {
  date: string;
  role: string;
  interviewer: Interviewer;
  pitch: string;
  pitchScore: number;
  questions: DrillResult[];
  story: number;
  language: number;
  depth: number;
  overall: number;
  workOn: "Story" | "Language" | "Depth";
};

export const storyScore = (gaps: number, hints: number) => Math.max(1, 5 - gaps - hints);

const mean = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

export function buildReport(i: { role: string; interviewer: Interviewer; pitch: string; pitchScore: number; questions: DrillResult[]; storyScore: number; date?: string }): InterviewReport {
  const story = round1(i.storyScore);
  const language = round1(mean([i.pitchScore, ...i.questions.map((q) => q.sayBack)]));
  const depth = round1(mean(i.questions.map((q) => q.content)));
  const areas = [["Story", story], ["Language", language], ["Depth", depth]] as const;
  const workOn = areas.reduce((lo, a) => (a[1] < lo[1] ? a : lo))[0]; // reduce keeps the first on a tie
  return { date: i.date ?? new Date().toISOString().slice(0, 10), role: i.role, interviewer: i.interviewer, pitch: i.pitch, pitchScore: i.pitchScore, questions: i.questions, story, language, depth, overall: round1(mean([story, language, depth])), workOn };
}
