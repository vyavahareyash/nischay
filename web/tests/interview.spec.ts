import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { coach } from "../lib/coach";
import { readInterview } from "../lib/interview";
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
