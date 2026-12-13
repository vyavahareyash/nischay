import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { coach } from "../lib/coach";
import { buildReport, readInterview, storyScore, type InterviewReport } from "../lib/interview";
import { PITCH_STEPS, languageRules, persona } from "../lib/prompts";
import { addReport, loadProjects, savePitch } from "../lib/projects";
import { setupPage, speak, fakeMic } from "./helpers";
import type { Page } from "@playwright/test";

// A plain-object Storage stand-in: the saved-Projects tests need no browser.
function memStore(init: Record<string, string>): Storage {
  const d: Record<string, string> = { ...init };
  return {
    getItem: (k) => (k in d ? d[k] : null),
    setItem: (k, v) => {
      d[k] = String(v);
    },
    removeItem: (k) => {
      delete d[k];
    },
    clear: () => {
      for (const k of Object.keys(d)) delete d[k];
    },
    key: (i) => Object.keys(d)[i] ?? null,
    get length() {
      return Object.keys(d).length;
    },
  };
}

// A local OpenAI-style SSE server that answers every request with `reply` and keeps the last request body: no key, no cost.
async function cannedLlm(reply: object) {
  const seen: { body?: any } = {};
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      seen.body = JSON.parse(raw);
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: JSON.stringify(reply) } }] })}\n\n`);
      res.end("data: [DONE]\n\n");
    });
  });
  await new Promise<void>((r) => server.listen(0, r));
  const { port } = server.address() as { port: number };
  const llm = { provider: "openai" as const, apiKey: "k", model: "m", baseUrl: `http://localhost:${port}/v1` };
  return { llm, seen, close: () => server.close() };
}

test("role is validated and clamped", () => {
  expect(readInterview({ role: "  ", interviewer: "tough" })).toBeNull();
  expect(readInterview({ role: "SDE", interviewer: "boss" })).toBeNull();
  expect(readInterview({ role: "a\n\nb" + "x".repeat(500), interviewer: "lead" })!.role).toBe(("a b" + "x".repeat(500)).slice(0, 60));
  expect(readInterview({ role: "Backend", interviewer: "friendly" })).toEqual({ role: "Backend", interviewer: "friendly" });
});

test("coach rejects a bad interview request", async () => {
  const noKey = { provider: "gemini", apiKey: "no-key", model: "m" } as const;
  const t = "Student: I built a food app";
  expect((await coach({ step: "understand", mode: "exam", transcript: t }, noKey)).status).toBe(400);
  expect((await coach({ step: "understand", mode: "interview", role: "SDE", interviewer: "boss", transcript: t }, noKey)).status).toBe(400);
  expect((await coach({ step: "understand", mode: "interview", role: "  ", interviewer: "lead", transcript: t }, noKey)).status).toBe(400);
  expect((await coach({ step: "ask", transcript: t }, noKey)).status).toBe(400); // ask is not a step outside interview mode
});

test("interview understand: Pitch persona and checklist, no share_problem, title kept", async () => {
  const reply = { steps: PITCH_STEPS.map((step) => ({ step, said: true })), move: "restate", message: "Tumne campus ke liye food app banaya. Sahi hai?", pseudocode: [], interview: "So, I built a food ordering app for our campus.", title: "Campus Food App" };
  const { llm, seen, close } = await cannedLlm(reply);
  try {
    const r = await coach({ step: "understand", mode: "interview", role: "Backend", interviewer: "tough", language: "hinglish", transcript: "Student: maine ek app banaya" }, llm);
    expect(r.status).toBe(200);
    expect(r.data.title).toBe("Campus Food App");
    const sent = JSON.stringify(seen.body);
    expect(sent).toContain("my_part");
    expect(sent).toContain("Backend");
    expect(sent).not.toContain("NONE FOUND IN WINDOW");
    expect(sent).not.toContain("share_problem");
  } finally { close(); }
});

test("persona output keeps the shared language rules", () => {
  const p = { title: "Two Sum", statement: "Given nums…" };
  expect(persona(p, "hinglish")).toContain(languageRules("hinglish"));
});

