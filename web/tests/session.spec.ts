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

test("problemKeyOf generates distinct keys for non-ASCII problem titles and preserves combining marks", () => {
  expect(problemKeyOf({ title: "1. Two Sum", statement: "" })).toBe("1-two-sum");
  expect(problemKeyOf({ title: "दो संख्या", statement: "" })).toBe("दो-संख्या");
  expect(problemKeyOf({ title: "दो संख्या", statement: "" })).not.toBe(problemKeyOf({ title: "दा संख्या", statement: "" }));
  expect(problemKeyOf({ title: "दो संख्या", statement: "" })).not.toBe(problemKeyOf({ title: "तीन संख्या", statement: "" }));
  expect(problemKeyOf({ title: `${"a".repeat(199)}-tail`, statement: "" }).endsWith("-")).toBe(false);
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

    // Valid PUT -> GET (with internal-field projection) -> DELETE cycle
    const docs = new Map<string, Record<string, unknown>>();
    (MongoClient.prototype as any).connect = async () => ({
      db: () => ({
        collection: () => ({
          createIndex: async () => "ok",
          updateOne: async (filter: { installId: string; problemKey: string }, update: { $set: Record<string, unknown>; $setOnInsert: Record<string, unknown> }) => {
            const k = `${filter.installId}::${filter.problemKey}`;
            const cur = docs.get(k) ?? { _id: "mongo-id", ...update.$setOnInsert };
            docs.set(k, { ...cur, ...update.$set });
            return { acknowledged: true };
          },
          findOne: async (filter: { installId: string; problemKey: string }, opts?: { projection?: Record<string, 0 | 1> }) => {
            const doc = docs.get(`${filter.installId}::${filter.problemKey}`);
            if (!doc) return null;
            if (!opts?.projection) return doc;
            const out: Record<string, unknown> = {};
            for (const [k, v] of Object.entries(doc)) if (opts.projection[k] !== 0) out[k] = v;
            return out;
          },
          deleteOne: async (filter: { installId: string; problemKey: string }) => {
            docs.delete(`${filter.installId}::${filter.problemKey}`);
            return { acknowledged: true };
          },
        }),
      }),
      close: async () => {},
    });
    try {
      const putOk = await PUT(
        installReq("http://x/api/session", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            problemKey: "Two Sum",
            problem: { title: "Two Sum", statement: "Given nums" },
            cards: [{ who: "nischay", text: "hi" }],
            phase: "gap",
            language: "hinglish",
            script: "roman",
            turns: ["Student: hash map"],
            questionsAsked: 1,
            hintsGiven: 0,
            attempts: 0,
            understood: null,
          }),
        }),
      );
      expect(putOk.status).toBe(200);
      expect(await putOk.json()).toEqual({ ok: true, persisted: true });

      const getOk = await GET(installReq("http://x/api/session?problemKey=Two%20Sum"));
      expect(getOk.status).toBe(200);
      const getData = await getOk.json();
      expect(getData.persisted).toBe(true);
      expect(getData.session.phase).toBe("gap");
      expect(getData.session._id).toBeUndefined();
      expect(getData.session.installId).toBeUndefined();
      expect(getData.session.problemKey).toBeUndefined();

      const delOk = await DELETE(installReq("http://x/api/session?problemKey=two-sum"));
      expect(delOk.status).toBe(200);
      expect((await (await GET(installReq("http://x/api/session?problemKey=two-sum"))).json()).session).toBeNull();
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
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const reqBody = Buffer.concat(chunks).toString("utf8");
      const content = reqBody.includes("response_format")
        ? JSON.stringify({
            steps: [{ step: "hash map", said: true }],
            move: "restate",
            message: "मैं समझ गया",
            pseudocode: ["Use a hash map"],
            interview: "Use a hash map to find pairs.",
          })
        : "main ek hash map banaunga";
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`);
      res.write(`data: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 } })}\n\n`);
      res.end("data: [DONE]\n\n");
    });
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

    // /api/coach without input.problem preserves x-nischay-problem header fallback and attributes coach + transliterate costs
    const coachRes = await COACH_POST(
      new Request("http://x/api/coach", {
        method: "POST",
        headers: { "content-type": "application/json", "x-nischay-install": "inst-disp", "x-nischay-problem": "header-key" },
        body: JSON.stringify({
          step: "understand",
          transcript: "Student: Given an integer array and a target, use a hash map to look up complements",
          language: "hinglish",
          script: "roman",
        }),
      }),
    );
    expect(coachRes.status).toBe(200);
    await coachRes.text();
    await new Promise((res) => setTimeout(res, 20));
    expect(costUpdates.some((u) => (u.filter as { problemKey?: string }).problemKey === "header-key" && JSON.stringify(u.update).includes("byRoute.coach"))).toBe(true);
    expect(costUpdates.some((u) => (u.filter as { problemKey?: string }).problemKey === "header-key" && JSON.stringify(u.update).includes("byRoute.transliterate"))).toBe(true);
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

test("session hydration restores language/script/problem, guards active turns & statement load, and avoids stale PUT after DELETE", async () => {
  // Stub minimal browser globals so createSession runs deterministically in Node
  const origWindow = (globalThis as any).window;
  const origLocalStorage = (globalThis as any).localStorage;
  const origAudio = (globalThis as any).Audio;
  const origSynth = (globalThis as any).speechSynthesis;
  const origNavigator = (globalThis as any).navigator;
  const origRecorder = (globalThis as any).MediaRecorder;
  const origAudioContext = (globalThis as any).AudioContext;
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
    let coachProblem: unknown = null;
    let releaseSave!: () => void;
    let blockFirstSave = true;
    const ops: string[] = [];
    const ses = createSession({
      api: {
        coach: async (body: any) => {
          coachProblem = body.problem;
          return { ok: true, status: 200, data: { steps: [{ step: "a", said: false }], move: "hint", message: "H", pseudocode: [], interview: "" } };
        },
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: (() =>
          new Promise((r) => {
            resolveLoad = r;
          })) as any,
        saveSession: (async (key: string) => {
          ops.push(`save:${key}`);
          if (blockFirstSave) {
            blockFirstSave = false;
            await new Promise<void>((r) => {
              releaseSave = r;
            });
          }
          return { ok: true, status: 200 };
        }) as any,
        deleteSession: (async (key: string) => {
          ops.push(`delete:${key}`);
          return { ok: true, status: 200 };
        }) as any,
      },
      problem: () => prob,
      writePseudocode: () => {},
      onChange: () => {},
    });

    // Resolve hydrate -> restores language, script, ui, cards, phase, and problem statement
    resolveLoad({ ok: true, status: 200, session: savedDoc });
    await new Promise((r) => setTimeout(r, 10));
    expect(ses.state.language).toBe("tamil");
    expect(ses.state.script).toBe("roman");
    expect(ses.state.phase).toBe("gap");
    expect(ses.state.cards).toHaveLength(2);

    // Next turn uses restored problem.statement even if DOM problem still has empty statement
    ses.askHint();
    await new Promise((r) => setTimeout(r, 10));
    expect((coachProblem as { statement?: string })?.statement).toBe("Given nums");

    // Async statement hydration for the same problemKey must NOT reset the restored session
    prob = { title: "Two Sum", statement: "Given an array of integers nums..." };
    ses.updateProblem(prob);
    expect(ses.state.phase).toBe("gap");
    expect(ses.state.cards.length).toBeGreaterThanOrEqual(2);

    // Queue another save behind the blocked first save, then call restart() -> stale queued PUT must be skipped and DELETE runs after save #1
    let failDelete = false;
    ses.askHint(); // blocks or starts hint turn? Wait: hint turn queued save #2 if phase was gap
    await new Promise((r) => setTimeout(r, 10));
    ses.restart();
    releaseSave();
    await new Promise((r) => setTimeout(r, 20));
    expect(ops).toEqual(["save:two-sum", "delete:two-sum"]);

    // Switching language deletes saved session so stale language doesn't resurrect on reload
    ses.setLanguage("marathi");
    await new Promise((r) => setTimeout(r, 10));
    expect(ops.filter((o) => o === "delete:two-sum").length).toBeGreaterThanOrEqual(2);
    ses.dispose();

    // Active listening session must ignore a late loadSession resolution
    let lateLoad!: (v: any) => void;
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } },
    });
    (globalThis as any).AudioContext = class {
      state = "running";
      resume = async () => {};
      createAnalyser = () => ({ fftSize: 256, getFloatTimeDomainData() {} });
      createMediaStreamSource = () => ({ connect() {} });
      close() {}
    };
    (globalThis as any).MediaRecorder = class {
      mimeType = "audio/webm";
      ondataavailable: ((e: any) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {}
      stop() {
        this.onstop?.();
      }
    };
    const ses2 = createSession({
      api: {
        coach: async () => ({ ok: true, status: 200, data: {} }),
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: (() =>
          new Promise((r) => {
            lateLoad = r;
          })) as any,
        saveSession: (async () => ({ ok: true, status: 200 })) as any,
        deleteSession: (async () => ({ ok: !failDelete, status: failDelete ? 401 : 200 })) as any,
      },
      problem: () => prob,
      writePseudocode: () => {},
      onChange: () => {},
    });
    ses2.micDown();
    await new Promise((r) => setTimeout(r, 10));
    expect(ses2.state.listening).toBe(true);
    lateLoad({ ok: true, status: 200, session: savedDoc });
    await new Promise((r) => setTimeout(r, 10));
    expect(ses2.state.phase).toBe("explain");
    expect(ses2.state.cards).toHaveLength(1);
    ses2.pause();

    // Failed 401 DELETE on Start over retries DELETE on hydrate() instead of resurrecting deleted session
    failDelete = true;
    let loadedDuringPendingDelete = false;
    const ses3 = createSession({
      api: {
        coach: async () => ({ ok: true, status: 200, data: {} }),
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: (async () => {
          loadedDuringPendingDelete = true;
          return { ok: true, status: 200, session: savedDoc };
        }) as any,
        saveSession: (async () => ({ ok: true, status: 200 })) as any,
        deleteSession: (async () => ({ ok: !failDelete, status: failDelete ? 401 : 200 })) as any,
      },
      problem: () => prob,
      writePseudocode: () => {},
      onChange: () => {},
      autoHydrate: false,
    });
    ses3.restart(); // 401 while pending
    await new Promise((r) => setTimeout(r, 10));
    failDelete = false;
    ses3.hydrate(); // simulates unlock re-auth
    await new Promise((r) => setTimeout(r, 10));
    expect(loadedDuringPendingDelete).toBe(false);
    expect(ses3.state.cards).toHaveLength(1);
    ses2.dispose();
    ses3.dispose();

    // Hydrating "code" (and legacy "done") restores codeTurns, speakable/approaches cards, and acceptedPrompted
    let altCalls = 0;
    let lastHintHistory = "";
    const codeSavedDoc: SavedSession = {
      problem: { title: "Two Sum", statement: "Given nums" },
      cards: [
        { who: "nischay", title: "Problem: Two Sum", text: "Greeting" },
        {
          who: "nischay",
          title: "Other approaches",
          text: "Have you thought of any other approaches?",
          speakable: true,
          approaches: [
            {
              name: "Two pointers",
              intuition: "Sort pairs and use two pointers.",
              timeComplexity: "O(n log n)",
              spaceComplexity: "O(n)",
              tradeoff: "Avoids hashing.",
            },
          ],
        },
      ],
      phase: "done" as any,
      language: "english",
      script: "native",
      turns: ["Student: hash map"],
      questionsAsked: 0,
      hintsGiven: 0,
      attempts: 1,
      understood: {
        steps: [{ step: "hash map", said: true }],
        move: "restate",
        message: "Use a map?",
        pseudocode: ["Create a map"],
        interview: "I use a map.",
      },
      codeTurns: ["Student: why error?", "Nischay (hint): Check index bounds."],
      acceptedPrompted: true,
    } as SavedSession;

    const sesCode = createSession({
      api: {
        coach: async (body: any) => {
          if (body.step === "alternatives") altCalls++;
          if (body.step === "code_hint") lastHintHistory = body.history ?? "";
          return {
            ok: true,
            status: 200,
            data: { message: "Check the loop end.", editorHint: "Check loop bound", targetLine: 2 },
          };
        },
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: async () => ({ ok: true, status: 200, session: codeSavedDoc }),
      },
      problem: () => ({ title: "Two Sum", statement: "Given nums" }),
      writePseudocode: () => {},
      readCodeContext: async () => ({ code: "return []", error: "IndexError", accepted: true }),
      onChange: () => {},
    });
    await new Promise((r) => setTimeout(r, 10));
    expect(sesCode.state.phase).toBe("code");
    expect((sesCode.state.cards[1] as any).speakable).toBe(true);
    expect((sesCode.state.cards[1] as any).approaches).toHaveLength(1);
    await (sesCode as any).notifyCodeOutcome({ accepted: true });
    expect(altCalls).toBe(0); // acceptedPrompted prevented duplicate alternatives prompt after reload
    await (sesCode as any).askCodeHint();
    expect(lastHintHistory).toContain("Student: why error?");
    expect(lastHintHistory).toContain("Nischay (hint): Check index bounds.");
    sesCode.dispose();
  } finally {
    (globalThis as any).window = origWindow;
    (globalThis as any).localStorage = origLocalStorage;
    (globalThis as any).Audio = origAudio;
    (globalThis as any).speechSynthesis = origSynth;
    if (origNavigator === undefined) delete (globalThis as any).navigator;
    else Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNavigator });
    if (origRecorder === undefined) delete (globalThis as any).MediaRecorder;
    else (globalThis as any).MediaRecorder = origRecorder;
    if (origAudioContext === undefined) delete (globalThis as any).AudioContext;
    else (globalThis as any).AudioContext = origAudioContext;
  }
});

test("/api/session persists and validates code phase, approaches, speakable, codeTurns, and acceptedPrompted", async () => {
  const savedUri = process.env.MONGODB_URI;
  const g = globalThis as typeof globalThis & { __nischayMongo?: unknown };
  delete g.__nischayMongo;
  const docs = new Map<string, Record<string, unknown>>();
  const origConnect = MongoClient.prototype.connect;
  (MongoClient.prototype as any).connect = async () => ({
    db: () => ({
      collection: () => ({
        createIndex: async () => "ok",
        updateOne: async (filter: { installId: string; problemKey: string }, update: { $set: Record<string, unknown>; $setOnInsert: Record<string, unknown> }) => {
          const k = `${filter.installId}::${filter.problemKey}`;
          const cur = docs.get(k) ?? { _id: "mongo-id", ...update.$setOnInsert };
          docs.set(k, { ...cur, ...update.$set });
          return { acknowledged: true };
        },
        findOne: async (filter: { installId: string; problemKey: string }, opts?: { projection?: Record<string, 0 | 1> }) => {
          const doc = docs.get(`${filter.installId}::${filter.problemKey}`);
          if (!doc) return null;
          if (!opts?.projection) return doc;
          const out: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(doc)) if (opts.projection[k] !== 0) out[k] = v;
          return out;
        },
      }),
    }),
    close: async () => {},
  });
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
  try {
    // Rejects invalid speakable, approaches, codeTurns, acceptedPrompted
    const bad = [
      { problemKey: "two-sum", cards: [{ who: "nischay", text: "hi", speakable: "yes" }], phase: "code", language: "english", script: "native" },
      { problemKey: "two-sum", cards: [{ who: "nischay", text: "hi", approaches: [{ name: 123 }] }], phase: "code", language: "english", script: "native" },
      { problemKey: "two-sum", cards: [], phase: "code", language: "english", script: "native", codeTurns: [123] },
      { problemKey: "two-sum", cards: [], phase: "code", language: "english", script: "native", acceptedPrompted: "true" },
    ];
    for (const body of bad) {
      const r = await PUT(installReq("http://x/api/session", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
      expect(r.status, JSON.stringify(body)).toBe(400);
    }

    const approach = {
      name: "Sort + Two Pointers",
      intuition: "Sort pairs and scan inwards.",
      timeComplexity: "O(n log n)",
      spaceComplexity: "O(n)",
      tradeoff: "No hash table needed.",
    };
    const putRes = await PUT(
      installReq("http://x/api/session", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          problemKey: "two-sum",
          cards: [{ who: "nischay", title: "Other approaches", text: "Have you thought of any other approaches?", speakable: true, approaches: [approach] }],
          phase: "code",
          language: "english",
          script: "native",
          turns: ["Student: hash map"],
          questionsAsked: 0,
          hintsGiven: 0,
          attempts: 1,
          understood: null,
          codeTurns: ["Student: why bug?", "Nischay (hint): Check bounds."],
          acceptedPrompted: true,
        }),
      }),
    );
    expect(putRes.status).toBe(200);

    const getRes = await GET(installReq("http://x/api/session?problemKey=two-sum"));
    expect(getRes.status).toBe(200);
    const { session } = await getRes.json();
    expect(session.phase).toBe("code");
    expect(session.cards[0].speakable).toBe(true);
    expect(session.cards[0].approaches).toEqual([approach]);
    expect(session.codeTurns).toEqual(["Student: why bug?", "Nischay (hint): Check bounds."]);
    expect(session.acceptedPrompted).toBe(true);

    // Legacy "done" phase stored in DB normalizes to "code" on GET
    docs.set("inst-1::legacy-prob", {
      _id: "legacy-id",
      installId: "inst-1",
      problemKey: "legacy-prob",
      cards: [{ who: "nischay", text: "done" }],
      phase: "done",
      language: "english",
      script: "native",
      turns: [],
      questionsAsked: 0,
      hintsGiven: 0,
      attempts: 1,
      understood: null,
    });
    const legacyGet = await GET(installReq("http://x/api/session?problemKey=legacy-prob"));
    expect(legacyGet.status).toBe(200);
    expect((await legacyGet.json()).session.phase).toBe("code");
  } finally {
    MongoClient.prototype.connect = origConnect;
    delete g.__nischayMongo;
    if (savedUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = savedUri;
  }
});
