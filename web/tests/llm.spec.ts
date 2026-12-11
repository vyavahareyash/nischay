import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { generate, llmFromEnv, portableSchema } from "../lib/llm";

// The OpenAI-compatible adapter against a local fake server: no real key, no network, no cost.

test("llmFromEnv: Gemini by default; openai needs key, base URL and model", () => {
  expect(llmFromEnv({})).toBeUndefined();
  expect(llmFromEnv({ GEMINI_API_KEY: "k" })).toMatchObject({ provider: "gemini", apiKey: "k" });
  expect(llmFromEnv({ LLM_PROVIDER: "openai", LLM_API_KEY: "k", LLM_MODEL: "m" })).toBeUndefined();
  expect(llmFromEnv({ LLM_PROVIDER: "openai", LLM_API_KEY: "k", LLM_MODEL: "m", LLM_BASE_URL: "http://x/v1", LLM_IN_USD_PER_M: "1", LLM_OUT_USD_PER_M: "2" })).toEqual({
    provider: "openai", apiKey: "k", model: "m", baseUrl: "http://x/v1", usdPerM: [1, 2],
  });
});

test(".env.example defaults to Gemini when only GEMINI_API_KEY is supplied", () => {
  const raw = readFileSync(path.resolve(__dirname, "../../.env.example"), "utf8");
  const env: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  expect(llmFromEnv({ ...env, GEMINI_API_KEY: "k" })).toMatchObject({ provider: "gemini", apiKey: "k" });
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
