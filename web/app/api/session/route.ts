import { NextRequest } from "next/server";
import type { Move, Understanding } from "@/lib/coach";
import { getSessionsCollection, type SessionDoc } from "@/lib/db";
import { isLanguage, isScript } from "@/lib/languages";
import { normalizeProblemKey } from "@/lib/problem";
import { limited } from "@/lib/rateLimit";
import type { Card, Phase, Problem } from "@/lib/session";

export const dynamic = "force-dynamic";

const PHASES = new Set<Phase>(["explain", "gap", "confirm", "repeat", "done"]);
const CARD_WHOS = new Set<Card["who"]>(["nischay", "you", "error"]);
const MOVES = new Set<Move>(["question", "hint", "restate", "confirmed", "rejected", "share_problem"]);

const MAX_INSTALL_LEN = 128;
const MAX_KEY_LEN = 200;
const MAX_CARDS = 200;
const MAX_TURNS = 200;
const MAX_STEPS = 20;

const installIdOf = (req: Request) => {
  const id = req.headers.get("x-nischay-install")?.trim() ?? "";
  return id.length > 0 && id.length <= MAX_INSTALL_LEN ? id : "";
};

const problemKeyOf = (raw: unknown) => normalizeProblemKey(typeof raw === "string" ? raw : undefined);

const isCount = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 100;

function sanitizeCard(raw: unknown): Card | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const c = raw as Record<string, unknown>;
  if (!CARD_WHOS.has(c.who as Card["who"]) || typeof c.text !== "string" || c.text.length > 4000) return null;
  const out: Card = { who: c.who as Card["who"], text: c.text };
  if (c.title !== undefined) {
    if (typeof c.title !== "string" || c.title.length > 500) return null;
    out.title = c.title;
  }
  if (c.say !== undefined) {
    if (typeof c.say !== "string" || c.say.length > 4000) return null;
    out.say = c.say;
  }
  if (c.english !== undefined) {
    if (typeof c.english !== "boolean") return null;
    out.english = c.english;
  }
  if (c.extra !== undefined) {
    const ex = c.extra as Record<string, unknown> | null;
    if (!ex || typeof ex !== "object" || typeof ex.text !== "string" || ex.text.length > 4000 || ex.english !== true) return null;
    out.extra = { text: ex.text, english: true };
  }
  if (c.steps !== undefined) {
    if (!Array.isArray(c.steps) || c.steps.length > MAX_STEPS || !c.steps.every((s) => typeof s === "string" && s.length <= 500)) return null;
    out.steps = c.steps;
  }
  return out;
}

function sanitizeProblem(raw: unknown): Problem | undefined | null {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== "object" || Array.isArray(raw)) return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.title !== "string" || typeof p.statement !== "string") return null;
  return { title: p.title.slice(0, 200), statement: p.statement.slice(0, 6000) };
}

function sanitizeUnderstood(raw: unknown): Understanding | null | undefined {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const u = raw as Record<string, unknown>;
  if (!MOVES.has(u.move as Move) || typeof u.message !== "string" || typeof u.interview !== "string") return undefined;
  if (!Array.isArray(u.steps) || u.steps.length > MAX_STEPS || !Array.isArray(u.pseudocode) || u.pseudocode.length > MAX_STEPS) return undefined;
  const steps = u.steps.every((s) => s && typeof s === "object" && typeof (s as { step?: unknown }).step === "string" && (s as { step: string }).step.length <= 500 && typeof (s as { said?: unknown }).said === "boolean")
    ? (u.steps as { step: string; said: boolean }[]).map((s) => ({ step: s.step, said: s.said }))
    : null;
  if (!steps || !u.pseudocode.every((s) => typeof s === "string" && s.length <= 500)) return undefined;
  const out: Understanding = {
    steps,
    move: u.move as Move,
    message: u.message.slice(0, 4000),
    pseudocode: u.pseudocode,
    interview: u.interview.slice(0, 4000),
  };
  if (typeof u.display === "string") out.display = u.display.slice(0, 4000);
  return out;
}

