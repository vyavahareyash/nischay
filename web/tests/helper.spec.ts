import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { POST as COACH_POST } from "../app/api/coach/route";
import { spokenSentences } from "../lib/coach";
import type { Llm } from "../lib/llm";
import { LANGUAGES, type Language } from "../lib/languages";
import { sanitizeEditorHint, helperHint, helperAlternatives, helperExplainApproach, looksLikeCode } from "../lib/helper";
import {
  DEFAULT_DOMAIN,
  DEFAULT_INTERVIEW_COMPLEXITY,
  DEFAULT_PROBLEM_COMPLEXITY,
  HELPER_SCHEMAS,
  helperPersona,
  helperPrompts,
} from "../lib/helperPrompts";
import { NATIVE, SPOKEN_STYLE } from "../lib/prompts";

type FakeReply =
  | { kind: "json"; body: unknown }
  | { kind: "raw"; text: string }
  | { kind: "error"; status: number; message: string };

async function withFakeLlm(
  reply: FakeReply | ((seen: { url?: string; body: any }) => FakeReply),
  fn: (llm: Llm, requests: Array<{ url?: string; body: any }>) => Promise<void>,
) {
  const requests: Array<{ url?: string; body: any }> = [];
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const seen = { url: req.url, body: JSON.parse(raw) };
      requests.push(seen);
      const r = typeof reply === "function" ? reply(seen) : reply;
      if (r.kind === "error") {
        res.writeHead(r.status, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: { message: r.message } }));
        return;
      }
      const text = r.kind === "json" ? JSON.stringify(r.body) : r.text;
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      const mid = Math.ceil(text.length / 2);
      const send = (o: object) => res.write(`data: ${JSON.stringify(o)}\n\n`);
      send({ choices: [{ delta: { content: text.slice(0, mid) } }] });
      send({ choices: [{ delta: { content: text.slice(mid) } }] });
      send({ choices: [], usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 } });
      res.end("data: [DONE]\n\n");
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address() as { port: number };
    const llm: Llm = {
      provider: "openai",
      apiKey: "test-key",
      model: "fake-reasoning-model",
      baseUrl: `http://127.0.0.1:${port}/v1`,
      usdPerM: [1, 2],
    };
    await fn(llm, requests);
  } finally {
    server.close();
  }
}

test("prompts export SPOKEN_STYLE and NATIVE; HELPER_SCHEMAS order message first", () => {
  expect(SPOKEN_STYLE).toContain('Everything in "message"');
  expect(NATIVE.hinglish.script).toBe("Devanagari script");
  expect((HELPER_SCHEMAS.codeHint as { propertyOrdering: string[] }).propertyOrdering[0]).toBe("message");
  expect((HELPER_SCHEMAS.alternatives as { propertyOrdering: string[] }).propertyOrdering[0]).toBe("message");
});

test("helperPersona includes engineering domain, adapts complexity, and preserves LANGUAGES rules", () => {
  const problem = { title: "Two Sum", statement: "Find two numbers adding to target." };

  const baseline = helperPersona({
    problem,
    language: "english",
    domain: DEFAULT_DOMAIN,
    problemComplexity: DEFAULT_PROBLEM_COMPLEXITY,
    interviewComplexity: DEFAULT_INTERVIEW_COMPLEXITY,
  });
  const hardStrict = helperPersona({
    problem,
    language: "english",
    domain: "engineering",
    problemComplexity: "hard",
    interviewComplexity: "strict",
  });

  expect(baseline.toLowerCase()).toContain("engineering");
  expect(hardStrict.toLowerCase()).toContain("engineering");
  expect(hardStrict).not.toBe(baseline);
  expect(hardStrict.toLowerCase()).toContain("strict");
  expect(hardStrict.toLowerCase()).toContain("hard");

  for (const lang of Object.keys(LANGUAGES) as Language[]) {
    const entry = LANGUAGES[lang];
    const p = helperPersona({ problem, language: lang });
    expect(p).toContain(entry.name);
    if ("you" in entry) {
      expect(p).toContain(`Address the student as "${entry.you[0]}"`);
      expect(p).toContain(entry.you[1]);
    } else {
      expect(p).toContain('Address the student as "you"');
    }
    if ("tone" in entry) {
      expect(p).toContain(entry.tone);
    }
    if (lang !== "english") {
      expect(p).toContain(NATIVE[lang].script);
    }
  }

  expect(helperPrompts.alternatives({ code: "x", approach: "map" })).toContain("Have you thought of any other approaches?");
  expect(helperPrompts.codeHint({ code: "x", error: "", pseudocode: [], history: "", question: "" }).toLowerCase()).toContain("never");
});

