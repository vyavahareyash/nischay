// The coaching session (phases, mic, transcription, voice), framework-free so the web page and the
// Chrome extension share it. Each host supplies only an Api, where the Problem comes from, and how
// Pseudocode reaches its editor. Terms are from GLOSSARY.md.
import type { Understanding } from "./coach";
import type { AlternativeApproach } from "./helperPrompts";
import { DEFAULT_LANGUAGE, DEFAULT_SCRIPT, LANGUAGES, UI_EN, isLanguage, isScript, uiFor, type Language, type Script, type Ui } from "./languages";
import { INTERVIEWERS, MAX_DRILL_QUESTIONS, buildReport, storyScore, type DrillResult, type Interviewer, type InterviewReport } from "./interview";
import { problemKeyOf } from "./problem";

// text: what is shown, in the chosen Script. say: native script, what is spoken (defaults to text).
// english: spoken with the English voice (Model Explanation, Explanation Score), not the Language Mix.
// extra: the card's second part, needing the English voice: shown below with its own Listen button, spoken after the first.
export type Card = {
  who: "nischay" | "you" | "error";
  title?: string;
  text: string;
  say?: string;
  english?: boolean;
  extra?: { text: string; english: true };
  steps?: string[]; // the restated Pseudocode, shown as numbered lines before the Student confirms it
  approaches?: AlternativeApproach[];
  speakable?: boolean;
};
export type Phase = "explain" | "gap" | "confirm" | "repeat" | "code" | "drill" | "done";
// The Stage shown in the stepper, as an index into ui.stages: Approach, Interview English, Code.
// Interview mode: Story, Language, Depth (drill and done are both index 2).
export const stageOf = (p: Phase) => (p === "repeat" ? 1 : p === "code" || p === "drill" || p === "done" ? 2 : 0);
export type Problem = { title: string; statement: string };

const MAX_SPEAK_CHUNK_CHARS = 700;

function splitSpeakChunks(text: string, max = MAX_SPEAK_CHUNK_CHARS): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];
  const out: string[] = [];
  let cur = "";
  const flush = () => cur && (out.push(cur), (cur = ""));
  for (const s of clean.split(/(?<=[.?!।॥])\s+/)) {
    if (cur && cur.length + 1 + s.length > max) flush();
    if (s.length <= max) {
      cur = cur ? `${cur} ${s}` : s;
      continue;
    }
    flush();
    for (const w of s.split(/\s+/)) {
      if (cur && cur.length + 1 + w.length > max) flush();
      for (let i = 0; i < w.length; i += max) {
        const p = w.slice(i, i + max);
        cur = cur ? `${cur} ${p}` : p;
        if (p.length === max) flush();
      }
    }
  }
  flush();
  return out;
}

const speakComplexity = (c: string) =>
  c
    .replace(/\bO\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/gi, (_, inner) =>
      `O of ${inner
        .replace(/\^2|²/g, " squared")
        .replace(/\^3|³/g, " cubed")
        .replace(/\^([a-z0-9]+)/gi, " to the $1")
        .replace(/\*/g, " times ")}`,
    )
    .replace(/\s+/g, " ")
    .trim();

export function formatApproachesSpeech(approaches: AlternativeApproach[]): string {
  if (!approaches.length) return "";
  const lines = approaches.map((a, i) => {
    const parts = [`Approach ${i + 1}: ${a.name.replace(/[.!?।॥]+$/, "")}.`];
    if (a.intuition) parts.push(`${a.intuition.replace(/[.!?।॥]+$/, "")}.`);
    if (a.timeComplexity || a.spaceComplexity) {
      const t = a.timeComplexity ? `time ${speakComplexity(a.timeComplexity)}` : "";
      const s = a.spaceComplexity ? `space ${speakComplexity(a.spaceComplexity)}` : "";
      parts.push(`Complexity: ${[t, s].filter(Boolean).join(", ")}.`);
    }
    return parts.join(" ");
  });
  return `${lines.join(" ")} Say an approach number or name if you want me to explain it.`;
}

const APPROACH_STOPWORDS = new Set([
  "approach", "approaches", "method", "methods", "way", "ways", "option", "options",
  "explain", "tell", "me", "about", "the", "a", "an", "please", "can", "you",
  "how", "does", "work", "works", "with", "using", "and", "or", "for", "to", "in", "of",
  "is", "this", "that", "one", "give", "batao", "samjhao", "wala", "ke", "ka", "ki", "bare", "mein",
]);

const normTokens = (s: string) =>
  s
    .replace(/[\u200c\u200d]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));

const STRICT_ORDINALS: Record<string, number> = {
  "1st": 1, first: 1, pehla: 1, pehle: 1, "पहला": 1, "पहले": 1,
  "2nd": 2, second: 2,
  "3rd": 3, third: 3, teesra: 3, tisra: 3, "तीसरा": 3,
};
const CARDINAL_NUMBERS: Record<string, number> = { one: 1, ek: 1, two: 2, three: 3 };
const APPROACH_NOUN_CUES = new Set(["approach", "approaches", "option", "options", "method", "methods", "wala", "वाला"]);

const SELECTION_CUES = new Set([
  ...APPROACH_NOUN_CUES,
  "number", "one", "explain", "describe", "tell", "pick", "choose", "select", "try",
  "samjhao", "batao", "समझाओ", "बताओ",
]);

const OTHER_APPROACH_RE =
  /(?:\b(?:other|another|different|alternative|any\s+other|dusra|dusre|doosra|doosre|naya|aur\s+koi|koi\s+aur|itar|itara|matra|vera|bere|onno)\b|(?:^|[\s\p{P}])(?:दूसर[ाे]|नया|कोई\s+और|और\s+कोई|इतर|மற்ற|இன்னொரு|వేరే|ఇతర|ಬೇರೆ|ಇನ್ನೊಂದು|অন্য|আরেকটা))\s+(?:approach|approaches|way|ways|method|methods|तरीका|तरीके)(?=$|[\s\p{P}])|\balternatives?\b/iu;

const DEBUG_QUESTION_RE =
  /(?<![\p{L}\p{M}\p{N}])(?:error|bug|fail|failing|failed|crash|exception|traceback|line|my\s+code|out\s+of\s+bounds|wrong\s+answer|tle|syntax|compile|runtime|return|returns|returning|why|missing|गलत|फेल|लाइन)(?![\p{L}\p{M}\p{N}])/iu;

