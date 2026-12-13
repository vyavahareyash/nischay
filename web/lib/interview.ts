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