test("sanitizeEditorHint strips fences, newlines, leading comment prefixes, and caps at 160 chars", () => {
  expect(sanitizeEditorHint(null)).toBe("");
  expect(sanitizeEditorHint(42)).toBe("");
  expect(sanitizeEditorHint("```python\n# Check loop bounds\n# off by one\n```")).toBe("Check loop bounds off by one");
  expect(sanitizeEditorHint("```ts\n// Avoid mutating input\n```")).toBe("Avoid mutating input");
  expect(sanitizeEditorHint("-- Verify base case\r\n-- before recursing")).toBe("Verify base case before recursing");
  expect(sanitizeEditorHint("```inline```")).toBe("inline");
  expect(sanitizeEditorHint("Hint: Check bounds")).toBe("Check bounds");
  expect(sanitizeEditorHint("# Hint: Check bounds")).toBe("Check bounds");
  expect(sanitizeEditorHint("// hint: // Check bounds")).toBe("Check bounds");
  expect(sanitizeEditorHint("```python\n# Hint: Check loop bounds\n```")).toBe("Check loop bounds");

  const long = "// " + "a".repeat(220);
  const out = sanitizeEditorHint(long);
  expect(out.length).toBe(160);
  expect(out.startsWith("aaaa")).toBe(true);
});

test("helperHint caps inputs, sanitizes editorHint, validates targetLine, and falls back on unknown settings", async () => {
  const bigCode = "C".repeat(15000);
  const bigError = "E".repeat(4000);
  const bigHistory = "OLD_START_" + "H".repeat(4500) + "_RECENT_TAIL";
  const bigPseudocode = Array.from({ length: 30 }, (_, i) => `step-${i}-` + "P".repeat(400));

  await withFakeLlm(
    {
      kind: "json",
      body: {
        message: "Check your loop boundary before accessing the next element.",
        editorHint: "```js\n// Check index <= length - 1\n```",
        targetLine: 7,
      },
    },
    async (llm, requests) => {
      const r = await helperHint(
        {
          problem: { title: "Two Sum", statement: "Return indices." },
          language: "unknown-lang",
          domain: "medicine",
          problemComplexity: "extreme",
          interviewComplexity: "brutal",
          code: bigCode,
          error: bigError,
          pseudocode: bigPseudocode,
          history: bigHistory,
          question: "Why does it fail?",
        },
        llm,
      );

      expect(r.status).toBe(200);
      expect(r.data).toEqual({
        message: "Check your loop boundary before accessing the next element.",
        editorHint: "Check index <= length - 1",
        targetLine: 7,
      });
      expect(r.cost).toEqual({ provider: "llm", units: 150, inr: expect.any(Number) });

      const sysMsg = requests[0].body.messages[0].content as string;
      const userMsg = requests[0].body.messages[1].content as string;
      expect(sysMsg.toLowerCase()).toContain("engineering");
      expect(sysMsg).toContain(LANGUAGES.english.name);
      expect(userMsg).toContain("C".repeat(12000));
      expect(userMsg).not.toContain("C".repeat(12001));
      expect(userMsg).toContain("E".repeat(3000));
      expect(userMsg).not.toContain("E".repeat(3001));
      expect(userMsg).toContain("_RECENT_TAIL");
      expect(userMsg).not.toContain("OLD_START_");
      expect(userMsg).not.toContain("step-25-");
    },
  );

  for (const badLine of [0, -2, 2.5, "7", undefined, null]) {
    await withFakeLlm(
      {
        kind: "json",
        body: { message: "Check the base case.", editorHint: "Check base case", targetLine: badLine },
      },
      async (llm) => {
        const r = await helperHint({ code: "def f(): pass" }, llm);
        expect(r.status).toBe(200);
        expect(r.data.targetLine).toBeNull();
      },
    );
  }
});

