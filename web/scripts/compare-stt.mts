// Runs the same audio through Sarvam and Gemini speech-to-text and scores each against the expected words.
// Usage (from web/): npm run compare:stt -- <dir> [--synth]
//   <dir> holds clips named <line id>[.anything].<ext>, e.g. B1.webm, B1.noisy.webm (ids: see LINES).
//   --synth first fills <dir> with every line in Sarvam's voice, plus a copy with background noise.
// Writes <dir>/results.md. Needs SARVAM_API_KEY and GEMINI_API_KEY (npm script reads ../.env).
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as gemini from "../lib/geminiVoice";
import type { Language } from "../lib/languages";
import * as sarvam from "../lib/sarvam";

// From docs/testing/VOICE_TEST.md, plus one line each for B12 (other languages).
const LINES: Record<string, { language: Language; text: string }> = {
  A2: { language: "hinglish", text: "Main ek hash map banaunga, har number ke liye check karunga ki target minus number map mein hai ya nahi." },
  B1: { language: "hinglish", text: "Main ek hash map banaunga. Har number ke liye check karunga ki target minus number map mein hai ya nahi. Agar hai toh dono indexes return kar do, warna current number ko map mein daal do." },
  B3: { language: "english", text: "First, I create a hash map from value to index. Then for each number I check if target minus that number is already in the map. If it is, I return both indexes, otherwise I store the number. This is O of n time and O of n space." },
  B5: { language: "hinglish", text: "Main pehle saare numbers map mein daal dunga, phir har number ke liye dekhunga ki target minus number map mein hai ya nahi." },
  B6: { language: "hinglish", text: "Haan, index alag hona chahiye, toh check karunga ki map wala index current index se alag ho." },
  B7: { language: "hinglish", text: "Do loops lagaunga, har pair ka sum check karunga." },
  B9: { language: "hinglish", text: "Do loops nahi, ek hi loop aur hash map use karunga." },
  M1: { language: "marathi", text: "Mi ek hash map banavto, ani pratyek number sathi target minus number map madhe aahe ka te check karto." },
  T1: { language: "tamil", text: "Naan oru hash map use pannuven, ovvoru number kkum target minus number map la irukka nu check pannuven." },
};

const words = (s: string) =>
  s.toLowerCase().replace(/o\(n\)/g, "o of n").replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);

// Word error rate: word-level edit distance / expected length. Spelling variants ("hai"/"he") count as errors
// for both providers alike, so compare the two columns, not the absolute numbers.
function wer(expected: string, got: string): number {
  const [a, b] = [words(expected), words(got)];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] / a.length;
}
console.assert(wer("a b c d", "a x c") === 0.5, "wer self-check");

const dir = process.argv[2];
const { SARVAM_API_KEY: sk, GEMINI_API_KEY: gk } = process.env;
if (!dir || !sk || !gk) throw new Error("usage: npm run compare:stt -- <dir> [--synth]  (needs SARVAM_API_KEY and GEMINI_API_KEY)");

const toWebm = (file: string) => {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-c:a", "libopus", file.replace(/\.\w+$/, ".webm")]);
  execFileSync("rm", [file]);
};

if (process.argv.includes("--synth")) {
  for (const [id, { language, text }] of Object.entries(LINES)) {
    // Sarvam voice in the line's own language (Bulbul reads Roman-script Hinglish); Gemini voice via its TTS.
    const r = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": sk, "Content-Type": "application/json" },
      body: JSON.stringify({ text, target_language_code: { hinglish: "hi-IN", marathi: "mr-IN", tamil: "ta-IN" }[language as string] ?? "en-IN", model: "bulbul:v4-flash", output_audio_codec: "mp3" }),
    });
    const audio = (await r.json()).audios?.[0];
    if (!audio) {
      console.warn(id, "sarvam voice failed", r.status);
      continue;
    }
    // Only Sarvam's voice: Gemini TTS allows 10 requests a day on the free tier.
    writeFileSync(path.join(dir, `${id}.sarvam-voice.mp3`), Buffer.from(audio, "base64"));
    toWebm(path.join(dir, `${id}.sarvam-voice.mp3`));
    // A noisy copy of the Sarvam-voiced clip, for B11 ("with a fan on")
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(dir, `${id}.sarvam-voice.webm`), "-f", "lavfi", "-i", "anoisesrc=color=pink:amplitude=0.08", "-filter_complex", "amix=inputs=2:duration=first", "-c:a", "libopus", path.join(dir, `${id}.sarvam-voice-noisy.webm`)]);
    console.log("synth", id);
  }
}

const rows: string[] = [];
const totals = { sarvam: [] as number[], gemini: [] as number[] };
for (const file of readdirSync(dir).filter((f) => /\.(webm|wav|mp3|m4a|ogg)$/.test(f)).sort()) {
  const id = file.split(".")[0];
  const line = LINES[id];
  if (!line) continue;
  const ext = file.split(".").pop()!;
  const blob = new Blob([readFileSync(path.join(dir, file))], { type: ext === "m4a" ? "audio/mp4" : ext === "mp3" ? "audio/mpeg" : `audio/${ext}` });
  const run = async (fn: () => Promise<{ status: number; data: any }>) => {
    const t = Date.now();
    const r = await fn();
    return { text: r.status === 200 ? r.data.transcript : `ERROR ${JSON.stringify(r.data)}`, ms: Date.now() - t };
  };
  const s = await run(() => sarvam.transcribe(blob, line.language, sk));
  const g = await run(() => gemini.transcribe(blob, line.language, gk));
  await new Promise((r) => setTimeout(r, 4500)); // Gemini Flash-Lite free tier: 15 requests a minute
  const [sw, gw] = [wer(line.text, s.text), wer(line.text, g.text)];
  totals.sarvam.push(sw);
  totals.gemini.push(gw);
  const cell = (x: string) => x.replace(/\|/g, "\\|").replace(/\n/g, " ");
  rows.push(`| ${file} | ${(sw * 100).toFixed(0)}% · ${s.ms} ms | ${(gw * 100).toFixed(0)}% · ${g.ms} ms | ${cell(s.text)} | ${cell(g.text)} |`);
  console.log(file, "sarvam", (sw * 100).toFixed(0) + "%", "gemini", (gw * 100).toFixed(0) + "%");
}

const avg = (xs: number[]) => ((xs.reduce((a, b) => a + b, 0) / (xs.length || 1)) * 100).toFixed(0) + "%";
const md = `# STT comparison: Sarvam saaras:v4 vs Gemini ${process.env.GEMINI_MODEL || "default"}

Word error rate vs the expected line (lower is better) · time per request. Average WER: **Sarvam ${avg(totals.sarvam)}**, **Gemini ${avg(totals.gemini)}** over ${rows.length} clips.

| Clip | Sarvam | Gemini | Sarvam heard | Gemini heard |
|---|---|---|---|---|
${rows.join("\n")}

Expected lines:

${Object.entries(LINES).map(([id, l]) => `- **${id}** (${l.language}): ${l.text}`).join("\n")}
`;
writeFileSync(path.join(dir, "results.md"), md);
console.log(`\nAverage WER: Sarvam ${avg(totals.sarvam)}, Gemini ${avg(totals.gemini)}. Wrote ${path.join(dir, "results.md")}`);
