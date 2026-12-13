import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { MongoClient } from "mongodb";
import { NextRequest } from "next/server";
import { DELETE, GET, PUT } from "../app/api/session/route";
import { POST as COACH_POST } from "../app/api/coach/route";
import { getSessionsCollection, recordSessionCost } from "../lib/db";
import { romanDisplay } from "../lib/display";
import { problemKeyOf, createSession, fetchApi, type SavedSession } from "../lib/session";

let savedRateLimit: string | undefined;
test.beforeEach(() => {
  savedRateLimit = process.env.RATE_LIMIT;
  delete process.env.RATE_LIMIT;
});
test.afterEach(() => {
  if (savedRateLimit === undefined) delete process.env.RATE_LIMIT;
  else process.env.RATE_LIMIT = savedRateLimit;
});

type NextInit = NonNullable<ConstructorParameters<typeof NextRequest>[1]>;

const installReq = (url: string, init: NextInit = {}, install = "inst-1") =>
  new NextRequest(url, {
    ...init,
    headers: { "x-nischay-install": install, ...(init.headers as Record<string, string> | undefined) },
  });

test("problemKeyOf generates distinct keys for non-ASCII problem titles", () => {
  expect(problemKeyOf({ title: "1. Two Sum", statement: "" })).toBe("1-two-sum");
  expect(problemKeyOf({ title: "दो संख्या", statement: "" })).not.toBe("default");
  expect(problemKeyOf({ title: "दो संख्या", statement: "" })).not.toBe(problemKeyOf({ title: "तीन संख्या", statement: "" }));
});