test("helperHint returns 502 with cost on invalid JSON and provider errors", async () => {
  await withFakeLlm({ kind: "raw", text: "not valid json {" }, async (llm) => {
    const r = await helperHint({ code: "x = 1" }, llm);
    expect(r.status).toBe(502);
    expect(typeof r.data.error).toBe("string");
    expect(r.cost).toEqual({ provider: "llm", units: 150, inr: expect.any(Number) });
  });

  await withFakeLlm({ kind: "error", status: 500, message: "upstream failure" }, async (llm) => {
    const r = await helperHint({ code: "x = 1" }, llm);
    expect(r.status).toBe(502);
    expect(typeof r.data.error).toBe("string");
    expect(r.cost).toBeUndefined();
  });
});

test("helperAlternatives caps approaches to 3 normalized entries and guarantees non-empty message", async () => {
  await withFakeLlm(
    {
      kind: "json",
      body: {
        message: "   ",
        approaches: [
          { name: "  Hash Map ", intuition: "Store seen values.", timeComplexity: "O(n)", spaceComplexity: "O(n)", tradeoff: "Extra memory for linear speed." },
          { name: "Two Pointers", intuition: "Sort and scan.", timeComplexity: "O(n log n)", spaceComplexity: "O(1)", tradeoff: "Needs index tracking." },
          { name: "Invalid", intuition: "" },
          { name: "Brute Force", intuition: "Check all pairs.", timeComplexity: "O(n^2)", spaceComplexity: "O(1)", tradeoff: "Simple but slow." },
          { name: "Fourth", intuition: "Should be dropped.", timeComplexity: "O(n)", spaceComplexity: "O(n)", tradeoff: "Dropped." },
        ],
      },
    },
    async (llm) => {
      const r = await helperAlternatives({ code: "def twoSum(): pass", approach: "nested loops", language: "hinglish" }, llm);
      expect(r.status).toBe(200);
      expect(typeof r.data.message).toBe("string");
      expect(r.data.message.trim().length).toBeGreaterThan(0);
      expect(r.data.approaches).toHaveLength(3);
      expect(r.data.approaches.map((a: { name: string }) => a.name)).toEqual(["Hash Map", "Two Pointers", "Brute Force"]);
    },
  );

  await withFakeLlm({ kind: "raw", text: "{broken" }, async (llm) => {
    const r = await helperAlternatives({ code: "x = 1", approach: "greedy" }, llm);
    expect(r.status).toBe(502);
    expect(typeof r.data.error).toBe("string");
    expect(r.cost).toEqual({ provider: "llm", units: 150, inr: expect.any(Number) });
  });
});