test("interview understand: a restate with unsaid Pitch items becomes a question", async () => {
  const reply = { steps: [{ step: "problem", said: true }], move: "restate", message: "Sahi hai?", pseudocode: [], interview: "So, I built an app.", title: "App" };
  const { llm, close } = await cannedLlm(reply);
  try {
    const r = await coach({ step: "understand", mode: "interview", role: "SDE", interviewer: "lead", transcript: "Student: maine ek app banaya" }, llm);
    expect(r.status).toBe(200);
    expect(r.data.move).toBe("question");
    expect(r.data.interview).toBe("");
    expect(r.data.pseudocode).toEqual([]);
    expect(r.data.steps.map((s: { step: string }) => s.step)).toEqual(PITCH_STEPS);
  } finally { close(); }
});

test("interview understand: a restate is never spoken early", async () => {
  const reply = { steps: [{ step: "problem", said: true }], move: "restate", message: "Tumne ek app banaya. Sahi hai?", pseudocode: [], interview: "So, I built an app.", title: "App" };
  const { llm, close } = await cannedLlm(reply);
  try {
    const spoken: string[] = [];
    await coach({ step: "understand", mode: "interview", role: "SDE", interviewer: "lead", transcript: "Student: maine ek app banaya" }, llm, (s) => spoken.push(s));
    expect(spoken).toEqual([]);
  } finally { close(); }
});

test("ask: interviewer system with role and tone, earlier questions sent", async () => {
  const { llm, seen, close } = await cannedLlm({ question: "Why MongoDB over Postgres?" });
  try {
    const r = await coach({ step: "ask", mode: "interview", role: "Backend", interviewer: "tough", transcript: "-", pitch: "So, I built…", drill: [{ question: "What was your part?", content: 2 }] }, llm);
    expect(r).toMatchObject({ status: 200, data: { question: "Why MongoDB over Postgres?" } });
    expect(JSON.stringify(seen.body)).toContain("What was your part?");
  } finally { close(); }
});

test("answer: follow_up allowed once, then the schema only allows answer", async () => {
  const fu = { move: "follow_up", message: "Kaunsa data store kiya?", interview: "", content: { score: 0, strength: "", improve: "" } };
  const one = await cannedLlm(fu);
  try {
    const body = { step: "answer", mode: "interview", role: "SDE", interviewer: "lead", question: "Why MongoDB?", transcript: "Student: pata nahi" };
    expect((await coach({ ...body, follow_ups: 0 }, one.llm)).data.move).toBe("follow_up");
    expect(JSON.stringify(one.seen.body)).toContain("follow_up");
    const capped = await coach({ ...body, follow_ups: 1 }, one.llm);
    expect(capped.status).toBe(502); // the canned model ignored the restricted schema
    expect(JSON.stringify(one.seen.body)).not.toMatch(/"enum":\[[^\]]*follow_up/);
  } finally { one.close(); }
});

test("answer: an empty interview is a 502; a missing content is defaulted and clamped", async () => {
  const body = { step: "answer", mode: "interview", role: "SDE", interviewer: "lead", question: "Why?", transcript: "Student: x", follow_ups: 0 } as const;
  const empty = await cannedLlm({ move: "answer", message: "", interview: " ", content: { score: 3, strength: "", improve: "" } });
  const bare = await cannedLlm({ move: "answer", message: "", interview: "I used Postgres." });
  const big = await cannedLlm({ move: "answer", message: "", interview: "I used Postgres.", content: { score: 9 } });
  try {
    expect((await coach(body, empty.llm)).status).toBe(502);
    expect(await coach(body, bare.llm)).toMatchObject({ status: 200, data: { content: { score: 0, strength: "", improve: "" } } });
    expect((await coach(body, big.llm)).data.content).toEqual({ score: 5, strength: "", improve: "" });
  } finally { empty.close(); bare.close(); big.close(); }
});

test("interview score uses its own prompt; coding score unchanged", async () => {
  const { llm, seen, close } = await cannedLlm({ attempt: true, score: 4, strength: "Clear.", improve: "Say your part first." });
  try {
    await coach({ step: "score", mode: "interview", role: "SDE", interviewer: "lead", transcript: "So I built…", reference: "So, I built…" }, llm);
    expect(JSON.stringify(seen.body)).not.toContain("time complexity");
    await coach({ step: "score", transcript: "So I used a map", reference: "So, a map" }, llm);
    expect(JSON.stringify(seen.body)).toContain("time complexity");
  } finally { close(); }
});