export function matchApproach(text: string, approaches: AlternativeApproach[]): AlternativeApproach | null {
  if (!approaches.length) return null;
  const trimmed = text.replace(/[\u200c\u200d]/g, "").normalize("NFC").trim();
  if (!trimmed) return null;

  // Explicit request for *more/other* approaches (without naming a number) still triggers alternatives.
  const hasDigit = /(?<![\p{L}\p{M}\p{N}])[1-9](?:st|nd|rd|th)?(?![\p{L}\p{M}\p{N}])/iu.test(trimmed);
  if (
    !hasDigit &&
    (OTHER_APPROACH_RE.test(trimmed) ||
      /(?<![\p{L}\p{M}\p{N}])(?:other|another|more|different|alternatives?|aur\s+koi|koi\s+aur|naya|दूसर[ाे]|नया|कोई\s+और|और\s+कोई|इतर|மற்ற|இன்னொரு|వేరే|ఇతర|ಬೇರೆ|ಇನ್ನೊಂದು|অন্য|আরেকটা)(?![\p{L}\p{M}\p{N}])/iu.test(
        trimmed,
      ))
  ) {
    return null;
  }

  const isDebugQuestion = DEBUG_QUESTION_RE.test(trimmed);

  // 1. Explicit number or ordinal selection (e.g. "2", "approach 1", "explain the second approach", "first one")
  const explicitApproachNum = /(?:^|[\s\p{P}])(?:approach|option|method)\s*([1-9])(?:st|nd|rd|th)?(?=$|[\s\p{P}])/iu.exec(trimmed);
  const genericNum =
    !isDebugQuestion && !/(?<![\p{L}\p{M}\p{N}])(?:test|case|line|input)\s+(?:number|no\.?|#)\s*[1-9]/iu.test(trimmed)
      ? /(?:^|[\s\p{P}])(?:number|no\.?|#)\s*([1-9])(?:st|nd|rd|th)?(?=$|[\s\p{P}])/iu.exec(trimmed)
      : null;
  const bareNum = !isDebugQuestion
    ? /^\s*(?:(?:explain|tell\s+me(?:\s+about)?|pick|choose|try|go\s+with|select|describe|samjhao|batao|समझाओ|बताओ|वाला)\s+)?(?:the\s+)?([1-9])(?:st|nd|rd|th)?(?:\s+(?:one|approach|option|method|please|wala|batao|samjhao|समझाओ|बताओ|वाला))?\s*[.?!।]*\s*$/iu.exec(
        trimmed,
      )
    : null;
  const numStr = explicitApproachNum?.[1] ?? genericNum?.[1] ?? bareNum?.[1];
  if (numStr) {
    const idx = Number.parseInt(numStr, 10) - 1;
    return idx >= 0 && idx < approaches.length ? approaches[idx] : null;
  }

  const lowerTokens = trimmed.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  if (!isDebugQuestion) {
    for (let i = 0; i < lowerTokens.length; i++) {
      const tok = lowerTokens[i];
      if (Object.hasOwn(STRICT_ORDINALS, tok)) {
        const ord = STRICT_ORDINALS[tok];
        if (ord >= 1 && ord <= approaches.length && lowerTokens.some((other, j) => j !== i && SELECTION_CUES.has(other))) {
          return approaches[ord - 1];
        }
      } else if (Object.hasOwn(CARDINAL_NUMBERS, tok)) {
        const ord = CARDINAL_NUMBERS[tok];
        if (ord >= 1 && ord <= approaches.length && lowerTokens.some((other, j) => j !== i && APPROACH_NOUN_CUES.has(other))) {
          return approaches[ord - 1];
        }
      }
    }
  }

  // 2. Approach name or meaningful keyword overlap
  if (isDebugQuestion) return null;
  const normText = trimmed.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const textSet = new Set(normTokens(trimmed).filter((t) => !APPROACH_STOPWORDS.has(t)));
  let best: { approach: AlternativeApproach; score: number } | null = null;
  let tied = false;

  for (const a of approaches) {
    const normName = a.name
      .replace(/[\u200c\u200d]/g, "")
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (normName) {
      const escaped = normName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const boundaryRe = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${escaped}(?![\\p{L}\\p{M}\\p{N}])`, "u");
      if (boundaryRe.test(normText)) {
        const score = 1000 + normName.length;
        if (!best || score > best.score) {
          best = { approach: a, score };
          tied = false;
        } else if (score === best.score) {
          tied = true;
        }
        continue;
      }
    }
    const nameTokens = normTokens(a.name).filter((t) => t.length >= 2 && !APPROACH_STOPWORDS.has(t));
    if (!nameTokens.length) continue;
    const matched = nameTokens.filter((t) => textSet.has(t)).length;
    const threshold = nameTokens.length === 1 ? 1 : Math.min(2, nameTokens.length);
    if (matched < threshold) continue;
    const score = matched * 10 + matched / nameTokens.length;
    if (!best || score > best.score) {
      best = { approach: a, score };
      tied = false;
    } else if (score === best.score) {
      tied = true;
    }
  }
  return best && !tied ? best.approach : null;
}

export type SavedSession = {
  problem?: Problem;
  cards: Card[];
  phase: Phase;
  language: Language;
  script: Script;
  turns: string[];
  questionsAsked: number;
  hintsGiven: number;
  attempts: number;
  understood: Understanding | null;
  codeTurns?: string[];
  acceptedPrompted?: boolean;
};

export { problemKeyOf } from "./problem";

export function greetingCard(ui: Ui, problem?: Problem): Card {
  const title = problem?.title?.trim();
  return title ? { who: "nischay", title: `Problem: ${title}`, text: ui.greeting } : { who: "nischay", text: ui.greeting };
}

// voiceLoading: the text whose voice is being fetched, so its card shows a loading button
export type State = {
  cards: Card[];
  phase: Phase;
  listening: boolean; // the mic is open
  // The Student is talking (hold-to-talk: while held; Hands-free: once speech is heard). Shown as typing dots,
  // never as live text: interim transcripts rewrite themselves (#40).
  talking: boolean;
  speaking: boolean; // Nischay's voice is playing or being fetched: the mic stays closed
  busy: boolean;
  voiceLoading: string | null;
  language: Language;
  script: Script; // how text is shown: native script or Roman letters (speech is always native)
  ui: Ui; // every fixed line the Student sees: their Language Mix if it has a reviewed set, else English
  handsFree: boolean; // silence ends the turn and listening resumes on its own (ADR 0012); off: hold-to-talk
  active: boolean; // Hands-free is running: the Pause button shows; off, the mic button starts it
  report: InterviewReport | null; // interview mode: set when the Depth stage ends
  interview?: boolean; // interview mode: no Code stage, so no Skip to code
};
type Reply = { ok: boolean; status: number; data: any };

// What both front ends show for a State, so the web demo and the extension panel can't drift apart.
// run names the Session method the button calls.
export type Action = { label: string; run: "accept" | "reject" | "askHint" | "askCodeHint" | "askAlternatives" | "skipToCode" };
export const actionsOf = (s: State): Action[] =>
  s.busy
    ? []
    : s.phase === "confirm"
      ? [
          { label: s.ui.confirmYes, run: "accept" },
          { label: s.ui.confirmNo, run: "reject" },
        ]
      : s.phase === "gap"
        ? [{ label: s.ui.askHint, run: "askHint" }]
        : s.phase === "repeat" && !s.interview
          ? [{ label: s.ui.skipToCode, run: "skipToCode" }]
          : s.phase === "code"
            ? [
                { label: s.ui.askHint, run: "askCodeHint" },
                { label: s.ui.otherApproaches, run: "askAlternatives" },
              ]
            : [];
export const micLabel = (s: State) =>
  s.listening ? s.ui.listening : s.speaking ? (s.handsFree ? s.ui.interrupt : s.ui.speaking) : s.busy ? s.ui.thinking : s.handsFree && s.phase !== "code" ? s.ui.tap : s.ui.hold;

export type SessionResult = { ok: boolean; status: number; session?: SavedSession | null };

export type Api = {
  coach(body: object, onSpeak?: (text: string) => void): Promise<Reply>; // onSpeak: each finished sentence of the reply, early (#28)
  transcribe(audio: Blob, language: Language, seconds: number, script: Script, problemKey?: string): Promise<Reply>;
  speak(text: string, language: Language, problemKey?: string): Promise<Blob | null>;
  // The voice as it arrives (MP3, or a whole fallback reply of another type); null on failure. The web page only:
  // the extension's panel reaches the API through messages, which carry whole files.
  speakStream?(text: string, language: Language, signal: AbortSignal, problemKey?: string): Promise<Response | null>;
  loadSession?(problemKey: string): Promise<SessionResult>;
  saveSession?(problemKey: string, session: SavedSession): Promise<SessionResult>;
  deleteSession?(problemKey: string): Promise<SessionResult>;
};

export type Host = {
  api: Api;
  problem(): Problem | undefined; // undefined: the server's demo Problem
  writePseudocode(steps: string[], title?: string, fromHydrate?: boolean): void;
  readCodeContext?: () => Promise<{ code: string; error: string; accepted?: boolean }>;
  insertCodeHint?: (hint: string, targetLine?: number | null) => void;
  onChange(state: State): void;
  // Interview mode (the Project Interview): every coach call carries the role and interviewer.
  // saved: the Project's confirmed English Pitch, so the session starts at the Pitch say-back.
  interview?: { role: string; interviewer: Interviewer; saved?: { pitch: string; storyScore: number } };
  onPitch?(p: { title: string; description: string; pitch: string; storyScore: number }): void; // the Pitch was confirmed
  onReport?(r: InterviewReport): void;
  autoHydrate?: boolean;
};

export type Session = ReturnType<typeof createSession>;

const freshState = (language: Language, problem?: Problem, handsFree = true, script: Script = DEFAULT_SCRIPT): State => ({
  cards: [greetingCard(uiFor(language, script), problem)],
  phase: "explain",
  listening: false,
  talking: false,
  speaking: false,
  busy: false,
  voiceLoading: null,
  language,
  script,
  ui: uiFor(language, script),
  handsFree,
  active: false,
  report: null,
});
export const initialState = freshState(DEFAULT_LANGUAGE);

// The chosen language and Hands-free choice live in the browser only (ADR 0003, ADR 0007).
const LANGUAGE_KEY = "nischay.language";
const HANDS_FREE_KEY = "nischay.handsFree";
const SCRIPT_KEY = "nischay.script";

export const SILENCE_MS = 1200; // Hands-free: this much quiet after speech ends the turn (shorter pauses don't)
export const SPECULATE_MS = 600; // Hands-free: at this much quiet the clip so far is already sent for its transcript
const SPEECH_MS = 250; // Hands-free: this much loud audio counts as speech…
const GAP_MS = 300; // …if no quiet stretch this long breaks it up

const MAX_UTTERANCE_MS = 28_000; // Sarvam's sync API takes ≤ 30 s
const MIN_HOLD_MS = 300; // shorter is a tap, not speech ("haan" alone takes ~300 ms)
// Peak RMS (0–1) below this is room noise, not speech. Chrome's auto-gain puts speech around 0.05–0.3.
const SPEECH_LEVEL = 0.015;
export const MAX_GAP_QUESTIONS = 2; // then a Hint, so a stuck Student is never questioned in a loop
export const MAX_HINTS = 2; // then the coach restates anyway, filling in unsaid steps, so a stuck Student is never hinted in a loop
const PASS_SCORE = 4;
const MAX_ATTEMPTS = 3; // then on to Code anyway, so the Student is never scored in a loop
// Hands-free: this many clips in a row that came back with no words (steady noise, #53), then it pauses
export const MAX_EMPTY_ROUNDS = 3;

// headers: sent with every request (the extension adds its install ID, ADR 0011)
export const fetchApi = (base = "", headers: Record<string, string> = {}): Api => ({
  async coach(body, onSpeak) {
    const r = await fetch(`${base}/api/coach`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json", Accept: "application/x-ndjson" },
      body: JSON.stringify(body),
    });
    // Newline-delimited JSON: maybe { speak } while the coach is still writing, then the reply (#28)
    let data: any = {};
    const take = (line: string) => {
      try {
        const o = JSON.parse(line);
        if (typeof o?.speak === "string" && Object.keys(o).length === 1) onSpeak?.(o.speak);
        else data = o;
      } catch {} // a blank line, or a body that isn't JSON: data stays {}
    };
    const reader = r.body?.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (let done = !reader; !done; ) {
      const chunk = await reader!.read();
      done = chunk.done;
      const lines = (buf += dec.decode(chunk.value, { stream: !done })).split("\n");
      buf = lines.pop()!;
      lines.forEach(take);
    }
    take(buf);
    if (r.ok && !Object.keys(data).length) data = { error: "reply cut off" }; // e.g. a timeout right after { speak }
    // once streaming has begun the status is 200, so a failure arrives as { error }
    return { ok: r.ok && !data?.error, status: r.status, data };
  },
  async transcribe(audio, language, seconds, script, problemKey) {
    const body = new FormData();
    body.append("audio", audio);
    body.append("language", language);
    body.append("script", script);
    body.append("seconds", String(seconds)); // the server prices speech-to-text by it (ADR 0013)
    const h = problemKey ? { ...headers, "X-Nischay-Problem": problemKey } : headers;
    const r = await fetch(`${base}/api/transcribe`, { method: "POST", headers: h, body });
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
  },
  async speak(text, language, problemKey) {
    const h = problemKey
      ? { ...headers, "X-Nischay-Problem": problemKey, "Content-Type": "application/json" }
      : { ...headers, "Content-Type": "application/json" };
    const r = await fetch(`${base}/api/speak`, {
      method: "POST",
      headers: h,
      body: JSON.stringify({ text, language }),
    });
    return r.ok ? r.blob() : null;
  },
  async speakStream(text, language, signal, problemKey) {
    const h = problemKey
      ? { ...headers, "X-Nischay-Problem": problemKey, "Content-Type": "application/json" }
      : { ...headers, "Content-Type": "application/json" };
    const r = await fetch(`${base}/api/speak`, {
      method: "POST",
      headers: h,
      body: JSON.stringify({ text, language, stream: true }),
      signal,
    });
    return r.ok ? r : null;
  },
  async loadSession(problemKey) {
    const r = await fetch(`${base}/api/session?problemKey=${encodeURIComponent(problemKey)}`, { headers });
    if (!r.ok) return { ok: false, status: r.status, session: null };
    const d = await r.json().catch(() => null);
    return { ok: true, status: r.status, session: (d?.session as SavedSession | null) ?? null };
  },
  async saveSession(problemKey, session) {
    const r = await fetch(`${base}/api/session`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ problemKey, ...session }),
      keepalive: true,
    });
    return { ok: r.ok, status: r.status };
  },
  async deleteSession(problemKey) {
    const r = await fetch(`${base}/api/session?problemKey=${encodeURIComponent(problemKey)}`, {
      method: "DELETE",
      headers,
      keepalive: true,
    });
    return { ok: r.ok, status: r.status };
  },
});

// Resolves on the event; rejects if the voice is stopped first.
const once = (target: EventTarget, event: string, signal: AbortSignal) =>
  new Promise((ok, fail) => {
    signal.throwIfAborted();
    target.addEventListener(event, ok, { once: true });
    signal.addEventListener("abort", () => fail(signal.reason), { once: true });
  });

// Plays an MP3 reply through MediaSource from its first bytes (`play` gets the element's source), and returns the
// whole file once it ends. Any other reply (Gemini's WAV), or no `play` (a prefetch), is just read whole.
async function streamed(r: Response, signal: AbortSignal, play?: (src: string) => void): Promise<Blob> {
  if (!play || !r.body || !r.headers.get("Content-Type")?.startsWith("audio/mpeg")) return r.blob();
  const ms = new MediaSource();
  const src = URL.createObjectURL(ms);
  play(src);
  await once(ms, "sourceopen", signal);
  URL.revokeObjectURL(src);
  const buffer = ms.addSourceBuffer("audio/mpeg");
  const chunks: Uint8Array[] = [];
  const reader = r.body.getReader();
  try {
    for (let c; !(c = await reader.read()).done; ) {
      chunks.push(c.value);
      if (ms.readyState !== "open") continue; // a decode error ended it: still download the rest for the cache
      buffer.appendBuffer(c.value);
      await once(buffer, "updateend", signal);
    }
  } finally {
    if (ms.readyState === "open") ms.endOfStream(); // also on a failed download: what arrived plays to its end
  }
  return new Blob(chunks as BlobPart[], { type: "audio/mpeg" });
}

// Tracks the loudest moment of a mic stream; call the returned function to stop and read it.
// onLevel gets the loudness every 50 ms (Hands-free turn detection).
// If the audio graph can't run (suspended context), returns Infinity so the clip is never wrongly skipped.
function meter(stream: MediaStream, onLevel?: (level: number) => void): () => number {
  const ctx = new AudioContext();
  ctx.resume().catch(() => {}); // Hands-free opens the mic without a click
  const analyser = ctx.createAnalyser();
  ctx.createMediaStreamSource(stream).connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  let peak = 0;
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    const level = Math.sqrt(sum / buf.length);
    peak = Math.max(peak, level);
    onLevel?.(level);
  }, 50);
  return () => {
    clearInterval(timer);
    const running = ctx.state === "running";
    ctx.close();
    return running ? peak : Infinity;
  };
}

function browserSay(text: string, language: Language, onEnd: () => void) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGUAGES[language].browser;
  const v = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === u.lang);
  if (v) u.voice = v;
  let ended = false;
  // error too (no browser voice: Hands-free must not wait forever), but once: a browser may fire both
  u.onend = u.onerror = () => {
    if (!ended) onEnd();
    ended = true;
  };
  speechSynthesis.speak(u);
}

export function createSession(host: Host) {
  // Restore saved language preference; default to English.
  let saved: string | null = null;
  let savedHandsFree: string | null = null;
  let savedScript: string | null = null;
  try {
    saved = localStorage.getItem(LANGUAGE_KEY);
    savedHandsFree = localStorage.getItem(HANDS_FREE_KEY);
    savedScript = localStorage.getItem(SCRIPT_KEY);
  } catch {}
  let script = isScript(savedScript) ? savedScript : DEFAULT_SCRIPT;
  let problem = host.problem?.();
  let state = freshState(isLanguage(saved) ? saved : DEFAULT_LANGUAGE, problem, savedHandsFree !== "false", script);
  // The whole conversation about the Approach, so the coach sees its own questions and never repeats them.
  let turns: string[] = [];
  let questionsAsked = 0;
  let hintsGiven = 0; // for the whole Approach, like Gap Questions: the coach restates after MAX_HINTS
  let attempts = 0;
  let understood: Understanding | null = null;
  let codeTurns: string[] = [];
  let acceptedPrompted = false;
  let lastApproaches: AlternativeApproach[] = [];
  // Interview mode, the Depth stage: the Pitch say-back score, the questions answered so far, and the open one.
  let storyVal = 0;
  let pitchScore = 0;
  let results: DrillResult[] = [];
  let question = "";
  let answers: string[] = []; // the open question's conversation: Student lines and Nischay's follow-up
  let followUps = 0;
  let sayBack: { content: { score: number; strength: string; improve: string }; english: string } | null = null; // set once the English answer is shown
  // A saved Project starts at the Pitch say-back with its Model Explanation card, no understand call.
  const seed = (s: State): State => {
    const sv = host.interview?.saved;
    if (!sv) {
      // a new interview opens with the project prompt, not the coding greeting
      if (!host.interview) return s;
      s = { ...s, interview: true };
      return { ...s, cards: [{ who: "nischay", text: "Tell me about a project you built: the problem, what you built, your part, and the result. Any language mix works.", english: true }] };
    }
    understood = { steps: [], move: "restate", message: "", pseudocode: [], interview: sv.pitch };
    storyVal = sv.storyScore;
    const card: Card = { who: "nischay", title: s.ui.interviewTitle, text: s.ui.nowYou, say: uiFor(s.language, "native").nowYou, extra: { text: sv.pitch, english: true } };
    return { ...s, interview: true, phase: "repeat", cards: [card] };
  };
  state = seed(state);
  let mic: { stop(): void } | null = null;
  // Bumped by Start over, a language change, a new Problem and Hands-free off: a clip recorded before is
  // dropped and the listening loop doesn't resume, so there's no ghost mic.
  let epoch = 0;
  // Hands-free is running: set by a mic press or the toggle, cleared by Start over, minimise and toggle-off.
  // A reply arriving after it's cleared is shown, but not spoken, and doesn't reopen the mic.
  let looping = false;
  // The Student talked over a reply whose voice started before the reply finished arriving (#28): its card is
  // still shown, but its voice is not resumed. Covers that one card; the next coach call clears it too.
  let silenced = false;
  const loop = (on: boolean) => {
    looping = on;
    silenced = false;
    if (state.active !== on) set({ active: on });
  };
  let emptyRounds = 0; // Hands-free clips in a row with no words
  let disposed = false;
  let canHydrate = host.autoHydrate !== false;
  const saveSeq = new Map<string, number>();
  const pendingDeletes = new Set<string>();
  const pendingSaves = new Set<string>();
  let persistQueue: Promise<unknown> = Promise.resolve();

  const set = (patch: Partial<State>) => {
    state = { ...state, ...patch };
    host.onChange(state);
  };
  // A fixed line: shown in the chosen Script, spoken in native script (spec §1)
  const native = () => uiFor(state.language, "native");
  const line = (k: { [K in keyof Ui]: Ui[K] extends string ? K : never }[keyof Ui]) => ({ text: state.ui[k], say: native()[k] });
  let early: string[] = []; // sentences already queued while the reply was still arriving (#28)
  const flat = (t: string) => t.replace(/\s+/g, " ").trim();
  const add = (c: Card) => {
    set({ cards: [...state.cards, c] });
    // Hands-free: every Nischay reply is spoken, in order (LATENCY.md: SPEAK_ALL = true)
    if (!(state.handsFree && (looping || c.speakable) && c.who === "nischay")) return;
    if (silenced) {
      silenced = false;
      early = [];
      return queueMicrotask(resume); // after this run, so the phase is set before listening
    }
    let say = c.say ?? c.text;
    if (early.length) {
      // skip what the early voice already queued; if it doesn't match, the whole card is spoken (never drop text)
      const queued = flat(early.join(" "));
      if (flat(say).startsWith(queued)) say = flat(say).slice(queued.length).trim();
      early = [];
    }
    if (say) enqueue(say, c.english ? "english" : state.language);
    if (c.extra) enqueue(c.extra.text, "english");
    // the early voice already ended while the reply arrived; after this run, so the phase is set before listening
    if (!say && !c.extra) queueMicrotask(resume);
  };

  function setLanguage(l: Language) {
    if (!isLanguage(l)) return;
    try {
      localStorage.setItem(LANGUAGE_KEY, l);
    } catch {} // private window etc.: the choice just isn't remembered
    reset(l, true);
  }

  function setScript(s: Script) {
    if (!isScript(s)) return;
    try {
      localStorage.setItem(SCRIPT_KEY, s);
    } catch {}
    script = s;
    reset(state.language, true);
  }

  function updateProblem(p?: Problem) {
    if (!p) return;
    const same = problem?.title === p.title && problem?.statement === p.statement;
    if (same) return;
    const prevKey = problemKeyOf(problem);
    const nextKey = problemKeyOf(p);
    problem = p;
    if (prevKey === nextKey) {
      if (turns.length === 0 && state.phase === "explain" && state.cards.length === 1) {
        set({ cards: [greetingCard(state.ui, problem)] });
      }
      return;
    }
    if (turns.length === 0 && state.phase === "explain") {
      epoch++;
      codeTurns = [];
      acceptedPrompted = false;
      lastApproaches = [];
      set({ cards: [greetingCard(state.ui, problem)] });
    } else {
      reset(state.language, false, p); // mid-session: the conversation was about another Problem
    }
    if (canHydrate) hydrate(p);
  }

  function setHandsFree(on: boolean) {
    try {
      localStorage.setItem(HANDS_FREE_KEY, String(on));
    } catch {}
    set({ handsFree: on });
    if (on) {
      unlock(); // the toggle is a tap: later replies can play
      if (state.phase === "code") return;
      emptyRounds = 0;
      loop(true);
      resume();
    } else stopLoop();
  }

  // Close the mic and throw away what it recorded.
  function dropClip() {
    epoch++;
    mic?.stop();
  }

  function stopLoop() {
    loop(false);
    hush();
    dropClip();
  }

  // The mic button's pause: like stopLoop, but a turn already sent is kept: its reply is shown, not spoken.
  function pauseLoop() {
    loop(false);
    hush();
    if (mic) dropClip();
  }

  // Hands-free: listen again, unless the session is over, busy, speaking, or just failed (no tight retry loop).
  function resume() {
    if (disposed || !looping || !state.handsFree || state.busy || state.speaking) return;
    // over or failed: the loop stops, so the mic button offers play, not pause
    if (state.phase === "code" || state.cards.at(-1)?.who === "error") return loop(false);
    record(true);
  }

  // ---- voice output: on the Student's request, or every reply in Hands-free. Sarvam, cached per text and
  // language in memory for the tab's lifetime so replaying any card isn't billed twice; browser voice as fallback
  const voices = new Map<string, Promise<string | null>>();
  const queue: { text: string; language: Language; loadingKey: string }[] = [];
  let sayId = 0;
  let stop = new AbortController(); // aborted on every stop, with the voices being fetched for what was stopped
  const inFlight = new Map<string, Promise<string | null>>(); // streamed fetches a stop aborts (whole-file ones aren't aborted)
  const canStream = !!host.api.speakStream && typeof MediaSource !== "undefined" && MediaSource.isTypeSupported("audio/mpeg");
  // One element for every reply, started inside the Student's tap (unlock): browsers let audio start only within
  // ~5 s of a tap, and later Hands-free turns have no tap at all, but an element once started by a tap stays allowed.
  const player = new Audio();
  let unlocked = false;
  function unlock() {
    if (unlocked || player.src) return; // with a source, play() would replay the last reply
    unlocked = true;
    player.play().catch(() => {}); // no source yet: rejects, but the tap has unlocked the element
  }

  // Stops the voice and empties the queue.
  function hush() {
    sayId++;
    stop.abort();
    stop = new AbortController();
    // the aborted fetches settle later; a Listen right now must fetch afresh, not wait on one of them
    for (const [key, p] of inFlight) if (voices.get(key) === p) voices.delete(key);
    inFlight.clear();
    queue.length = 0;
    if (state.speaking || state.voiceLoading !== null) set({ speaking: false, voiceLoading: null });
    speechSynthesis.cancel();
    player.pause();
  }

  // Listen button: replaces whatever is playing.
  function say(text: string, english = false) {
    unlock();
    hush();
    enqueue(text, english ? "english" : state.language);
  }

  function enqueue(text: string, language: Language) {
    const wasEmpty = queue.length === 0;
    for (const chunk of splitSpeakChunks(text)) queue.push({ text: chunk, language, loadingKey: text });
    if (!state.speaking) next();
    else if (wasEmpty && queue.length > 0) voice(queue[0]); // prefetch: a sentence arriving while one plays is ready when it ends
  }

  // Plays the queue in order; while it plays, Hands-free waits, so the mic never records Nischay's voice.
  async function next() {
    const v = queue.shift();
    if (!v) {
      set({ speaking: false });
      return resume();
    }
    // An open Hands-free mic would hear the voice; listening resumes when the queue ends. Only an open one:
    // a turn already being transcribed (the sttFallback note is spoken then) must not be dropped.
    if (mic) dropClip();
    set({ speaking: true });
    const id = sayId;
    const done = () => {
      if (id === sayId) next(); // else stopped by a press, a reset or another voice
    };
    const loaded = () => state.voiceLoading === v.loadingKey && set({ voiceLoading: null });
    const start = (src: string) => {
      loaded();
      player.src = src;
      player.onended = done;
      player.onerror = done; // a decode error ends no stream: without this Hands-free never listens again
      // Not after a press or a reset: pausing makes play() reject, and the old text must not be spoken then
      player.play().catch(() => id === sayId && browserSay(v.text, v.language, done));
      if (queue[0]) voice(queue[0]); // prefetch the next line while this one plays
    };
    let streaming = false;
    set({ voiceLoading: v.loadingKey });
    const url = await voice(v, (src) => id === sayId && ((streaming = true), start(src)));
    loaded();
    if (id !== sayId || streaming) return; // mic pressed or restarted while fetching; or already playing
    if (!url) return browserSay(v.text, v.language, done);
    start(url);
  }

  // A line's voice as a blob URL, fetched once per text and language (null: failed, not cached, so it's retried).
  // With `play` and a streamed MP3, `play` gets a MediaSource to start at the first bytes; the whole file is cached at the end.
  function voice(v: { text: string; language: Language }, play?: (src: string) => void): Promise<string | null> {
    const key = `${v.language}:${v.text}`;
    if (voices.has(key)) return voices.get(key)!;
    const { signal } = stop;
    const p: Promise<string | null> = (
      canStream
        ? host.api.speakStream!(v.text, v.language, signal, problemKeyOf(problem)).then((r) => r && streamed(r, signal, play))
        : host.api.speak(v.text, v.language, problemKeyOf(problem))
    )
      .then((b) => (b?.size ? URL.createObjectURL(b) : null))
      .catch(() => null)
      .then((url) => {
        if (!url && voices.get(key) === p) voices.delete(key); // retry next time instead of caching a failure or a cut-off stream
        if (inFlight.get(key) === p) inFlight.delete(key);
        return url;
      });
    voices.set(key, p);
    if (canStream) inFlight.set(key, p);
    return p;
  }

  // ---- coaching
  async function coach(body: { step: "understand" | "score" | "ask" | "answer" | "code_hint" | "alternatives" | "explain_approach"; [k: string]: unknown }, speakable = false, keepBusy = false) {
    const myEpoch = epoch;
    set({ busy: true });
    early = [];
    silenced = false;
    const mode = host.interview && { mode: "interview", role: host.interview.role, interviewer: host.interview.interviewer };
    try {
      const r = await host.api.coach({ ...body, ...mode, problem, language: state.language, script: state.script }, (text) => {
        // also after Start over, a language change or an interrupt: the rest is dropped
        if (!text || silenced || disposed || myEpoch !== epoch || !(state.handsFree && (looping || speakable))) return;
        early.push(text);
        enqueue(text, state.language);
      });
      if (disposed || myEpoch !== epoch) return null;
      if (r.status === 429) {
        add({ who: "nischay", ...line("busy") }); // our API is rate limited: a friendly line, not an error
        return null;
      }
      if (!r.ok) throw new Error(r.data?.error || `HTTP ${r.status}`);
      // Roman Script: the Student's line was shown native at first; its Roman form arrives with the reply, off the voice path
      const shown = r.data?.heard_display;
      if (typeof shown === "string" && shown.trim()) {
        const i = state.cards.findLastIndex((c) => c.who === "you");
        if (i >= 0) set({ cards: state.cards.map((c, j) => (j === i ? { ...c, text: shown.trim() } : c)) });
      }
      return r.data;
    } catch (e) {
      if (early.length) hush(); // the coach never logged what the early voice says: the Student mustn't answer it
      early = [];
      if (!disposed && myEpoch === epoch) add({ who: "error", text: `Coach unavailable: ${e instanceof Error ? e.message : e}` });
      return null;
    } finally {
      if (!keepBusy && !disposed && myEpoch === epoch) set({ busy: false });
    }
  }

  const persist = () => {
    // interview mode keeps Projects in localStorage (spec), and the server's session schema has no "drill" phase
    if (!host.api.saveSession || host.interview) return;
    const key = problemKeyOf(problem);
    const seq = saveSeq.get(key) ?? 0;
    const snapshot: SavedSession = {
      problem,
      cards: state.cards,
      phase: state.phase,
      language: state.language,
      script: state.script,
      turns: [...turns],
      questionsAsked,
      hintsGiven,
      attempts,
      understood,
      codeTurns: [...codeTurns],
      acceptedPrompted,
    };
    pendingSaves.add(key);
    persistQueue = persistQueue
      .catch(() => {})
      .then(async () => {
        if (seq !== (saveSeq.get(key) ?? 0)) return;
        const r = await host.api.saveSession!(key, snapshot);
        if (r?.ok) {
          pendingDeletes.delete(key);
          if (seq === (saveSeq.get(key) ?? 0)) pendingSaves.delete(key);
        }
      })
      .catch(() => {});
  };

  function hydrate(p: Problem | undefined = problem) {
    canHydrate = true;
    const key = problemKeyOf(p);
    if (pendingDeletes.has(key)) {
      if (host.api.deleteSession) {
        persistQueue = persistQueue
          .catch(() => {})
          .then(async () => {
            const r = await host.api.deleteSession!(key);
            if (r?.ok) pendingDeletes.delete(key);
          })
          .catch(() => {});
      }
      return;
    }
    if (pendingSaves.has(key) && (turns.length > 0 || state.cards.length > 1)) {
      persist();
      return;
    }
    if (!host.api.loadSession) return;
    const myEpoch = epoch;
    host.api
      .loadSession(key)
      .then((res) => {
        if (disposed || myEpoch !== epoch || state.listening || state.busy || mic || !res?.ok || !res.session) return;
        if (pendingDeletes.has(key)) return;
        const saved = res.session;
        if (!Array.isArray(saved.cards) || saved.cards.length === 0) return;
        if (turns.length > 0 || state.cards.length > 1 || problemKeyOf(problem) !== key) return;
        if (!problem?.statement && saved.problem?.statement && problemKeyOf(saved.problem) === key) {
          problem = saved.problem;
        }
        turns = Array.isArray(saved.turns) ? saved.turns : [];
        codeTurns = Array.isArray(saved.codeTurns) ? saved.codeTurns : [];
        acceptedPrompted = Boolean(saved.acceptedPrompted);
        const lastAlt = [...saved.cards].reverse().find((c) => c.approaches?.length);
        lastApproaches = lastAlt?.approaches ? [...lastAlt.approaches] : [];
        questionsAsked = saved.questionsAsked ?? 0;
        hintsGiven = saved.hintsGiven ?? 0;
        attempts = saved.attempts ?? 0;
        understood = saved.understood ?? null;
        const phase: Phase = (saved.phase as string) === "done" ? "code" : saved.phase;
        const language = isLanguage(saved.language) ? saved.language : state.language;
        script = isScript(saved.script) ? saved.script : script;
        try {
          localStorage.setItem(LANGUAGE_KEY, language);
          localStorage.setItem(SCRIPT_KEY, script);
        } catch {}
        const ui = uiFor(language, script);
        set({ cards: saved.cards, phase, language, script, ui });
        if ((phase === "repeat" || phase === "code") && understood?.pseudocode?.length) {
          writePseudocode(understood.pseudocode, true);
        }
      })
      .catch(() => {});
  }

  // One line per step, so every step becomes exactly one comment line in any editor
  const writePseudocode = (steps: string[], fromHydrate = false) =>
    host.writePseudocode(steps.map((s) => s.replace(/\s+/g, " ").trim()), problem?.title, fromHydrate);

  // One Nischay card per turn (spec §3). The server applies the stage gate and both caps (schema and gate); the session trusts move.
  async function understand(heard: string) {
    const u: Understanding | null = await coach({
      step: "understand",
      transcript: turns.join("\n"),
      heard,
      questions_asked: questionsAsked,
      hints_given: hintsGiven,
    });
    if (!u) return;
    // a yes/no with nothing awaiting it: the Student keeps explaining
    const answer = u.move === "confirmed" || u.move === "rejected";
    // a yes/no to "which part is wrong?" names no part: ask again rather than go quiet (#101)
    if (answer && turns.at(-2)?.startsWith("Nischay (clarify):")) return reject();
    if (answer && !(state.phase === "confirm" && understood)) {
      set({ phase: "explain" });
      return persist();
    }
    if (u.move === "confirmed") return accept(); // keeps the Pseudocode the Student just agreed to
    if (u.move === "rejected") return reject();
    if (!u.message?.trim()) {
      set({ phase: "explain" });
      return persist();
    }
    // shown in the chosen Script, spoken in native script
    const reply = (title?: string): Card => ({ who: "nischay", title, text: u.display ?? u.message, say: u.message });
    if (u.move === "share_problem") {
      add(reply()); // not a Gap Question: no count, no Hint button
      set({ phase: "explain" });
      return persist();
    }
    if (u.move === "question") {
      questionsAsked++;
      turns.push(`Nischay (question): ${u.message}`);
      add(reply());
      set({ phase: "gap" });
      return persist();
    }
    if (u.move === "hint") {
      hintsGiven++;
      turns.push(`Nischay (hint): ${u.message}`);
      add(reply(state.ui.hintTitle)); // no Pseudocode: it would show the steps the Student must say
      set({ phase: state.phase === "gap" ? "gap" : "explain" }); // an open Gap Question keeps its Hint button
      return persist();
    }
    // restate: message already ends with the confirmation question
    understood = u;
    turns.push(`Nischay (restatement): ${u.message}`);
    add({ ...reply(state.ui.restated), steps: u.pseudocode });
    set({ phase: "confirm" });
    persist();
  }

  function accept() {
    if (!understood) return;
    if (host.interview) {
      storyVal = storyScore(questionsAsked, hintsGiven);
      const description = turns.filter((t) => t.startsWith("Student")).map((t) => t.replace(/^Student[^:]*: /, "")).join("\n");
      host.onPitch?.({ title: understood.title || "My project", description, pitch: understood.interview, storyScore: storyVal });
    } else writePseudocode(understood.pseudocode);
    attempts = 0;
    // one card in two parts: the Language Mix lead-in, then the Model Explanation in the English voice
    add({ who: "nischay", title: state.ui.interviewTitle, ...line("nowYou"), extra: { text: understood.interview, english: true } });
    set({ phase: "repeat" });
    persist();
  }

  // leaves the confirm phase, so a later "haan" answers "which part?" and never confirms the rejected Restatement (#101)
  function reject() {
    turns.push(`Nischay (clarify): ${native().whichPart}`);
    add({ who: "nischay", ...line("whichPart") });
    set({ phase: "explain" });
    persist();
  }

  const syncProblemStatement = () => {
    if (problem?.statement) return;
    const fresh = host.problem?.();
    if (fresh?.statement && problemKeyOf(fresh) === problemKeyOf(problem)) problem = fresh;
  };

  // text: native transcript, sent to the coach, which sends back its Roman form (heard_display) when the Script is Roman.
  async function hear(text: string, display?: string) { // display: already known (the Hint button), no conversion needed
    add({ who: "you", text: display ?? text });
    if (state.phase === "explain") {
      if (turns.length === 0) {
        problem = host.problem(); // read now: on LeetCode the student may have navigated to another Problem
        questionsAsked = 0;
        hintsGiven = 0;
      }
      turns.push(`Student: ${text}`);
      return understand(text);
    }
    if (state.phase === "gap") {
      syncProblemStatement();
      turns.push(`Student: ${text}`);
      return understand(text);
    }
    if (state.phase === "confirm") {
      syncProblemStatement();
      // yes, no, or a correction, in any language: the coach decides (ADR 0007)
      turns.push(`Student (reply to restatement): ${text}`);
      return understand(text);
    }
    if (state.phase === "done") {
      if (host.interview) return add({ who: "nischay", text: "Interview finished. See your report below.", english: true });
      add({ who: "nischay", ...line("done") });
      return persist();
    }
    if (state.phase === "code") {
      const selected = matchApproach(text, lastApproaches);
      if (selected) return runExplainApproach(selected, text);
      if (OTHER_APPROACH_RE.test(text)) {
        return runAlternatives(text);
      }
      return runCodeHint(text);
    }
    if (state.phase === "drill") return drill(text);
    const e = epoch;
    const s = await coach({ step: "score", transcript: text, heard: text, reference: understood?.interview });
    if (!s) return;
    if (host.interview && e !== epoch) return; // Start over while scoring
    if (!s.attempt) {
      add({ who: "nischay", ...line("nowYou") }); // "okay", "what next?": not scored
      return persist();
    }
    attempts++;
    const over = s.score >= PASS_SCORE || attempts >= MAX_ATTEMPTS;
    // one English reply: score, strength, what to add, then the wrap-up or "try again"
    const parts = [s.strength, s.improve, over ? UI_EN.done : UI_EN.tryAgain];
    if (host.interview) parts.splice(0, 2, ...parts.slice(0, 2).filter(Boolean));
    if (host.interview && over) parts.pop(); // interview mode: the Depth questions follow, not the code
    add({ who: "nischay", title: `Score: ${s.score}/5`, text: parts.join("\n\n"), english: true });
    if (host.interview) {
      if (!over) return;
      pitchScore = s.score;
      set({ phase: "drill" }); // a failed ask retries on the next utterance instead of re-scoring the Pitch
      question = "";
      return ask();
    }
    if (over) {
      set({ phase: "code" });
      loop(false);
    }
    persist();
  }

  async function runCodeHint(question: string) {
    const myEpoch = epoch;
    set({ busy: true });
    try {
      const ctx = (await host.readCodeContext?.().catch(() => null)) ?? { code: "", error: "" };
      if (disposed || myEpoch !== epoch) return;
      const data = await coach(
        {
          step: "code_hint",
          transcript: turns.join("\n"),
          heard: question,
          code: ctx.code,
          error: ctx.error,
          pseudocode: understood?.pseudocode ?? [],
          history: codeTurns.join("\n"),
          question,
        },
        true,
        true,
      );
      if (!data || disposed || myEpoch !== epoch) return;
      const message = typeof data.message === "string" ? data.message.trim() : "";
      const display = typeof data.display === "string" && data.display.trim() ? data.display.trim() : undefined;
      if (message) {
        codeTurns.push(`Student: ${question}`, `Nischay (hint): ${message}`);
        if (codeTurns.length > 100) codeTurns = codeTurns.slice(-100);
        add({
          who: "nischay",
          title: state.ui.hintTitle,
          text: display ?? message,
          say: message,
          speakable: true,
        });
      }
      if (typeof data.editorHint === "string" && data.editorHint.trim()) {
        host.insertCodeHint?.(data.editorHint.trim(), data.targetLine ?? null);
      }
      persist();
    } finally {
      if (!disposed && myEpoch === epoch && state.busy) set({ busy: false });
    }
  }

  async function runAlternatives(heard?: string) {
    const myEpoch = epoch;
    set({ busy: true });
    try {
      const ctx = (await host.readCodeContext?.().catch(() => null)) ?? { code: "", error: "" };
      if (disposed || myEpoch !== epoch) return false;
      const approach = understood?.pseudocode?.length ? understood.pseudocode.join("\n") : turns.join("\n");
      const data = await coach(
        {
          step: "alternatives",
          code: ctx.code,
          approach,
          ...(heard && { heard }),
        },
        true,
        true,
      );
      if (!data || disposed || myEpoch !== epoch) return false;
      const message = typeof data.message === "string" ? data.message.trim() : "";
      const display = typeof data.display === "string" && data.display.trim() ? data.display.trim() : undefined;
      const approaches = Array.isArray(data.approaches) ? data.approaches : [];
      if (!message && approaches.length === 0) return false;
      if (approaches.length > 0) lastApproaches = [...approaches];
      const approachesSpeech = formatApproachesSpeech(approaches);
      const rawFullSay = [message, approachesSpeech].filter(Boolean).join(" ");
      const fullSay = rawFullSay.length > 3900 ? `${rawFullSay.slice(0, 3897).trimEnd()}...` : rawFullSay;
      if (heard) codeTurns.push(`Student: ${heard}`);
      if (message) codeTurns.push(`Nischay (alternatives): ${message}`);
      if (codeTurns.length > 100) codeTurns = codeTurns.slice(-100);
      add({
        who: "nischay",
        title: state.ui.alternativesTitle,
        text: display ?? message,
        say: fullSay,
        approaches,
        speakable: true,
      });
      persist();
      return true;
    } finally {
      if (!disposed && myEpoch === epoch && state.busy) set({ busy: false });
    }
  }

  async function runExplainApproach(selectedApproach: AlternativeApproach, question: string) {
    const myEpoch = epoch;
    set({ busy: true });
    try {
      const ctx = (await host.readCodeContext?.().catch(() => null)) ?? { code: "", error: "" };
      if (disposed || myEpoch !== epoch) return;
      const data = await coach(
        {
          step: "explain_approach",
          selectedApproach,
          code: ctx.code,
          pseudocode: understood?.pseudocode ?? [],
          history: codeTurns.join("\n"),
          question,
          heard: question,
        },
        true,
        true,
      );
      if (!data || disposed || myEpoch !== epoch) return;
      const message = typeof data.message === "string" ? data.message.trim() : "";
      const display = typeof data.display === "string" && data.display.trim() ? data.display.trim() : undefined;
      const steps = Array.isArray(data.steps) ? data.steps.filter((x: unknown): x is string => typeof x === "string" && x.trim().length > 0) : [];
      if (!message && steps.length === 0) return;
      codeTurns.push(`Student: ${question}`, `Nischay (explain ${selectedApproach.name}): ${message || steps.join("; ")}`);
      if (codeTurns.length > 100) codeTurns = codeTurns.slice(-100);
      add({
        who: "nischay",
        title: selectedApproach.name,
        text: display ?? message,
        say: message,
        ...(steps.length > 0 && { steps }),
        speakable: true,
      });
      persist();
    } finally {
      if (!disposed && myEpoch === epoch && state.busy) set({ busy: false });
    }
  }

  // Depth stage: the interviewer's next question, aimed at what the earlier answers left weakest.
  async function ask() {
    const e = epoch;
    const pitch = understood?.interview ?? "";
    const r = await coach({ step: "ask", pitch, drill: results.map(({ question, content }) => ({ question, content })), transcript: pitch });
    if (!r || e !== epoch) return;
    if (typeof r.question !== "string" || !r.question.trim()) return add({ who: "error", text: "Coach unavailable: empty question" });
    question = r.question;
    answers = [];
    followUps = 0;
    sayBack = null;
    add({ who: "nischay", title: INTERVIEWERS[host.interview!.interviewer], text: question, english: true });
    set({ phase: "drill" });
  }

  // Two sub-steps per question: the Student's answer (sayBack null), then their English say-back.
  async function drill(text: string) {
    const e = epoch;
    if (!question) return ask();
    if (!sayBack) {
      const a = await coach({ step: "answer", question, transcript: [...answers, `Student: ${text}`].join("\n"), follow_ups: followUps, heard: text });
      if (!a || e !== epoch) return;
      answers.push(`Student: ${text}`);
      if (a.move === "follow_up") {
        followUps++;
        answers.push(`Nischay (follow-up): ${a.message}`);
        return add({ who: "nischay", text: a.display ?? a.message, say: a.message });
      }
      sayBack = { content: a.content, english: a.interview };
      return add({ who: "nischay", title: "Say it like this", ...line("nowYou"), extra: { text: a.interview, english: true } });
    }
    const s = await coach({ step: "score", transcript: text, heard: text, reference: sayBack.english });
    if (!s || e !== epoch) return;
    if (!s.attempt) return add({ who: "nischay", ...line("nowYou") }); // "okay", "what next?": not scored, not counted
    const { content } = sayBack;
    results.push({ question, content: content.score, strength: content.strength, improve: content.improve, sayBack: s.score });
    sayBack = null;
    question = ""; // a failed ask() retries the question; it never re-scores this say-back
    add({ who: "nischay", title: `Score: ${s.score}/5`, text: [s.strength, s.improve].filter(Boolean).join("\n\n"), english: true });
    if (results.length < MAX_DRILL_QUESTIONS) return ask();
    const report = buildReport({ role: host.interview!.role, interviewer: host.interview!.interviewer, pitch: understood?.interview ?? "", pitchScore, questions: results, storyScore: storyVal });
    set({ phase: "done", report });
    host.onReport?.(report);
  }

  // Sarvam transcript (native), or null to fall back to the browser's (no key, or Sarvam failed).
  // "refused": the server refused the Access Code (401, ADR 0016). The turn ends: a coach call would be refused too.
  let warnedFallback = false;
  // The call alone: no busy state, no note, so a Hands-free early clip can be sent while the Student may still talk.
  const sttCall = (blob: Blob, seconds: number) =>
    host.api.transcribe(blob, state.language, seconds, state.script, problemKeyOf(problem));
  async function transcribe(blob: Blob, seconds: number, call?: Promise<Reply>): Promise<{ text: string } | "refused" | null> {
    set({ busy: true });
    try {
      const r = await (call ?? sttCall(blob, seconds));
      if (r.status === 401) return "refused";
      if (r.status === 502) {
        console.warn("Transcription failed:", r.data?.error);
        // Once per session, softly: the Student only needs to know transcripts may be rougher.
        if (!warnedFallback) add({ who: "nischay", ...line("sttFallback") });
        warnedFallback = true;
      }
      const text = r.ok ? r.data?.transcript?.trim() : "";
      return text ? { text } : null;
    } catch {
      return null;
    } finally {
      set({ busy: false });
    }
  }

  // ---- mic: browser recognition as the fallback transcript, recorded audio for Sarvam.
  // auto (Hands-free): SILENCE_MS of quiet after speech stops the mic instead of a key release.
  function record(auto: boolean, fromInterrupt = false) {
    if (mic || state.busy) return;
    const myEpoch = epoch;
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    const canRecord = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
    if (!SR && !canRecord) return add({ who: "error", text: "Voice input needs Chrome or Edge." });
    let heard = "";
    let stopped = false;
    let denied = false;
    let recorder: MediaRecorder | undefined;
    const pressedAt = Date.now();
    let opened = false;
    let heardSpeech = false;
    let loudMs = 0;
    let quietSince = 0;
    let timedOut = false;
    // Hands-free: the transcript of the clip up to SPECULATE_MS of quiet; dropped if loud audio comes back.
    let wantEarly = false;
    let early: Promise<Reply> | null = null;
    const onLevel = (level: number) => {
      const now = Date.now();
      if (level >= SPEECH_LEVEL) {
        loudMs += 50;
        if (loudMs >= SPEECH_MS && !heardSpeech) {
          heardSpeech = true; // a keystroke or a cough isn't a turn
          set({ talking: true });
        }
        quietSince = now;
        wantEarly = false; // still billed and logged by the server, never used
        early = null;
      } else if (!heardSpeech && now - quietSince >= GAP_MS) {
        loudMs = 0; // separate clicks don't add up to speech; gaps between words are shorter than this
      } else if (heardSpeech && !stopped && now - quietSince >= SILENCE_MS) {
        mic?.stop();
      } else if (heardSpeech && !stopped && !wantEarly && !early && now - quietSince >= SPECULATE_MS && recorder?.state === "recording") {
        wantEarly = true;
        recorder.requestData(); // ondataavailable sends the clip so far
      }
    };

    const speech = SR ? new SR() : null;
    const speechDone = new Promise<void>((resolve) => {
      if (!speech) return resolve();
      speech.lang = LANGUAGES[state.language].browser;
      speech.continuous = true;
      speech.interimResults = true;
      speech.onresult = (e: any) => {
        heard = Array.from(e.results as ArrayLike<{ 0: { transcript: string } }>, (x) => x[0].transcript).join(" ");
      };
      speech.onerror = (e: any) => {
        if (e.error === "not-allowed") denied = true;
      };
      speech.onend = () => resolve();
      speech.start();
    });

    const audio: Promise<{ blob: Blob; peak: number; seconds: number } | null> = canRecord
      ? navigator.mediaDevices
          .getUserMedia({ audio: true })
          .then(
            (stream) =>
              new Promise<{ blob: Blob; peak: number; seconds: number }>((resolve) => {
                const chunks: Blob[] = [];
                const startedAt = Date.now(); // the recorder starts just below; `seconds` prices the clip
                const loudness = meter(stream, auto ? onLevel : undefined);
                recorder = new MediaRecorder(stream);
                recorder.ondataavailable = (e) => {
                  chunks.push(e.data);
                  if (!wantEarly || stopped) return;
                  wantEarly = false;
                  // its own length prices the call; every chunk from the start makes a valid webm
                  early = sttCall(new Blob(chunks, { type: recorder!.mimeType }), (Date.now() - startedAt) / 1000);
                  early.catch(() => {}); // a dropped call's failure isn't an unhandled rejection
                };
                recorder.onstop = () => {
                  const peak = loudness();
                  stream.getTracks().forEach((t) => t.stop());
                  const seconds = (Date.now() - startedAt) / 1000;
                  resolve({ blob: new Blob(chunks, { type: recorder!.mimeType }), peak, seconds });
                };
                recorder.start();
                if (stopped) recorder.stop(); // released before the mic opened
                else {
                  opened = true;
                  set({ listening: true, talking: !auto }); // only now, so the Student doesn't start talking into a closed mic
                }
              }),
          )
          .catch(() => {
            denied = true;
            return null;
          })
      : Promise.resolve(null);

    const limit = setTimeout(() => {
      timedOut = true;
      mic?.stop();
    }, MAX_UTTERANCE_MS);
    mic = {
      stop() {
        if (stopped) return;
        stopped = true;
        clearTimeout(limit);
        speech?.stop();
        if (recorder?.state === "recording") recorder.stop();
      },
    };
    if (!canRecord) set({ listening: true, talking: !auto });

    Promise.all([speechDone, audio]).then(async ([, rec]) => {
      mic = null;
      set({ listening: false, talking: false });
      if (myEpoch !== epoch) return; // Start over, a new language or Problem, or Hands-free off: drop the clip
      // Hands-free heard nothing: listen again after the time limit; a tap to stop just stops.
      // A meter that never ran (peak Infinity) can't tell, so that clip goes on as a hold would.
      if (auto && !heardSpeech && !denied && !heard.trim() && rec?.peak !== Infinity) return timedOut ? resume() : undefined;
      // a tap, or released before the mic opened: either way nothing usable was recorded
      const tap = !auto && (Date.now() - pressedAt < MIN_HOLD_MS || (canRecord && !opened && !denied));
      // Only pay Sarvam for clips that could contain speech; silence and taps go nowhere.
      const worthSending = !!rec?.blob.size && !tap && rec.peak >= SPEECH_LEVEL;
      // quiet since the early clip was sent: only quiet was added, so its transcript stands
      const sarvam = worthSending ? await transcribe(rec!.blob, rec!.seconds, early ?? undefined) : null;
      if (myEpoch !== epoch) return; // reset while Sarvam was transcribing
      // Code refused: the host asks for it again (the extension's card); Hands-free stops so it doesn't keep sending
      if (sarvam === "refused") return stopLoop();
      const text = sarvam?.text ?? heard.trim();
      if (text) {
        emptyRounds = 0;
        await hear(text);
      } else if (denied) return add({ who: "error", text: state.ui.micDenied });
      else if (tap) return fromInterrupt ? undefined : add({ who: "nischay", ...line("holdLonger") });
      // Hands-free: noise with no words (#53) adds nothing and listens again. After a few in a row it pauses and
      // shows the line once, unspoken (no longer looping), so steady noise isn't sent to Sarvam forever.
      else if (!auto) add({ who: "nischay", ...line("notHeard") });
      else if (++emptyRounds >= MAX_EMPTY_ROUNDS) {
        emptyRounds = 0;
        loop(false);
        add({ who: "nischay", ...line("notHeard") });
      }
      if (myEpoch === epoch) resume(); // no-op in hold-to-talk
    });
  }

  // Stops Hands-free too: the Student taps the mic to start talking again.
  function reset(language: Language, clearSaved = false, nextProblem?: Problem) {
    stopLoop();
    const prevKey = problemKeyOf(problem);
    if (clearSaved && !host.interview) {
      saveSeq.set(prevKey, (saveSeq.get(prevKey) ?? 0) + 1);
      pendingSaves.delete(prevKey);
      if (host.api.deleteSession) {
        pendingDeletes.add(prevKey);
        persistQueue = persistQueue
          .catch(() => {})
          .then(async () => {
            const r = await host.api.deleteSession!(prevKey);
            if (r?.ok) pendingDeletes.delete(prevKey);
          })
          .catch(() => {});
      }
    }
    turns = [];
    questionsAsked = 0;
    hintsGiven = 0;
    attempts = 0;
    understood = null;
    codeTurns = [];
    acceptedPrompted = false;
    lastApproaches = [];
    storyVal = pitchScore = followUps = 0;
    results = [];
    answers = [];
    question = "";
    sayBack = null;
    problem = nextProblem !== undefined ? nextProblem : host.problem?.();
    set(seed(freshState(language, problem, state.handsFree, script)));
  }

  // Hint button: same as saying its label (native to the coach, the chosen Script on screen); only meaningful while a Gap Question is open.
  // An open Hands-free mic is dropped first, so its clip can't become a second coach call.
  function askHint() {
    if (state.phase !== "gap" || state.busy) return;
    dropClip();
    const e = epoch;
    hear(native().askHint, state.ui.askHint).then(() => e === epoch && resume()); // not after Start over or minimise
  }

  function skipToCode() {
    if (state.phase !== "repeat" || state.busy || host.interview) return;
    stopLoop();
    set({ phase: "code" });
    persist();
  }

  async function askCodeHint(question?: string) {
    if (state.phase !== "code" || state.busy) return;
    unlock();
    dropClip();
    const q = question?.trim();
    if (q) {
      add({ who: "you", text: q });
      await runCodeHint(q);
    } else {
      add({ who: "you", text: state.ui.askHint });
      await runCodeHint(native().askHint);
    }
  }

  async function askAlternatives() {
    if (state.phase !== "code" || state.busy) return;
    unlock();
    dropClip();
    add({ who: "you", text: state.ui.otherApproaches });
    await runAlternatives(native().otherApproaches);
  }


  async function notifyCodeOutcome(outcome: { accepted?: boolean }) {
    if (!outcome?.accepted || state.phase !== "code" || acceptedPrompted || state.busy || disposed) return;
    const myEpoch = epoch;
    acceptedPrompted = true;
    const ok = await runAlternatives();
    if (!ok && !disposed && myEpoch === epoch) persist();
  }

  if (host.autoHydrate !== false && !host.interview) hydrate(problem);

  return {
    get state() {
      return state;
    },
    // Hold-to-talk: press and release. Hands-free: "my turn". A press starts the loop (it never starts on its own,
    // so a page load doesn't open the mic), and a press while Nischay speaks stops the voice and listens now.
    // While listening or thinking a press does nothing: silence ends the turn, and pauseHandsFree stops the loop.
    micDown: () => {
      unlock(); // every press is a tap (pointer or Space), so Nischay's later voice can play
      if (state.phase === "code") {
        const fromInterrupt = state.speaking;
        if (fromInterrupt) {
          silenced = state.busy && early.length > 0;
          hush();
          if (state.busy) return;
        }
        if (mic || state.busy) return;
        hush();
        return record(false, fromInterrupt);
      }
      if (state.handsFree) {
        if (!looping) {
          emptyRounds = 0;
          loop(true);
        }
        // the voice of a reply still arriving: its card is shown unspoken, then the mic opens (record waits while busy)
        if (state.speaking) silenced = state.busy && early.length > 0;
        hush();
        return record(true); // listening or busy: a no-op
      }
      if (mic || state.busy) return;
      hush();
      record(false);
    },
    pause: stopLoop, // the panel was minimised: Hands-free waits for the next press
    pauseHandsFree: pauseLoop, // the Pause button: a turn already sent is kept, its reply shown unspoken
    micUp: () => {
      if (!state.handsFree || state.phase === "code") mic?.stop();
    },
    // a button press shows as the Student's own message first; a spoken yes/no already did, via hear()
    accept: () => (add({ who: "you", text: state.ui.confirmYes }), accept()),
    // a plain "Student:" line, not a reply to the Restatement, so the coach's yes/no check can't fire on what follows (#101)
    reject: () => (add({ who: "you", text: state.ui.confirmNo }), turns.push(`Student: ${native().confirmNo}`), reject()),
    say,
    askHint,
    skipToCode,
    askCodeHint,
    askAlternatives,
    notifyCodeOutcome,
    setLanguage,
    setScript,
    setHandsFree,
    updateProblem,
    hydrate: () => hydrate(problem),
    restart: () => reset(state.language, true),
    note: add,
    dispose: () => {
      disposed = true;
      stopLoop();
    },
  };
}

// Hold Space to talk, except while typing in an input or code editor. Returns an unbind function.
export function bindSpaceKey(session: Session, target: Window = window) {
  const typing = (e: KeyboardEvent) =>
    e.composedPath().some((n) => n instanceof HTMLElement && n.matches("input, textarea, select, [contenteditable], .monaco-editor"));
  const down = (e: KeyboardEvent) => {
    if (e.code !== "Space" || typing(e)) return;
    e.preventDefault();
    if (!e.repeat) session.micDown();
  };
  const up = (e: KeyboardEvent) => {
    if (e.code !== "Space" || typing(e)) return;
    e.preventDefault();
    session.micUp();
  };
  target.addEventListener("keydown", down);
  target.addEventListener("keyup", up);
  return () => {
    target.removeEventListener("keydown", down);
    target.removeEventListener("keyup", up);
  };
}