async function withEnv(vars: Record<string, string | undefined>, fn: () => Promise<void>) {
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(vars)) {
    saved[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    await fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("spokenSentences extracts message sentences directly when requireMove is false", () => {
  expect(spokenSentences('{"message":"First check bounds. ', false)).toEqual(["First check bounds."]);
  expect(spokenSentences('{"message":"First check bounds. Then trace."}', false)).toEqual([
    "First check bounds.",
    "Then trace.",
  ]);
  expect(spokenSentences('{"message":"First check bounds. ')).toBeUndefined();
});

test("/api/coach POST routes code_hint and alternatives via LLM_REASONING_MODEL as JSON and NDJSON stream", async () => {
  const hintReply = {
    message: "First check bounds. Then trace the loop.",
    editorHint: "Check index < nums.length",
    targetLine: 3,
  };
  const altReply = {
    message: "Think about trading space for time. Would a lookup help?",
    approaches: [
      {
        name: "Hash Map",
        intuition: "Store seen values and look up complement.",
        timeComplexity: "O(n)",
        spaceComplexity: "O(n)",
        tradeoff: "Uses extra memory for linear time.",
      },
    ],
  };

  await withFakeLlm(
    (seen) => {
      const userPrompt = String(seen.body?.messages?.[1]?.content ?? "");
      if (userPrompt.includes("alternative approaches")) return { kind: "json", body: altReply };
      return { kind: "json", body: hintReply };
    },
    async (llm, requests) => {
      await withEnv(
        {
          RATE_LIMIT: undefined,
          LLM_PROVIDER: "openai",
          LLM_API_KEY: llm.apiKey,
          LLM_BASE_URL: llm.baseUrl,
          LLM_MODEL: "fake-fast-model",
          LLM_REASONING_MODEL: "fake-reasoning-model",
        },
        async () => {
          const makeReq = (body: object, accept?: string) =>
            new Request("http://localhost/api/coach", {
              method: "POST",
              headers: {
                "content-type": "application/json",
                ...(accept ? { accept } : {}),
              },
              body: JSON.stringify(body),
            });

          const hintRes = await COACH_POST(
            makeReq({
              step: "code_hint",
              problem: { title: "Two Sum", statement: "Return indices." },
              language: "english",
              code: "for (let i = 0; i <= nums.length; i++) {}",
            }),
          );
          expect(hintRes.status).toBe(200);
          expect(await hintRes.json()).toEqual(hintReply);

          const altRes = await COACH_POST(
            makeReq({
              step: "alternatives",
              problem: { title: "Two Sum", statement: "Return indices." },
              language: "english",
              code: "function twoSum() {}",
              approach: "nested loops",
            }),
          );
          expect(altRes.status).toBe(200);
          expect(await altRes.json()).toEqual(altReply);

          const hintStreamRes = await COACH_POST(
            makeReq(
              {
                step: "code_hint",
                problem: { title: "Two Sum", statement: "Return indices." },
                language: "english",
                code: "for (let i = 0; i <= nums.length; i++) {}",
              },
              "application/x-ndjson",
            ),
          );
          expect(hintStreamRes.status).toBe(200);
          expect(hintStreamRes.headers.get("content-type")).toContain("application/x-ndjson");
          const hintLines = (await hintStreamRes.text())
            .trim()
            .split("\n")
            .map((line) => JSON.parse(line));
          expect(hintLines.slice(0, -1)).toEqual([
            { speak: "First check bounds." },
            { speak: "Then trace the loop." },
          ]);
          expect(hintLines.at(-1)).toEqual(hintReply);

          const altStreamRes = await COACH_POST(
            makeReq(
              {
                step: "alternatives",
                problem: { title: "Two Sum", statement: "Return indices." },
                language: "english",
                code: "function twoSum() {}",
                approach: "nested loops",
              },
              "application/x-ndjson",
            ),
          );
          expect(altStreamRes.status).toBe(200);
          expect(altStreamRes.headers.get("content-type")).toContain("application/x-ndjson");
          const altLines = (await altStreamRes.text())
            .trim()
            .split("\n")
            .map((line) => JSON.parse(line));
          expect(altLines.slice(0, -1)).toEqual([
            { speak: "Think about trading space for time." },
            { speak: "Would a lookup help?" },
          ]);
          expect(altLines.at(-1)).toEqual(altReply);

          expect(requests).toHaveLength(4);
          for (const r of requests) {
            expect(r.body.model).toBe("fake-reasoning-model");
          }
        },
      );
    },
  );
});

test("/api/coach POST returns 503 for code_hint and alternatives when keys are unset", async () => {
  await withEnv(
    {
      RATE_LIMIT: undefined,
      GEMINI_API_KEY: undefined,
      LLM_PROVIDER: undefined,
      LLM_API_KEY: undefined,
      LLM_BASE_URL: undefined,
      LLM_MODEL: undefined,
      LLM_REASONING_MODEL: undefined,
    },
    async () => {
      for (const step of ["code_hint", "alternatives", "explain_approach"]) {
        const res = await COACH_POST(
          new Request("http://localhost/api/coach", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              step,
              code: "x = 1",
              selectedApproach: { name: "Two Pointers", intuition: "Scan.", timeComplexity: "O(n)", spaceComplexity: "O(1)", tradeoff: "None." },
            }),
          }),
        );
        expect(res.status).toBe(503);
        const body = await res.json();
        expect(typeof body.error).toBe("string");
      }
    },
  );
});

