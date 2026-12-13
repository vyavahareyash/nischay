import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { coach } from "../lib/coach";
import { buildReport, readInterview, storyScore } from "../lib/interview";
import { PITCH_STEPS, languageRules, persona } from "../lib/prompts";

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