function parsePutBody(body: unknown): { problemKey: string; update: Omit<SessionDoc, "installId" | "problemKey" | "createdAt"> } | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const rawKey = typeof b.problemKey === "string" ? b.problemKey.trim() : "";
  if (!rawKey || rawKey.length > MAX_KEY_LEN) return null;
  if (!PHASES.has(b.phase as Phase) || !isLanguage(b.language) || !isScript(b.script)) return null;
  if (!Array.isArray(b.cards) || b.cards.length > MAX_CARDS) return null;
  const cards: Card[] = [];
  for (const item of b.cards) {
    const c = sanitizeCard(item);
    if (!c) return null;
    cards.push(c);
  }
  const turnsRaw = b.turns ?? [];
  if (!Array.isArray(turnsRaw) || turnsRaw.length > MAX_TURNS || !turnsRaw.every((t) => typeof t === "string" && t.length <= 4000)) return null;
  const questionsAsked = b.questionsAsked ?? 0;
  const hintsGiven = b.hintsGiven ?? 0;
  const attempts = b.attempts ?? 0;
  if (!isCount(questionsAsked) || !isCount(hintsGiven) || !isCount(attempts)) return null;
  const problem = sanitizeProblem(b.problem);
  if (problem === null) return null;
  const understood = sanitizeUnderstood(b.understood);
  if (understood === undefined) return null;

  return {
    problemKey: problemKeyOf(rawKey),
    update: {
      cards,
      phase: b.phase as Phase,
      language: b.language,
      script: b.script,
      turns: turnsRaw,
      questionsAsked,
      hintsGiven,
      attempts,
      understood,
      ...(problem && { problem }),
      updatedAt: new Date(),
    },
  };
}

const dbUnavailable = () => Response.json({ error: "session store unavailable" }, { status: 503 });

export async function GET(req: NextRequest) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const installId = installIdOf(req);
  if (!installId) return Response.json({ error: "missing install id" }, { status: 400 });

  try {
    const col = await getSessionsCollection();
    if (!col) return Response.json({ session: null, persisted: false });

    const problemKey = problemKeyOf(req.nextUrl.searchParams.get("problemKey"));
    const doc = await col.findOne(
      { installId, problemKey },
      { projection: { _id: 0, installId: 0, problemKey: 0, createdAt: 0, updatedAt: 0 } },
    );
    return Response.json({ session: doc ?? null, persisted: true });
  } catch (e) {
    console.warn("Session GET failed:", e);
    return dbUnavailable();
  }
}

export async function PUT(req: NextRequest) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const installId = installIdOf(req);
  if (!installId) return Response.json({ error: "missing install id" }, { status: 400 });

  const parsed = parsePutBody(await req.json().catch(() => null));
  if (!parsed) return Response.json({ error: "invalid session payload" }, { status: 400 });

  try {
    const col = await getSessionsCollection();
    if (!col) return Response.json({ ok: true, persisted: false });

    const { problemKey, update } = parsed;
    await col.updateOne(
      { installId, problemKey },
      { $set: update, $setOnInsert: { installId, problemKey, createdAt: update.updatedAt } },
      { upsert: true },
    );
    return Response.json({ ok: true, persisted: true });
  } catch (e) {
    console.warn("Session PUT failed:", e);
    return dbUnavailable();
  }
}

export async function DELETE(req: NextRequest) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const installId = installIdOf(req);
  if (!installId) return Response.json({ error: "missing install id" }, { status: 400 });

  try {
    const col = await getSessionsCollection();
    if (!col) return Response.json({ ok: true, persisted: false });

    const problemKey = problemKeyOf(req.nextUrl.searchParams.get("problemKey"));
    await col.deleteOne({ installId, problemKey });
    return Response.json({ ok: true, persisted: true });
  } catch (e) {
    console.warn("Session DELETE failed:", e);
    return dbUnavailable();
  }
}
