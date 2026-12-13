import { NextRequest } from "next/server";
import { getSessionsCollection, type SessionDoc } from "@/lib/db";
import { limited } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const installIdOf = (req: Request) => req.headers.get("x-nischay-install")?.trim() ?? "";

const problemKeyOf = (raw: string | null) => raw?.trim() || "default";

export async function GET(req: NextRequest) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const installId = installIdOf(req);
  if (!installId) return Response.json({ error: "missing install id" }, { status: 400 });

  const col = await getSessionsCollection();
  if (!col) return Response.json({ session: null, persisted: false });

  const problemKey = problemKeyOf(req.nextUrl.searchParams.get("problemKey"));
  const doc = await col.findOne(
    { installId, problemKey },
    { projection: { _id: 0, installId: 0, problemKey: 0, createdAt: 0, updatedAt: 0 } },
  );
  return Response.json({ session: doc ?? null, persisted: true });
}

export async function PUT(req: NextRequest) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const installId = installIdOf(req);
  if (!installId) return Response.json({ error: "missing install id" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const problemKey = typeof body?.problemKey === "string" ? body.problemKey.trim() : "";
  if (!problemKey || !Array.isArray(body?.cards) || typeof body?.phase !== "string") {
    return Response.json({ error: "invalid session payload" }, { status: 400 });
  }

  const col = await getSessionsCollection();
  if (!col) return Response.json({ ok: true, persisted: false });

  const now = new Date();
  const update: Partial<SessionDoc> = {
    cards: body.cards,
    phase: body.phase,
    language: body.language,
    script: body.script,
    turns: Array.isArray(body.turns) ? body.turns : [],
    questionsAsked: typeof body.questionsAsked === "number" ? body.questionsAsked : 0,
    hintsGiven: typeof body.hintsGiven === "number" ? body.hintsGiven : 0,
    attempts: typeof body.attempts === "number" ? body.attempts : 0,
    understood: body.understood ?? null,
    ...(body.problem ? { problem: body.problem } : {}),
    updatedAt: now,
  };

  await col.updateOne(
    { installId, problemKey },
    { $set: update, $setOnInsert: { installId, problemKey, createdAt: now } },
    { upsert: true },
  );
  return Response.json({ ok: true, persisted: true });
}

export async function DELETE(req: NextRequest) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const installId = installIdOf(req);
  if (!installId) return Response.json({ error: "missing install id" }, { status: 400 });

  const col = await getSessionsCollection();
  if (!col) return Response.json({ ok: true, persisted: false });

  const problemKey = problemKeyOf(req.nextUrl.searchParams.get("problemKey"));
  await col.deleteOne({ installId, problemKey });
  return Response.json({ ok: true, persisted: true });
}