test("/api/coach POST returns 400 when step=explain_approach lacks selectedApproach", async () => {
  await withFakeLlm({ kind: "json", body: { message: "x", steps: [] } }, async (llm) => {
    await withEnv(
      {
        RATE_LIMIT: undefined,
        GEMINI_API_KEY: undefined,
        LLM_PROVIDER: "openai",
        LLM_API_KEY: "test-key",
        LLM_BASE_URL: llm.baseUrl,
        LLM_MODEL: "fake-fast-model",
        LLM_REASONING_MODEL: "fake-reasoning-model",
      },
      async () => {
        const res = await COACH_POST(
          new Request("http://localhost/api/coach", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ step: "explain_approach", code: "x = 1" }),
          }),
        );
        expect(res.status).toBe(400);
      },
    );
  });
});

test("looksLikeCode flags code, not spoken hints", () => {
  for (const c of [
    "Write `seen[x] = i`.",
    "Add if (i == j) first.",
    "Use def helper.",
    "Call check(arr) here.",
    "Call map.put(x, i) now.",
    "Use range(0, n) here.",
    "nums[i] is wrong.",
  ])
    expect(looksLikeCode(c), c).toBe(true);
  for (const t of [
    "You return too early.",
    "Your function misses the empty case.",
    "This runs in O(n) time.",
    "Runs in O(log(n)) and O(n log(n)) time.",
    "पहले hash map check करो.",
  ])
    expect(looksLikeCode(t), t).toBe(false);
});

test("helperHint drops code sentences from the spoken message, keeping the rest", async () => {
  await withFakeLlm({ kind: "json", body: { message: "Your loop stops early. Write `for i in range(n)`.", editorHint: "Check the bound", targetLine: 1 } }, async (llm) => {
    const r = await helperHint({ code: "x" }, llm);
    expect(r.data.message).toBe("Your loop stops early.");
  });
  await withFakeLlm({ kind: "json", body: { message: "Use `x == y`;", editorHint: "", targetLine: null } }, async (llm) => {
    const r = await helperHint({ code: "x" }, llm);
    expect(r.data.message).toBe("Take a closer look at your logic and trace an edge case step by step.");
  });
});

test("HELPER_SCHEMAS.explainApproach orders message first and helperExplainApproach normalizes walkthrough steps", async () => {
  expect((HELPER_SCHEMAS.explainApproach as { propertyOrdering: string[] }).propertyOrdering[0]).toBe("message");
  const prompt = helperPrompts.explainApproach({
    approach: {
      name: "Sort + Two Pointers",
      intuition: "Sort pairs and scan inward.",
      timeComplexity: "O(n log n)",
      spaceComplexity: "O(n)",
      tradeoff: "No hash collisions.",
    },
    code: "class Solution:\n    pass",
    pseudocode: ["Keep a map"],
    history: "",
    question: "explain approach 1",
  });
  expect(prompt).toContain("Sort + Two Pointers");
  expect(prompt).toContain("Never output runnable code");

  await withFakeLlm(
    {
      kind: "json",
      body: {
        message: "First keep each value with its index, then sort and move two pointers inward. Use `nums.sort()`.",
        steps: [
          "  Pair each number with its original index  ",
          "Sort the pairs by value",
          "Move left and right pointers toward each other",
          "4",
          "5",
          "6",
          "7 extra clipped",
        ],
      },
    },
    async (llm) => {
      const r = await helperExplainApproach(
        {
          selectedApproach: {
            name: "Sort + Two Pointers",
            intuition: "Sort pairs and scan inward.",
            timeComplexity: "O(n log n)",
            spaceComplexity: "O(n)",
            tradeoff: "No hash collisions.",
          },
          code: "x = 1",
          question: "1",
        },
        llm,
      );
      expect(r.status).toBe(200);
      expect(r.data.message).toBe("First keep each value with its index, then sort and move two pointers inward.");
      expect(r.data.steps).toHaveLength(6);
      expect(r.data.steps[0]).toBe("Pair each number with its original index");
    },
  );
});

