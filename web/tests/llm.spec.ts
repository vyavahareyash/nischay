import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { generate, llmFromEnv, portableSchema, reasoningLlmFromEnv } from "../lib/llm";

// The OpenAI-compatible adapter against a local fake server: no real key, no network, no cost.

test("llmFromEnv: Gemini by default; openai needs key, base URL and model", () => {
  expect(llmFromEnv({})).toBeUndefined();
  expect(llmFromEnv({ GEMINI_API_KEY: "k" })).toMatchObject({ provider: "gemini", apiKey: "k" });
  expect(llmFromEnv({ LLM_PROVIDER: "openai", LLM_API_KEY: "k", LLM_MODEL: "m" })).toBeUndefined();
  expect(llmFromEnv({ LLM_PROVIDER: "openai", LLM_API_KEY: "k", LLM_MODEL: "m", LLM_BASE_URL: "http://x/v1", LLM_IN_USD_PER_M: "1", LLM_OUT_USD_PER_M: "2" })).toEqual({
    provider: "openai", apiKey: "k", model: "m", baseUrl: "http://x/v1", usdPerM: [1, 2],
  });
});

test("portableSchema drops Gemini's propertyOrdering at any depth", () => {
  const s = { type: "object", propertyOrdering: ["a"], properties: { a: { type: "array", items: { type: "object", propertyOrdering: ["b"] } } } };
  expect(JSON.stringify(portableSchema(s))).not.toContain("propertyOrdering");
});

test("generate over an OpenAI-compatible API: sends system, prompt and schema; streams text; prices the usage", async () => {
  let seen: any;
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      seen = { url: req.url, auth: req.headers.authorization, body: JSON.parse(raw) };
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      const send = (o: object) => res.write(`data: ${JSON.stringify(o)}\n\n`);
      send({ choices: [{ delta: { content: '{"a":' } }] });
      send({ choices: [{ delta: { content: "1}" } }] });
      send({ choices: [], usage: { prompt_tokens: 1_000_000, completion_tokens: 1_000_000, total_tokens: 2_000_000 } });
      res.end("data: [DONE]\n\n");
    });
  });
  await new Promise<void>((r) => server.listen(0, r));
  try {
    const { port } = server.address() as { port: number };
    const llm = { provider: "openai" as const, apiKey: "k", model: "m", baseUrl: `http://localhost:${port}/v1`, usdPerM: [1, 2] as [number, number] };
    const parts: string[] = [];
    const r = await generate(llm, { system: "sys", prompt: "hi", schema: { type: "object", propertyOrdering: ["a"] } }, (t) => parts.push(t));
    expect(r.text).toBe('{"a":1}');
    expect(parts).toEqual(['{"a":', '{"a":1}', '{"a":1}']);
    expect(r.cost).toEqual({ provider: "llm", units: 2_000_000, inr: 3 * 85 });
    expect(seen.url).toBe("/v1/chat/completions");
    expect(seen.auth).toBe("Bearer k");
    expect(seen.body.model).toBe("m");
    expect(seen.body.messages).toEqual([{ role: "system", content: "sys" }, { role: "user", content: "hi" }]);
    expect(seen.body.response_format.type).toBe("json_schema");
    expect(JSON.stringify(seen.body.response_format)).not.toContain("propertyOrdering");
  } finally {
    server.close();
  }
});

test("reasoningLlmFromEnv: defaults to gemini-3.8-flash + medium thinkingLevel; llmFromEnv omits thinkingLevel", () => {
  expect(reasoningLlmFromEnv({})).toBeUndefined();
  expect(reasoningLlmFromEnv({ GEMINI_API_KEY: "k" })).toEqual({
    provider: "gemini",
    apiKey: "k",
    model: "gemini-3.8-flash",
    thinkingLevel: "medium",
    usdPerM: [0.75, 3.75],
  });
  expect(
    reasoningLlmFromEnv({ GEMINI_API_KEY: "k", GEMINI_REASONING_MODEL: "gemini-3.8-flash", GEMINI_THINKING_LEVEL: "invalid" }),
  ).toEqual({
    provider: "gemini",
    apiKey: "k",
    model: "gemini-3.8-flash",
    thinkingLevel: "medium",
    usdPerM: [0.75, 3.75],
  });
  expect(reasoningLlmFromEnv({ GEMINI_API_KEY: "k", GEMINI_THINKING_LEVEL: "HIGH" })).toEqual({
    provider: "gemini",
    apiKey: "k",
    model: "gemini-3.8-flash",
    thinkingLevel: "high",
    usdPerM: [0.75, 3.75],
  });
  const openai = reasoningLlmFromEnv({
    LLM_PROVIDER: "openai",
    LLM_API_KEY: "k",
    LLM_BASE_URL: "http://x/v1",
    LLM_MODEL: "m",
    LLM_REASONING_MODEL: "r",
  });
  expect(openai).toEqual({ provider: "openai", apiKey: "k", baseUrl: "http://x/v1", model: "r", usdPerM: [0, 0] });
  expect(openai?.thinkingLevel).toBeUndefined();
  expect(llmFromEnv({ GEMINI_API_KEY: "k" })?.thinkingLevel).toBeUndefined();
});

test("reasoningLlmFromEnv: its prices come from env, separately from the coach model's", () => {
  expect(reasoningLlmFromEnv({ GEMINI_API_KEY: "k", GEMINI_REASONING_IN_USD_PER_M: "1.5", GEMINI_REASONING_OUT_USD_PER_M: "7.5" })?.usdPerM).toEqual([1.5, 7.5]);
  expect(llmFromEnv({ GEMINI_API_KEY: "k" })?.usdPerM).toBeUndefined(); // the coach keeps PRICES' flash-lite rate
  const openai = { LLM_PROVIDER: "openai", LLM_API_KEY: "k", LLM_BASE_URL: "http://x/v1", LLM_MODEL: "m", LLM_IN_USD_PER_M: "0.3", LLM_OUT_USD_PER_M: "2.5" };
  expect(reasoningLlmFromEnv(openai)?.usdPerM).toEqual([0.3, 2.5]); // unset: falls back to the coach's
  expect(reasoningLlmFromEnv({ ...openai, LLM_REASONING_IN_USD_PER_M: "0.75", LLM_REASONING_OUT_USD_PER_M: "3.75" })?.usdPerM).toEqual([0.75, 3.75]);
  expect(llmFromEnv({ ...openai, LLM_REASONING_IN_USD_PER_M: "9" })?.usdPerM).toEqual([0.3, 2.5]);
});