test("buildReport: area scores, overall and workOn", () => {
  const q = (content: number, sayBack: number) => ({ question: "q", content, strength: "", improve: "", sayBack });
  const r = buildReport({ role: "SDE", interviewer: "tough", pitch: "So…", pitchScore: 4, storyScore: 4, questions: [q(2, 4), q(3, 4)], date: "2026-12-13" });
  expect(r).toMatchObject({ story: 4, language: 4, depth: 2.5, overall: 3.5, workOn: "Depth" });
  expect(storyScore(2, 2)).toBe(1);
  expect(storyScore(0, 1)).toBe(4);
});

test("loadProjects tolerates bad storage", () => {
  for (const v of ["{", "42", '{"a":1}', '[{"id":1}]'])
    expect(loadProjects(memStore({ "nischay.projects": v }))).toEqual([]);
  expect(loadProjects(memStore({ "nischay.projects": '[{"id":"a","title":"T","pitch":"P"}]' }))[0].reports).toEqual([]);
});

test("savePitch updates in place and keeps reports; addReport appends", () => {
  const s = memStore({});
  const id = savePitch({ title: "T", description: "d", pitch: "P1", storyScore: 3 }, s);
  addReport(id, { overall: 3 } as InterviewReport, s);
  savePitch({ id, title: "T", description: "d", pitch: "P2", storyScore: 4 }, s);
  expect(loadProjects(s)).toMatchObject([{ id, pitch: "P2", storyScore: 4, reports: [{ overall: 3 }] }]);
});

test("blocked storage never throws out of the saved-Projects functions", () => {
  const blocked = {
    getItem: () => {
      throw new Error("SecurityError");
    },
    setItem: () => {
      throw new Error("SecurityError");
    },
  } as unknown as Storage;
  expect(loadProjects(blocked)).toEqual([]);
  let id = "";
  expect(() => (id = savePitch({ title: "T", description: "d", pitch: "P", storyScore: 3 }, blocked))).not.toThrow();
  expect(id).not.toBe("");
  expect(() => addReport(id, { overall: 3 } as InterviewReport, blocked)).not.toThrow();
});

// ---- the /interview page: /api/coach mocked by step, every body recorded (no key, no cost)
const RESTATE = { steps: [], move: "restate", message: "Tumne campus ke liye food app banaya. Sahi hai?", pseudocode: [], interview: "So, I built a food ordering app for our campus.", title: "Campus Food App" };
const CONFIRMED = { steps: [], move: "confirmed", message: "", pseudocode: [], interview: "" };
const ANSWER = { move: "answer", message: "", interview: "I used Postgres because orders need transactions.", content: { score: 3, strength: "You gave a reason.", improve: "Add a number." } };
const FOLLOW_UP = { move: "follow_up", message: "Kaunsa database use kiya tha?", interview: "", content: { score: 0, strength: "", improve: "" } };
const SCORE = { attempt: true, score: 4, strength: "Clear.", improve: "Say your part first." };

async function mockInterview(page: Page, o: { answers?: object[]; scores?: object[]; askDelay?: { n: number; ms: number }; askFail?: number } = {}) {
  const sent: any[] = [];
  const understand = [RESTATE, CONFIRMED, RESTATE, CONFIRMED]; // a second telling after Retell
  const answers = [...(o.answers ?? [])];
  const scores = [...(o.scores ?? [])];
  let asked = 0;
  await page.route("**/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    sent.push(body);
    if (body.step === "understand") return route.fulfill({ json: understand.shift() ?? CONFIRMED });
    if (body.step === "score") return route.fulfill({ json: scores.shift() ?? SCORE });
    if (body.step === "answer") return route.fulfill({ json: answers.shift() ?? ANSWER });
    const n = ++asked;
    if (o.askDelay?.n === n) await new Promise((r) => setTimeout(r, o.askDelay!.ms));
    if (o.askFail === n) return route.fulfill({ status: 500, json: { error: "boom" } });
    return route.fulfill({ json: { question: `Question ${n}?` } });
  });
  return sent;
}

async function setup(page: Page) {
  await page.goto("/interview");
  await page.getByLabel("Role", { exact: true }).selectOption("Backend");
  await page.getByLabel("Interviewer").selectOption({ label: "Tough" });
  await page.getByRole("button", { name: "Start" }).click();
}