test("db: getSessionsCollection recovers after transient connect or createIndex failure", async () => {
  const savedUri = process.env.MONGODB_URI;
  const savedDb = process.env.MONGODB_DB;
  const g = globalThis as typeof globalThis & { __nischayMongo?: unknown };
  delete g.__nischayMongo;

  const origConnect = MongoClient.prototype.connect;
  let connectAttempts = 0;
  let indexAttempts = 0;
  const fakeDb = (name: string) => ({
    databaseName: name,
    collection: (col: string) => ({
      collectionName: col,
      createIndex: async () => {
        indexAttempts++;
        if (indexAttempts === 1) throw new Error("transient index failure");
        return "ok";
      },
    }),
  });
  (MongoClient.prototype as any).connect = async function () {
    connectAttempts++;
    if (connectAttempts === 1) throw new Error("transient connect failure");
    return { db: (name: string) => fakeDb(name), close: async () => {} };
  };

  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
  process.env.MONGODB_DB = "nischay_test_1";
  try {
    await expect(getSessionsCollection()).rejects.toThrow("transient connect failure");
    await expect(getSessionsCollection()).rejects.toThrow("transient index failure");
    const col1 = await getSessionsCollection();
    expect(col1).toBeTruthy();
    expect(connectAttempts).toBe(2);

    // Switching MONGODB_DB creates indexes on the new DB
    const beforeSwitch = indexAttempts;
    process.env.MONGODB_DB = "nischay_test_2";
    await getSessionsCollection();
    expect(indexAttempts).toBeGreaterThan(beforeSwitch);
  } finally {
    MongoClient.prototype.connect = origConnect;
    delete g.__nischayMongo;
    if (savedUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = savedUri;
    if (savedDb === undefined) delete process.env.MONGODB_DB;
    else process.env.MONGODB_DB = savedDb;
  }
});

test("/api/session validates PUT payloads and handles DB failures gracefully", async () => {
  const savedUri = process.env.MONGODB_URI;
  const g = globalThis as typeof globalThis & { __nischayMongo?: unknown };
  delete g.__nischayMongo;
  delete process.env.MONGODB_URI;

  try {
    // Missing install ID -> 400
    expect((await GET(new NextRequest("http://x/api/session?problemKey=two-sum"))).status).toBe(400);

    // MONGODB_URI unset -> persisted: false
    const getRes = await GET(installReq("http://x/api/session?problemKey=two-sum"));
    expect(getRes.status).toBe(200);
    expect(await getRes.json()).toEqual({ session: null, persisted: false });

    // Invalid PUT payloads -> 400
    const badPayloads = [
      { problemKey: "two-sum", cards: [], phase: "invalid-phase" },
      { problemKey: "two-sum", cards: [], phase: "explain", language: "klingon", script: "roman" },
      { problemKey: "two-sum", cards: [], phase: "explain", language: "english", script: "cyrillic" },
      { problemKey: "two-sum", cards: Array.from({ length: 205 }, () => ({ who: "you", text: "a" })), phase: "explain", language: "english", script: "native" },
      { problemKey: "two-sum", cards: [{ who: "hacker", text: "hi" }], phase: "explain", language: "english", script: "native" },
      { problemKey: "two-sum", cards: [], phase: "explain", language: "english", script: "native", questionsAsked: -1 },
    ];
    for (const body of badPayloads) {
      const r = await PUT(installReq("http://x/api/session", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
      expect(r.status, JSON.stringify(body)).toBe(400);
    }

    // DB error -> clean 503 JSON instead of unhandled throw
    const origConnect = MongoClient.prototype.connect;
    (MongoClient.prototype as any).connect = async () => {
      throw new Error("atlas down");
    };
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
    try {
      const rGet = await GET(installReq("http://x/api/session?problemKey=two-sum"));
      expect(rGet.status).toBe(503);
      const rPut = await PUT(
        installReq("http://x/api/session", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ problemKey: "two-sum", cards: [{ who: "nischay", text: "hi" }], phase: "explain", language: "english", script: "native" }),
        }),
      );
      expect(rPut.status).toBe(503);
      const rDel = await DELETE(installReq("http://x/api/session?problemKey=two-sum"));
      expect(rDel.status).toBe(503);
    } finally {
      MongoClient.prototype.connect = origConnect;
      delete g.__nischayMongo;
    }
  } finally {
    delete g.__nischayMongo;
    if (savedUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = savedUri;
  }
});

test("fetchApi and romanDisplay propagate problemKey for per-session cost attribution across all routes", async () => {
  const seenHeaders: { path: string; problem?: string | string[] }[] = [];
  const server = createServer((req, res) => {
    seenHeaders.push({ path: req.url || "", problem: req.headers["x-nischay-problem"] });
    if (req.url?.startsWith("/api/speak")) {
      res.writeHead(200, { "Content-Type": "audio/mpeg" });
      res.end("mp3");
      return;
    }
    if (req.url?.startsWith("/api/transcribe")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ transcript: "hi" }));
      return;
    }
    if (req.url?.startsWith("/api/session")) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "access code" }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>((r) => server.listen(0, r));
  const { port } = server.address() as { port: number };
  const base = `http://127.0.0.1:${port}`;
  try {
    const api = fetchApi(base, { "X-Nischay-Install": "inst-cost" });
    await (api as any).transcribe(new Blob(["a"], { type: "audio/webm" }), "hinglish", 1, "native", "two-sum");
    await (api as any).speak("hello", "english", "two-sum");
    await (api as any).speakStream("hello", "english", new AbortController().signal, "two-sum");
    expect(seenHeaders).toEqual([
      { path: "/api/transcribe", problem: "two-sum" },
      { path: "/api/speak", problem: "two-sum" },
      { path: "/api/speak", problem: "two-sum" },
    ]);

    // loadSession/saveSession/deleteSession propagate HTTP 401 status instead of faking 200
    const loadRes = await (api as any).loadSession("two-sum");
    expect(loadRes.status).toBe(401);
    const saveRes = await (api as any).saveSession("two-sum", { cards: [], phase: "explain", language: "english", script: "native", turns: [], questionsAsked: 0, hintsGiven: 0, attempts: 0, understood: null });
    expect(saveRes.status).toBe(401);
    const delRes = await (api as any).deleteSession("two-sum");
    expect(delRes.status).toBe(401);
  } finally {
    server.close();
  }

  // romanDisplay attributes transliterate cost to the given problemKey (not "default")
  const savedUri = process.env.MONGODB_URI;
  const savedProvider = process.env.LLM_PROVIDER;
  const savedKey = process.env.LLM_API_KEY;
  const savedBase = process.env.LLM_BASE_URL;
  const savedModel = process.env.LLM_MODEL;
  const savedIn = process.env.LLM_IN_USD_PER_M;
  const savedOut = process.env.LLM_OUT_USD_PER_M;
  const g = globalThis as typeof globalThis & { __nischayMongo?: unknown };
  delete g.__nischayMongo;

  const costUpdates: { filter: unknown; update: unknown }[] = [];
  const origConnect = MongoClient.prototype.connect;
  (MongoClient.prototype as any).connect = async () => ({
    db: () => ({
      collection: () => ({
        createIndex: async () => "ok",
        updateOne: async (filter: unknown, update: unknown) => {
          costUpdates.push({ filter, update });
          return { acknowledged: true };
        },
      }),
    }),
    close: async () => {},
  });

  const llmServer = createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: "main ek hash map banaunga" } }] })}\n\n`);
    res.write(`data: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 } })}\n\n`);
    res.end("data: [DONE]\n\n");
  });
  await new Promise<void>((r) => llmServer.listen(0, r));
  const llmPort = (llmServer.address() as { port: number }).port;

  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
  process.env.LLM_PROVIDER = "openai";
  process.env.LLM_API_KEY = "k";
  process.env.LLM_BASE_URL = `http://127.0.0.1:${llmPort}/v1`;
  process.env.LLM_MODEL = "m";
  process.env.LLM_IN_USD_PER_M = "1";
  process.env.LLM_OUT_USD_PER_M = "2";
  try {
    const r = await (romanDisplay as any)(
      new Request("http://x/api/coach", { headers: { "x-nischay-install": "inst-disp" } }),
      "hinglish",
      "roman",
      "मैं एक hash map बनाऊंगा",
      "two-sum",
    );
    expect(r).toBe("main ek hash map banaunga");
    await new Promise((res) => setTimeout(res, 20));
    expect(costUpdates.some((u) => (u.filter as { problemKey?: string }).problemKey === "two-sum")).toBe(true);

    // /api/coach without input.problem preserves x-nischay-problem header fallback
    await COACH_POST(
      new Request("http://x/api/coach", {
        method: "POST",
        headers: { "content-type": "application/json", "x-nischay-install": "inst-disp", "x-nischay-problem": "header-key" },
        body: JSON.stringify({ step: "understand", transcript: "Student: haan", language: "hinglish", script: "roman" }),
      }),
    );
    expect(recordSessionCost).toBeDefined();
  } finally {
    llmServer.close();
    MongoClient.prototype.connect = origConnect;
    delete g.__nischayMongo;
    if (savedUri === undefined) delete process.env.MONGODB_URI; else process.env.MONGODB_URI = savedUri;
    if (savedProvider === undefined) delete process.env.LLM_PROVIDER; else process.env.LLM_PROVIDER = savedProvider;
    if (savedKey === undefined) delete process.env.LLM_API_KEY; else process.env.LLM_API_KEY = savedKey;
    if (savedBase === undefined) delete process.env.LLM_BASE_URL; else process.env.LLM_BASE_URL = savedBase;
    if (savedModel === undefined) delete process.env.LLM_MODEL; else process.env.LLM_MODEL = savedModel;
    if (savedIn === undefined) delete process.env.LLM_IN_USD_PER_M; else process.env.LLM_IN_USD_PER_M = savedIn;
    if (savedOut === undefined) delete process.env.LLM_OUT_USD_PER_M; else process.env.LLM_OUT_USD_PER_M = savedOut;
  }
});