test("helperExplainApproach and helperAlternatives enforce ADR 0004 on steps/approaches and validate selectedApproach", async () => {
  await withFakeLlm(
    {
      kind: "json",
      body: {
        message: "Use `x = 1`;",
        steps: [
          "1. Keep value and index together",
          "2. Sort with `nums.sort()`",
          "3. Call map.put(x, i) here",
          "4. Move left and right pointers inward",
        ],
      },
    },
    async (llm) => {
      const missing = await helperExplainApproach({ code: "x = 1" }, llm);
      expect(missing.status).toBe(400);

      const r = await helperExplainApproach(
        {
          selectedApproach: {
            name: "Sort + Two Pointers",
            intuition: "Use `nums.sort()` and `arr[i]`.",
            timeComplexity: "O(n log n)",
            spaceComplexity: "O(n)",
            tradeoff: "No hash.",
          },
          code: "x = 1",
        },
        llm,
      );
      expect(r.status).toBe(200);
      expect(looksLikeCode(r.data.message)).toBe(false);
      expect(r.data.steps).toEqual([
        "Keep value and index together",
        "Move left and right pointers inward",
      ]);
    },
  );

  await withFakeLlm(
    {
      kind: "json",
      body: {
        message: "Have you thought of any other approaches?",
        approaches: [
          {
            name: "1. Sort + Two Pointers",
            intuition: "Sort pairs in O(n log(n)) time.",
            timeComplexity: "O(n log(n))",
            spaceComplexity: "O(n)",
            tradeoff: "Avoids hashing.",
          },
          {
            name: "Code Leak",
            intuition: "Run `for i in range(n):` and return `nums[i]`.",
            timeComplexity: "O(n)",
            spaceComplexity: "O(1)",
            tradeoff: "Simple.",
          },
        ],
      },
    },
    async (llm) => {
      const r = await helperAlternatives({ code: "x = 1", approach: "map" }, llm);
      expect(r.status).toBe(200);
      expect(r.data.approaches.map((a: { name: string }) => a.name)).toEqual(["Sort + Two Pointers"]);
    },
  );
});

test("/api/coach POST handles step=explain_approach with reasoning LLM and NDJSON streaming", async () => {
  const reply = {
    message: "Pair each number with its index first. Then scan inward from both ends.",
    steps: ["Pair value and index", "Sort pairs", "Scan with two pointers"],
  };
  await withFakeLlm(
    () => ({ kind: "json", body: reply }),
    async (llm, requests) => {
      await withEnv(
        {
          RATE_LIMIT: undefined,
          GEMINI_API_KEY: undefined,
          LLM_PROVIDER: "openai",
          LLM_API_KEY: "test-key",
          LLM_BASE_URL: llm.baseUrl,
          LLM_MODEL: "fake-fast-model",
          LLM_REASONING_MODEL: "fake-reasoning-model",
        },
        async () => {
          const res = await COACH_POST(
            new Request("http://localhost/api/coach", {
              method: "POST",
              headers: { "content-type": "application/json", accept: "application/x-ndjson" },
              body: JSON.stringify({
                step: "explain_approach",
                selectedApproach: {
                  name: "Sort + Two Pointers",
                  intuition: "Sort pairs.",
                  timeComplexity: "O(n log n)",
                  spaceComplexity: "O(n)",
                  tradeoff: "No hash table.",
                },
                code: "x = 1",
                question: "explain 1",
              }),
            }),
          );
          expect(res.status).toBe(200);
          expect(res.headers.get("content-type")).toContain("application/x-ndjson");
          const lines = (await res.text())
            .trim()
            .split("\n")
            .map((l) => JSON.parse(l));
          expect(lines.slice(0, -1)).toEqual([
            { speak: "Pair each number with its index first." },
            { speak: "Then scan inward from both ends." },
          ]);
          expect(lines.at(-1)).toEqual(reply);
          expect(requests[0].body.model).toBe("fake-reasoning-model");
        },
      );
    },
  );
});