// New project, Story and Pitch say-back: ends with the first Depth question on screen.
async function toFirstQuestion(page: Page) {
  await setup(page);
  await speak(page, "maine ek food app banaya");
  await expect(page.getByText(RESTATE.message)).toBeVisible();
  await speak(page, "haan");
  await expect(page.getByText(RESTATE.interview)).toBeVisible();
  await speak(page, "So I built a food ordering app for our campus");
  await expect(page.getByText("Question 1?")).toBeVisible();
}

async function drillQuestion(page: Page, n: number, say = "I used Postgres because of transactions") {
  await speak(page, `answer ${n}`);
  await expect(page.getByText("Say it like this", { exact: true })).toHaveCount(n);
  await speak(page, say);
  await expect(page.getByText("Score: 4/5")).toHaveCount(n + 1); // the Pitch say-back scored too
}

test.describe("interview page", () => {
  test.beforeEach(async ({ page }) => {
    await setupPage(page);
    await fakeMic(page);
  });

  test("Settings: Hands-free and Script, as on the coding page; a Script change restarts the interview", async ({ page }) => {
    const sent = await mockInterview(page);
    await setup(page);
    await page.getByRole("button", { name: "Settings" }).click();
    const handsFree = page.getByRole("switch", { name: "Hands-free" });
    await handsFree.check();
    expect(await page.evaluate(() => localStorage.getItem("nischay.handsFree"))).toBe("true");
    await handsFree.uncheck(); // hold-to-talk for the turn below

    await page.getByLabel("Script").selectOption("native");
    expect(await page.evaluate(() => localStorage.getItem("nischay.script"))).toBe("native");
    await expect(page.getByLabel("Script")).toHaveValue("native");
    await page.evaluate(() => (document.activeElement as HTMLElement).blur()); // Space in a select doesn't reach the mic
    await speak(page, "maine ek app banaya");
    await expect.poll(() => sent.length).toBeGreaterThan(0);
    expect(sent[0]).toMatchObject({ mode: "interview", role: "Backend", script: "native" });
  });

  test("full interview: Story → Pitch say-back → 4 Depth questions → report", async ({ page }) => {
    const sent = await mockInterview(page);
    await toFirstQuestion(page);
    await expect(page.getByRole("heading", { name: "Tough", exact: true })).toBeVisible();
    for (let n = 1; n <= 4; n++) {
      await drillQuestion(page, n);
      if (n < 4) await expect(page.getByText(`Question ${n + 1}?`)).toBeVisible();
    }
    const report = page.getByRole("region", { name: "Interview Report" });
    await expect(report.getByText(/^Work on:/)).toBeVisible();
    await expect(report.locator(".questions li")).toHaveCount(4);
    await expect(report.getByText(/Story \S+ · Language \S+ · Depth \S+ → Overall/)).toBeVisible();
    for (const b of sent) expect(b).toMatchObject({ mode: "interview", role: "Backend", interviewer: "tough" });
    expect(sent.filter((b) => b.step === "ask").map((b) => b.drill.length)).toEqual([0, 1, 2, 3]);
  });

  test("follow-up once on a non-answer", async ({ page }) => {
    const sent = await mockInterview(page, { answers: [FOLLOW_UP] });
    await toFirstQuestion(page);
    await speak(page, "pata nahi");
    await expect(page.getByText(FOLLOW_UP.message)).toBeVisible();
    await speak(page, "Postgres use kiya");
    await expect(page.getByText("Say it like this", { exact: true })).toBeVisible();
    expect(sent.filter((b) => b.step === "answer").map((b) => b.follow_ups)).toEqual([0, 1]);
  });

  test("a non-attempt during drill is not scored", async ({ page }) => {
    const sent = await mockInterview(page, { scores: [SCORE, { attempt: false, score: 0, strength: "", improve: "" }] });
    await toFirstQuestion(page);
    await speak(page, "my answer");
    await expect(page.getByText("Say it like this", { exact: true })).toBeVisible();
    await speak(page, "okay what next");
    await expect.poll(() => sent.filter((b) => b.step === "score").length).toBe(2);
    await expect(page.getByText("Score: 4/5")).toHaveCount(1); // only the Pitch so far
    await expect(page.getByText(/Score: 0\/5/)).toHaveCount(0);
    await speak(page, "I used Postgres because of transactions");
    await expect(page.getByText("Score: 4/5")).toHaveCount(2);
    await expect(page.getByText("Question 2?")).toBeVisible();
    expect(sent.filter((b) => b.step === "ask")).toHaveLength(2); // not asked again for the non-attempt
    expect(sent.filter((b) => b.step === "answer")).toHaveLength(1);
  });

  test("start over mid-drill clears the drill", async ({ page }) => {
    const sent = await mockInterview(page, { askDelay: { n: 2, ms: 1500 } });
    await toFirstQuestion(page);
    await speak(page, "my answer");
    await expect(page.getByText("Say it like this", { exact: true })).toBeVisible();
    await speak(page, "I used Postgres because of transactions");
    await expect.poll(() => sent.filter((b) => b.step === "ask").length).toBe(2); // the second question is on its way
    await page.getByRole("button", { name: "Start over" }).click();
    await page.waitForTimeout(2000);
    await expect(page.getByText("Question 2?")).toHaveCount(0);
    // the Pitch was already saved, so the new session starts at the Model Explanation: no understand call
    await expect(page.getByText(RESTATE.interview)).toBeVisible();
    const before = sent.length;
    await speak(page, "So I built a food ordering app for our campus");
    await expect.poll(() => sent.length).toBeGreaterThan(before);
    expect(sent[before].step).toBe("score");
    expect(sent.filter((b) => b.step === "understand")).toHaveLength(2);
  });

  test("a failed ask mid-Depth retries on the next utterance, never re-scoring", async ({ page }) => {
    const sent = await mockInterview(page, { askFail: 2 });
    await toFirstQuestion(page);
    await drillQuestion(page, 1);
    await expect(page.getByText(/Coach unavailable/)).toBeVisible();
    const scores = sent.filter((b) => b.step === "score").length;
    await speak(page, "ready");
    await expect(page.getByText("Question 3?")).toBeVisible();
    expect(sent.filter((b) => b.step === "score")).toHaveLength(scores); // the retry is an ask, not a score
    for (let n = 2; n <= 4; n++) {
      await drillQuestion(page, n);
      if (n < 4) await expect(page.getByText(`Question ${n + 2}?`)).toBeVisible();
    }
    const rows = page.getByRole("region", { name: "Interview Report" }).locator(".questions li strong");
    await expect(rows).toHaveCount(4);
    expect(new Set(await rows.allTextContents()).size).toBe(4);
  });

  test("a new interview opens with the project prompt, not the coding greeting", async ({ page }) => {
    await mockInterview(page);
    await setup(page);
    await expect(page.getByText(/Tell me about a project you built/)).toBeVisible();
    await expect(page.getByText(/Explain your approach/)).toHaveCount(0);
  });

  test("Retell runs Story again and updates the same saved Project", async ({ page }) => {
    const sent = await mockInterview(page);
    await setup(page);
    await speak(page, "maine ek food app banaya");
    await expect(page.getByText(RESTATE.message)).toBeVisible();
    await speak(page, "haan");
    await expect(page.getByText(RESTATE.interview)).toBeVisible();
    await page.reload();
    await page.getByLabel("Project").selectOption({ label: "Campus Food App" });
    await page.getByRole("button", { name: "Retell this project" }).click();
    await speak(page, "maine ek food app banaya");
    await expect(page.getByText(RESTATE.message)).toBeVisible();
    await speak(page, "haan");
    await expect(page.getByText(RESTATE.interview)).toBeVisible();
    expect(sent.filter((b) => b.step === "understand")).toHaveLength(4);
    const ids = await page.evaluate(() => JSON.parse(localStorage.getItem("nischay.projects") ?? "[]").map((p: { id: string }) => p.id));
    expect(ids).toHaveLength(1);
  });

  test("pitch is saved at confirmation and survives reload", async ({ page }) => {
    const sent = await mockInterview(page);
    await setup(page);
    await speak(page, "maine ek food app banaya");
    await expect(page.getByText(RESTATE.message)).toBeVisible();
    await speak(page, "haan");
    await expect(page.getByText(RESTATE.interview)).toBeVisible();
    await page.reload();
    const project = page.getByLabel("Project");
    await expect(project.locator("option", { hasText: "Campus Food App" })).toHaveCount(1);
    await project.selectOption({ label: "Campus Food App" });
    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByText(RESTATE.interview)).toBeVisible();
    const before = sent.length;
    await speak(page, "So I built a food ordering app for our campus");
    await expect.poll(() => sent.length).toBeGreaterThan(before);
    expect(sent[before].step).toBe("score");
    expect(sent.filter((b) => b.step === "understand")).toHaveLength(2);
  });
});
