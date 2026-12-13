import { MongoClient, type Collection, type Db } from "mongodb";
import type { Understanding } from "./coach";
import type { Cost } from "./cost";
import type { Language, Script } from "./languages";
import type { Card, Phase, Problem } from "./session";

export type SessionDoc = {
  installId: string;
  problemKey: string;
  problem?: Problem;
  cards: Card[];
  phase: Phase;
  language: Language;
  script: Script;
  turns: string[];
  questionsAsked: number;
  hintsGiven: number;
  attempts: number;
  understood: Understanding | null;
  codeTurns?: string[];
  acceptedPrompted?: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type RouteCostTotals = { calls: number; units: number; inr: number };

export type SessionCostDoc = {
  installId: string;
  problemKey: string;
  totalInr: number;
  totalTokens: number;
  totalAudioSeconds: number;
  totalTtsChars: number;
  byRoute: Record<string, RouteCostTotals>;
  createdAt: Date;
  updatedAt: Date;
};

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const COST_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 days

type MongoCache = {
  uri?: string;
  client?: Promise<MongoClient>;
  indexedKey?: string;
  indexed?: Promise<void>;
};

const g = globalThis as typeof globalThis & { __nischayMongo?: MongoCache };

function getClient(uri: string): Promise<MongoClient> {
  const cache = (g.__nischayMongo ??= {});
  if (!cache.client || cache.uri !== uri) {
    const prev = cache.client;
    cache.uri = uri;
    cache.indexed = undefined;
    cache.indexedKey = undefined;
    if (prev) prev.then((c) => c.close()).catch(() => {});
    const p = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    })
      .connect()
      .catch((err) => {
        if (cache.client === p) cache.client = undefined;
        throw err;
      });
    cache.client = p;
  }
  return cache.client;
}

async function getDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;
  const dbName = process.env.MONGODB_DB?.trim() || "nischay";
  const client = await getClient(uri);
  const db = client.db(dbName);
  const cache = g.__nischayMongo!;
  const idxKey = `${uri}::${dbName}`;
  if (!cache.indexed || cache.indexedKey !== idxKey) {
    cache.indexedKey = idxKey;
    const idxP = Promise.all([
      db.collection<SessionDoc>("sessions").createIndex({ installId: 1, problemKey: 1 }, { unique: true }),
      db.collection<SessionDoc>("sessions").createIndex({ updatedAt: 1 }, { expireAfterSeconds: SESSION_TTL_SECONDS }),
      db.collection<SessionCostDoc>("session_costs").createIndex({ installId: 1, problemKey: 1 }, { unique: true }),
      db.collection<SessionCostDoc>("session_costs").createIndex({ updatedAt: 1 }, { expireAfterSeconds: COST_TTL_SECONDS }),
    ])
      .then(() => {})
      .catch((err) => {
        if (cache.indexed === idxP) {
          cache.indexed = undefined;
          cache.indexedKey = undefined;
        }
        throw err;
      });
    cache.indexed = idxP;
  }
  await cache.indexed;
  return db;
}

/**
 * Returns the MongoDB `sessions` collection, or `null` when `MONGODB_URI` is unset.
 * Indexes are created once per process so reloads and M0 connection limits stay safe.
 */
export async function getSessionsCollection(): Promise<Collection<SessionDoc> | null> {
  const db = await getDb();
  return db ? db.collection<SessionDoc>("sessions") : null;
}

/**
 * Atomically increments token, audio, character, and INR totals for `(installId, problemKey)`
 * in the `session_costs` collection. No-ops when `MONGODB_URI` is unset.
 */
export async function recordSessionCost(installId: string, problemKey: string, route: string, cost: Cost): Promise<void> {
  if (!installId || !process.env.MONGODB_URI?.trim()) return;
  const db = await getDb();
  if (!db) return;
  const now = new Date();
  const inc: Record<string, number> = {
    totalInr: cost.inr,
    [`byRoute.${route}.calls`]: 1,
    [`byRoute.${route}.units`]: cost.units,
    [`byRoute.${route}.inr`]: cost.inr,
  };
  if (cost.provider === "gemini" || cost.provider === "llm") inc.totalTokens = cost.units;
  else if (route === "transcribe") inc.totalAudioSeconds = cost.units;
  else if (route === "speak") inc.totalTtsChars = cost.units;

  await db.collection<SessionCostDoc>("session_costs").updateOne(
    { installId, problemKey },
    { $inc: inc, $set: { updatedAt: now }, $setOnInsert: { installId, problemKey, createdAt: now } },
    { upsert: true },
  );
}