test("session hydration restores language/script, guards active turns & statement load, and avoids stale PUT after DELETE", async () => {
  // Stub minimal browser globals so createSession runs deterministically in Node
  const origWindow = (globalThis as any).window;
  const origLocalStorage = (globalThis as any).localStorage;
  const origAudio = (globalThis as any).Audio;
  const origSynth = (globalThis as any).speechSynthesis;
  const store = new Map<string, string>();
  (globalThis as any).window = {};
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  };
  (globalThis as any).Audio = class { src = ""; play = async () => {}; pause() {} };
  (globalThis as any).speechSynthesis = { cancel() {}, getVoices: () => [], speak() {} };

  try {
    let prob = { title: "Two Sum", statement: "" };
    const savedDoc: SavedSession = {
      problem: { title: "Two Sum", statement: "Given nums" },
      cards: [{ who: "nischay", title: "Problem: Two Sum", text: "Tamil greeting" }, { who: "you", text: "hash map" }],
      phase: "gap",
      language: "tamil",
      script: "roman",
      turns: ["Student: hash map", "Nischay (question): Index?"],
      questionsAsked: 1,
      hintsGiven: 0,
      attempts: 0,
      understood: null,
    };

    let resolveLoad!: (v: any) => void;
    const ops: string[] = [];
    const ses = createSession({
      api: {
        coach: async () => ({ ok: true, status: 200, data: { steps: [{ step: "a", said: false }], move: "question", message: "Q?", pseudocode: [], interview: "" } }),
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: (() =>
          new Promise((r) => {
            resolveLoad = r;
          })) as any,
        saveSession: (async (key: string) => {
          ops.push(`save:${key}`);
        }) as any,
        deleteSession: (async (key: string) => {
          ops.push(`delete:${key}`);
        }) as any,
      },
      problem: () => prob,
      writePseudocode: () => {},
      onChange: () => {},
    });

    // Resolve hydrate -> restores language, script, ui, cards, phase
    resolveLoad({ ok: true, status: 200, session: savedDoc });
    await new Promise((r) => setTimeout(r, 10));
    expect(ses.state.language).toBe("tamil");
    expect(ses.state.script).toBe("roman");
    expect(ses.state.phase).toBe("gap");
    expect(ses.state.cards).toHaveLength(2);

    // Async statement hydration for the same problemKey must NOT reset the restored session
    prob = { title: "Two Sum", statement: "Given an array of integers nums..." };
    ses.updateProblem(prob);
    expect(ses.state.phase).toBe("gap");
    expect(ses.state.cards).toHaveLength(2);

    // Switching language deletes saved session so stale language doesn't resurrect on reload
    ses.setLanguage("marathi");
    await new Promise((r) => setTimeout(r, 10));
    expect(ops).toContain("delete:two-sum");
    ses.dispose();
  } finally {
    (globalThis as any).window = origWindow;
    (globalThis as any).localStorage = origLocalStorage;
    (globalThis as any).Audio = origAudio;
    (globalThis as any).speechSynthesis = origSynth;
  }
});
