import type { InterviewReport } from "./interview";

// Per-Student data stays in this browser only (ADR 0003).
export type SavedProject = { id: string; title: string; description: string; pitch: string; storyScore: number; reports: InterviewReport[] };
export const PROJECTS_KEY = "nischay.projects";

// Bad JSON, a non-array or entries without id/title/pitch never crash the page: they are dropped.
// localStorage itself is read inside the try: merely touching it throws when storage is blocked.
export function loadProjects(store?: Storage): SavedProject[] {
  try {
    const v: any = JSON.parse((store ?? localStorage).getItem(PROJECTS_KEY) ?? "[]");
    if (!Array.isArray(v)) return [];
    return v
      .filter((p) => p && typeof p.id === "string" && typeof p.title === "string" && typeof p.pitch === "string")
      .map((p) => ({
        ...p,
        storyScore: Number.isFinite(p.storyScore) ? p.storyScore : 1,
        reports: Array.isArray(p.reports) ? p.reports.filter((r: any) => r && Number.isFinite(r.overall)) : [],
      }));
  } catch {
    return [];
  }
}

// A full or blocked storage just means the Project isn't remembered; the session keeps going.
export function savePitch(p: { id?: string; title: string; description: string; pitch: string; storyScore: number }, store?: Storage): string {
  const all = loadProjects(store);
  const old = all.find((x) => x.id === p.id);
  // randomUUID exists only in secure contexts; the fallback keeps blocked or plain-http sessions working.
  const id = old ? old.id : (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const next: SavedProject = { id, title: p.title, description: p.description, pitch: p.pitch, storyScore: p.storyScore, reports: old?.reports ?? [] };
  try {
    (store ?? localStorage).setItem(PROJECTS_KEY, JSON.stringify(old ? all.map((x) => (x === old ? next : x)) : [...all, next]));
  } catch {}
  return id;
}

export function addReport(id: string, r: InterviewReport, store?: Storage): void {
  const all = loadProjects(store);
  try {
    (store ?? localStorage).setItem(PROJECTS_KEY, JSON.stringify(all.map((x) => (x.id === id ? { ...x, reports: [...x.reports, r] } : x))));
  } catch {}
}
