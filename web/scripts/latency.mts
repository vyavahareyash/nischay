// Times Sarvam STT, one Gemini coach turn, Sarvam TTS (full and streamed first byte) and Sarvam-30B chat.
// Usage (from web/): npm run latency -- <dir> [--speakers=a,b]
//   <dir> holds one .m4a/.webm clip of Hinglish speech. Every voice reply is saved there as MP3, the table as latency.md.
//   --speakers: Bulbul voices to try on the Hinglish line (default: the one sarvam.ts uses today).
// Needs SARVAM_API_KEY and GEMINI_API_KEY (npm script reads ../.env). Plan Task 1, issue #20.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DEFAULT_MODEL, coach } from "../lib/coach";
import { persona } from "../lib/prompts";
import * as sarvam from "../lib/sarvam";

const RUNS = 3;
const SPEAKER = "simran_en_customer"; // sarvam.ts speak()
const ENGLISH = "So, first I store each number in a hash map, then for each number I check if target minus it is already there. That's O of n time and O of n space.";
const HINGLISH = "Tumhara approach sahi hai: har number ka complement hash map mein check karo.";
const PROBLEM = {
  title: "Two Sum",
  statement: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
};
const TRANSCRIPT = "Student: main ek hash map banaunga aur complement check karunga";

// A failed run is NaN, so any failure makes the median, and the end-to-end total, NaN rather than a fake number.
const median = (xs: number[]) => {
  if (xs.some(Number.isNaN)) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
console.assert(median([3, 1, 2]) === 2 && median([4, 1, 3, 2]) === 2.5 && Number.isNaN(median([1, NaN, 2])), "median self-check");

const dir = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "";
const { SARVAM_API_KEY: sk, GEMINI_API_KEY: gk } = process.env;
if (!dir || !sk || !gk) throw new Error("usage: npm run latency -- <dir> [--speakers=a,b]  (needs SARVAM_API_KEY and GEMINI_API_KEY)");
const speakers = process.argv.find((a) => a.startsWith("--speakers="))?.split("=")[1].split(",").filter(Boolean) ?? [SPEAKER];

const clip = readdirSync(dir).find((f) => /\.(m4a|webm)$/.test(f));
if (!clip) throw new Error(`no .m4a or .webm clip in ${dir}`);
const ext = clip.split(".").pop()!;
const audio = new Blob([readFileSync(path.join(dir, clip))], { type: ext === "m4a" ? "audio/mp4" : "audio/webm" });

// Runs fn RUNS times; ms is what fn reports (e.g. first byte) or the whole call. Keeps the last result to print.
async function time<T>(fn: () => Promise<{ ms?: number; out: T }>) {
  const ms: number[] = [];
  let out: T | undefined;
  for (let i = 0; i < RUNS; i++) {
    const t = performance.now();
    const r = await fn();
    ms.push(String(r.out).startsWith("ERROR") ? NaN : Math.round(r.ms ?? performance.now() - t));
    out = r.out;
  }
  return { median: median(ms), all: ms, out: out! };
}

const ttsBody = (text: string, code: string, speaker: string) =>
  JSON.stringify({ text, target_language_code: code, model: "bulbul:v4-flash", speaker, output_audio_codec: "mp3" });

async function ttsFull(text: string, code: string, speaker: string, file: string) {
  const r = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": sk!, "Content-Type": "application/json" },
    body: ttsBody(text, code, speaker),
  });
  const d = await r.json().catch(() => ({}));
  const b64 = d.audios?.[0];
  if (b64) writeFileSync(path.join(dir, file), Buffer.from(b64, "base64"));
  return { out: b64 ? "ok" : `ERROR ${r.status} ${JSON.stringify(d).slice(0, 200)}` };
}

// Times the first audio byte; reads the rest so the MP3 can be saved and listened to.
async function ttsStream(text: string, code: string, speaker: string, file: string) {
  const t = performance.now();
  const r = await fetch("https://api.sarvam.ai/text-to-speech/stream", {
    method: "POST",
    headers: { "api-subscription-key": sk!, "Content-Type": "application/json" },
    body: ttsBody(text, code, speaker),
  });
  if (!r.ok || !r.body) return { out: `ERROR ${r.status} ${(await r.text()).slice(0, 200)}` };
  const reader = r.body.getReader();
  const chunks: Uint8Array[] = [];
  let first: number | undefined;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    first ??= performance.now() - t;
    chunks.push(value);
  }
  writeFileSync(path.join(dir, file), Buffer.concat(chunks));
  return { ms: first, out: "ok" };
}

const rows: { item: string; r: { median: number; all: number[]; out: string } }[] = [];
const run = async (item: string, fn: () => Promise<{ ms?: number; out: string }>) => {
  const r = await time(fn);
  rows.push({ item, r });
  console.log(`${item}: median ${r.median} ms (${r.all.join(", ")}) ${r.out.slice(0, 300)}`);
  return r;
};

const stt = await run(`(a) Sarvam STT saaras:v4, ${clip}`, async () => {
  const r = await sarvam.transcribe(audio, "hinglish", sk);
  return { out: r.status === 200 ? `heard: ${r.data.transcript}` : `ERROR ${JSON.stringify(r.data)}` };
});

const body = { step: "understand", transcript: TRANSCRIPT, questions_asked: 0, problem: PROBLEM, language: "hinglish" };
const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
const turn = await run(`(b) Gemini coach turn, ${model}`, async () => {
  await new Promise((ok) => setTimeout(ok, 4500)); // free tier: 15 requests a minute; kept out of the timing
  const t = performance.now();
  const r = await coach(body, { provider: "gemini", apiKey: gk, model });
  return { ms: performance.now() - t, out: r.status === 200 ? JSON.stringify(r.data) : `ERROR ${r.status} ${JSON.stringify(r.data)}` };
});

await run(`(c) Sarvam TTS full, English, en-IN, ${SPEAKER}`, () => ttsFull(ENGLISH, "en-IN", SPEAKER, "c-english-full.mp3"));
for (const s of speakers) await run(`(d) Sarvam TTS full, Hinglish, hi-IN, ${s}`, () => ttsFull(HINGLISH, "hi-IN", s, `d-hinglish-full-${s}.mp3`));
const streamEn = await run(`(e) Sarvam TTS stream first byte, English, en-IN, ${SPEAKER}`, () => ttsStream(ENGLISH, "en-IN", SPEAKER, "e-english-stream.mp3"));
for (const s of speakers) await run(`(e) Sarvam TTS stream first byte, Hinglish, hi-IN, ${s}`, () => ttsStream(HINGLISH, "hi-IN", s, `e-hinglish-stream-${s}.mp3`));

// (f) Sarvam-30B through the OpenAI-compatible chat API, with the coach's own system prompt.
await run("(f) Sarvam-30B chat, same understand prompt", async () => {
  const r = await fetch("https://api.sarvam.ai/v1/chat/completions", {
    method: "POST",
    headers: { "api-subscription-key": sk!, Authorization: `Bearer ${sk}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "sarvam-30b",
      messages: [
        { role: "system", content: persona(PROBLEM, "hinglish") },
        { role: "user", content: TRANSCRIPT },
      ],
    }),
  });
  const d = await r.json().catch(() => ({}));
  return { out: r.ok ? `reply: ${d.choices?.[0]?.message?.content ?? JSON.stringify(d)}` : `ERROR ${r.status} ${JSON.stringify(d).slice(0, 200)}` };
});

// (g) the first { speak } line of the streamed /api/coach (needs `npm run dev`), for the transcript (a) heard.
const base = process.env.LATENCY_BASE || "http://localhost:3000";
const heard = stt.out.startsWith("heard: ") ? stt.out.slice(7) : "";
const coachBody = { step: "understand", transcript: `Student: ${heard || "main ek hash map banaunga aur complement check karunga"}`, language: "hinglish", questions_asked: 0, hints_given: 0, script: "native" };
const first = await run("(g) coach: first { speak } line", async () => {
  await new Promise((ok) => setTimeout(ok, 4500)); // free tier: 15 requests a minute; kept out of the timing
  const t = performance.now();
  const r = await fetch(`${base}/api/coach`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
    body: JSON.stringify(coachBody),
  }).catch((e) => e as Error);
  if (r instanceof Error || !r.body) return { out: `ERROR ${r instanceof Error ? r.message : r.status}` };
  const reader = r.body.getReader();
  let buf = "";
  const dec = new TextDecoder();
  while (!buf.includes("\n")) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
  }
  const ms = performance.now() - t;
  reader.cancel().catch(() => {});
  const speak = (() => { try { return JSON.parse(buf.split("\n")[0]).speak; } catch { return undefined; } })();
  return typeof speak === "string" ? { ms, out: speak } : { out: `ERROR no speak line: ${buf.slice(0, 200)}` };
});

// (h) (a) + (g) + streamed first byte for that line's text, Hands-free, excluding the 1.2 s quiet window.
const speakText = first.out.startsWith("ERROR") ? "" : first.out;
const h = await time(() => (speakText ? ttsStream(speakText, "hi-IN", SPEAKER, "h-speak-stream.mp3") : Promise.resolve({ out: "ERROR no speak text" })));
const hTotal = stt.median + first.median + h.median;
rows.push({ item: "(h) end to end: quiet → first audio byte (Hands-free, excluding the 1.2 s window)", r: { median: hTotal, all: [stt.median, first.median, h.median], out: "(a) + (g) + stream first byte; Runs column = a, g, tts" } });
console.log(`(h) end to end: median ${hTotal} ms (a ${stt.median} + g ${first.median} + tts ${h.median})`);

// Task 6 go/no-go input: STT + coach + Hinglish-or-English TTS first byte (the slower of the two streams).
const firstByte = Math.max(streamEn.median, ...rows.filter((x) => x.item.startsWith("(e)")).map((x) => x.r.median));
const e2e = stt.median + turn.median + firstByte;
const cell = (x: string) => x.replace(/\|/g, "\\|").replace(/\n/g, " ").slice(0, 400);
const md = `# Latency: ${new Date().toISOString().slice(0, 10)}

Median of ${RUNS} runs each. Clip: \`${clip}\`.

| Item | Median | Runs (ms) | Last result |
|---|---|---|---|
${rows.map(({ item, r }) => `| ${item} | ${r.median} ms | ${r.all.join(", ")} | ${cell(r.out)} |`).join("\n")}

**End to end** (a) + (b) + slowest (e) first byte: **${Number.isNaN(e2e) ? "not measured, a call failed (see ERROR rows)" : `${e2e} ms`}**. Task 6 goes only if this is over 2500 ms and the team has time.
`;
writeFileSync(path.join(dir, "latency.md"), md);
console.log(`\nEnd to end: ${e2e} ms. Wrote ${path.join(dir, "latency.md")}. Listen to the d-hinglish-*.mp3 files.`);
