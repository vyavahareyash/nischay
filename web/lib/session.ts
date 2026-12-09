// The coaching session (phases, mic, transcription, voice), framework-free so the web page and the
// Chrome extension share it. Each host supplies only an Api, where the Problem comes from, and how
// Pseudocode reaches its editor. Terms are from GLOSSARY.md.
import { DEFAULT_LANGUAGE, LANGUAGES, isLanguage, uiFor, type Language, type Ui } from "./languages";
import { SHARE_PROBLEM } from "./problem";

// speak: shows a Listen button. english: spoken with the English voice (Model Explanation, Explanation Score), not the Language Mix.
export type Card = { who: "nischay" | "you" | "error"; title?: string; text: string; speak?: boolean; english?: boolean };
export type Phase = "explain" | "gap" | "confirm" | "repeat" | "done";
// The Stage shown in the stepper, as an index into ui.stages: Approach, Interview English, Code.
export const stageOf = (p: Phase) => (p === "repeat" ? 1 : p === "done" ? 2 : 0);
export type Problem = { title: string; statement: string };

export function cleanStatement(raw: string): string {
  if (!raw) return "";
  const cut = raw.split(/\b(?:Example\s*1|Examples|Constraints)\b/i)[0].trim();
  if (cut) {
    return cut.length > 500 ? cut.slice(0, 500).trim() + "…" : cut;
  }
  return raw.length > 500 ? raw.slice(0, 500).trim() + "…" : raw.trim();
}

export function greetingCard(ui: Ui, problem?: Problem): Card {
  if (!problem || (!problem.title && !problem.statement)) {
    return { who: "nischay", text: ui.greeting };
  }

  const title = problem.title.trim();
  const statement = cleanStatement(problem.statement);

  let text = "";
  if (title && statement) {
    text = `Problem: ${title}\n\n"${statement}"\n\n${ui.greeting}`;
  } else if (title) {
    text = `Problem: ${title}\n\n${ui.greeting}`;
  } else if (statement) {
    text = `Problem Statement:\n"${statement}"\n\n${ui.greeting}`;
  } else {
    text = ui.greeting;
  }

  return {
    who: "nischay",
    title: title ? `Problem: ${title}` : undefined,
    text,
  };
}

// voiceLoading: the text whose voice is being fetched, so its card shows a loading button
export type State = {
  cards: Card[];
  phase: Phase;
  live: string;
  listening: boolean;
  speaking: boolean; // Nischay's voice is playing or being fetched: the mic stays closed
  busy: boolean;
  voiceLoading: string | null;
  language: Language;
  ui: Ui; // every fixed line the Student sees: their Language Mix if it has a reviewed set, else English
  handsFree: boolean; // silence ends the turn and listening resumes on its own (ADR 0012); off: hold-to-talk
};
// move: ask one Gap Question, give a Hint (then restate), or restate directly. After a Restatement,
// "confirmed"/"rejected" mean the Student's reply was only a yes/no, in whatever language.
type Understanding = {
  move: "question" | "hint" | "restate" | "confirmed" | "rejected";
  message: string;
  restatement: string;
  pseudocode: string[];
  interview: string;
};
type Reply = { ok: boolean; status: number; data: any };

export type Api = {
  coach(body: object): Promise<Reply>;
  transcribe(audio: Blob, language: Language, seconds: number): Promise<Reply>;
  speak(text: string, language: Language): Promise<Blob | null>;
  // Real-time speech-to-text (ADR 0012 stage 2): stream 16 kHz PCM, get live captions and Sarvam's end of turn.
  // error: the socket failed or is switched off; Hands-free goes on over HTTP.
  listen?(language: Language, on: Listener): { send(pcm: Int16Array): void; close(): void };
};
export type Listener = { partial(text: string): void; final(text: string): void; error(): void };

export type Host = {
  api: Api;
  problem(): Problem | undefined; // undefined: the server's demo Problem
  writePseudocode(steps: string[], title?: string): void;
  onChange(state: State): void;
};

export type Session = ReturnType<typeof createSession>;

const freshState = (language: Language, problem?: Problem, handsFree = true): State => ({
  cards: [greetingCard(uiFor(language), problem)],
  phase: "explain",
  live: "",
  listening: false,
  speaking: false,
  busy: false,
  voiceLoading: null,
  language,
  ui: uiFor(language),
  handsFree,
});
export const initialState = freshState(DEFAULT_LANGUAGE);

// The chosen language and Hands-free choice live in the browser only (ADR 0003, ADR 0007).
const LANGUAGE_KEY = "nischay.language";
const HANDS_FREE_KEY = "nischay.handsFree";

export const SILENCE_MS = 1200; // Hands-free: this much quiet after speech ends the turn (shorter pauses don't)
const REALTIME_GRACE_MS = 1500; // with real-time STT Sarvam ends the turn; the meter waits this much longer as a safety net
const SPEECH_MS = 250; // Hands-free: this much loud audio counts as speech…
const GAP_MS = 300; // …if no quiet stretch this long breaks it up

const MAX_UTTERANCE_MS = 28_000; // Sarvam's sync API takes ≤ 30 s
const MIN_HOLD_MS = 300; // shorter is a tap, not speech ("haan" alone takes ~300 ms)
// Peak RMS (0–1) below this is room noise, not speech. Chrome's auto-gain puts speech around 0.05–0.3.
const SPEECH_LEVEL = 0.015;
export const MAX_GAP_QUESTIONS = 2; // then a Hint, so a stuck Student is never questioned in a loop
const PASS_SCORE = 4;
const MAX_ATTEMPTS = 3; // then on to Code anyway, so the Student is never scored in a loop

// headers: sent with every request (the extension adds its install ID, ADR 0011)
export const fetchApi = (base = "", headers: Record<string, string> = {}): Api => ({
  async coach(body) {
    const r = await fetch(`${base}/api/coach`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
  },
  async transcribe(audio, language, seconds) {
    const body = new FormData();
    body.append("audio", audio);
    body.append("language", language);
    body.append("seconds", String(seconds)); // the server prices speech-to-text by it (ADR 0013)
    const r = await fetch(`${base}/api/transcribe`, { method: "POST", headers, body });
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
  },
  async speak(text, language) {
    const r = await fetch(`${base}/api/speak`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
    });
    return r.ok ? r.blob() : null;
  },
  listen(language, on) {
    const url = new URL(`${base}/api/listen`, globalThis.location?.href);
    url.protocol = url.protocol.replace("http", "ws");
    url.search = new URLSearchParams({ language, install: headers["X-Nischay-Install"] ?? "" }).toString();
    const ws = new WebSocket(url);
    const early: Int16Array[] = []; // audio from before the socket opened: the start of the sentence
    let closed = false;
    ws.onopen = () => early.splice(0).forEach((pcm) => ws.send(pcm));
    ws.onmessage = (e) => {
      try {
        const m = JSON.parse(e.data);
        if (m.event === "transcript.partial") on.partial(m.text ?? "");
        else if (m.event === "transcript.final") on.final(m.text ?? "");
        else if (m.event === "error" && m.is_fatal) ws.close();
      } catch {} // not JSON: ignore
    };
    ws.onclose = ws.onerror = () => {
      if (!closed) on.error();
      closed = true;
    };
    return {
      send(pcm) {
        if (ws.readyState === WebSocket.OPEN) ws.send(pcm);
        else if (ws.readyState === WebSocket.CONNECTING) early.push(pcm);
      },
      close() {
        closed = true;
        ws.close();
      },
    };
  },
});

// Tracks the loudest moment of a mic stream; call the returned function to stop and read it.
// onLevel gets the loudness every 50 ms (Hands-free turn detection).
// If the audio graph can't run (suspended context), returns Infinity so the clip is never wrongly skipped.
// onPcm gets the mic as 16 kHz 16-bit mono (real-time speech-to-text).
function meter(stream: MediaStream, onLevel?: (level: number) => void, onPcm?: (pcm: Int16Array) => void): () => number {
  const ctx = new AudioContext();
  ctx.resume().catch(() => {}); // Hands-free opens the mic without a click
  const analyser = ctx.createAnalyser();
  const source = ctx.createMediaStreamSource(stream);
  source.connect(analyser);
  if (onPcm) {
    // shortcut: ScriptProcessor is deprecated (an AudioWorklet needs a module URL LeetCode's page rules may block);
    // switch to a worklet if Chrome drops it or once the extension's own worklet URL is checked on LeetCode
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const ratio = ctx.sampleRate / 16000;
    proc.onaudioprocess = (e) => {
      const input = e.inputBuffer.getChannelData(0);
      const out = new Int16Array(Math.floor(input.length / ratio));
      for (let i = 0; i < out.length; i++) {
        // average each window down to one sample, so 48 kHz highs don't fold into the speech band
        const from = Math.floor(i * ratio);
        const to = Math.min(Math.floor((i + 1) * ratio), input.length);
        let sum = 0;
        for (let j = from; j < to; j++) sum += input[j];
        out[i] = Math.max(-1, Math.min(1, sum / (to - from || 1))) * 0x7fff;
      }
      onPcm(out);
    };
    source.connect(proc);
    proc.connect(ctx.destination); // Chrome runs a ScriptProcessor only while it's connected; its output is silence
  }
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

// A short tone so the Student knows Hands-free heard the end of their turn.
function chime() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.frequency.value = 660;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
    setTimeout(() => ctx.close(), 200); // not onended: a suspended context never ends the tone
  } catch {} // no audio output: the mic button turning off is the cue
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
  try {
    saved = localStorage.getItem(LANGUAGE_KEY);
    savedHandsFree = localStorage.getItem(HANDS_FREE_KEY);
  } catch {}
  let problem = host.problem?.();
  let state = freshState(isLanguage(saved) ? saved : DEFAULT_LANGUAGE, problem, savedHandsFree !== "false");
  // The whole conversation about the Approach, so the coach sees its own questions and never repeats them.
  let turns: string[] = [];
  let questionsAsked = 0;
  let attempts = 0;
  let understood: Understanding | null = null;
  let mic: { stop(): void } | null = null;
  // Bumped by Start over, a language change, a new Problem and Hands-free off: a clip recorded before is
  // dropped and the listening loop doesn't resume, so there's no ghost mic.
  let epoch = 0;
  // Hands-free is running: set by a mic press or the toggle, cleared by Start over, minimise and toggle-off.
  // A reply arriving after it's cleared is shown, but not spoken, and doesn't reopen the mic.
  let looping = false;
  let disposed = false;
  // shortcut: one socket failure turns real-time STT off for the session (no retry); retry per turn with a
  // backoff once the Vercel logs show failures are passing blips rather than the flag being off
  let realtime = true;

  const set = (patch: Partial<State>) => {
    state = { ...state, ...patch };
    host.onChange(state);
  };
  const add = (c: Card) => {
    set({ cards: [...state.cards, c] });
    // Hands-free: every Nischay reply is spoken, in order (LATENCY.md: SPEAK_ALL = true)
    if (state.handsFree && looping && c.who === "nischay") enqueue(c.text, c.english ? "english" : state.language);
  };

  function setLanguage(l: Language) {
    if (!isLanguage(l)) return;
    try {
      localStorage.setItem(LANGUAGE_KEY, l);
    } catch {} // private window etc.: the choice just isn't remembered
    reset(l);
  }

  function updateProblem(p?: Problem) {
    if (!p) return;
    const same = problem?.title === p.title && problem?.statement === p.statement;
    problem = p;
    if (same) return;
    if (turns.length === 0 && state.phase === "explain") set({ cards: [greetingCard(state.ui, problem)] });
    else reset(state.language); // mid-session: the conversation was about another Problem
  }

  function setHandsFree(on: boolean) {
    try {
      localStorage.setItem(HANDS_FREE_KEY, String(on));
    } catch {}
    set({ handsFree: on });
    if (on) {
      unlock(); // the toggle is a tap: later replies can play
      looping = true;
      resume();
    } else stopLoop();
  }

  // Close the mic and throw away what it recorded.
  function dropClip() {
    epoch++;
    mic?.stop();
  }

  function stopLoop() {
    looping = false;
    hush();
    dropClip();
  }

  // Hands-free: listen again, unless the session is over, busy, speaking, or just failed (no tight retry loop).
  function resume() {
    if (!disposed && looping && state.handsFree && !state.busy && !state.speaking && state.phase !== "done" && state.cards.at(-1)?.who !== "error")
      record(true);
  }

  // ---- voice output: on the Student's request, or every reply in Hands-free. Sarvam, cached per text and
  // language in memory for the tab's lifetime so replaying any card isn't billed twice; browser voice as fallback
  const voices = new Map<string, Promise<string | null>>();
  const queue: { text: string; language: Language }[] = [];
  let sayId = 0;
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
    queue.length = 0;
    if (state.speaking) set({ speaking: false });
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
    queue.push({ text, language });
    if (!state.speaking) next();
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
    const key = `${v.language}:${v.text}`;
    if (!voices.has(key))
      voices.set(
        key,
        host.api
          .speak(v.text, v.language)
          .then((b) => (b?.size ? URL.createObjectURL(b) : null))
          .catch(() => null)
          .then((url) => {
            if (!url) voices.delete(key); // retry next time instead of caching a failure
            return url;
          }),
      );
    set({ voiceLoading: v.text });
    const url = await voices.get(key);
    if (state.voiceLoading === v.text) set({ voiceLoading: null });
    if (id !== sayId) return; // mic pressed or restarted while fetching
    if (!url) return browserSay(v.text, v.language, done);
    player.src = url;
    player.onended = done;
    // Not after a press or a reset: pausing makes play() reject, and the old text must not be spoken then
    player.play().catch(() => id === sayId && browserSay(v.text, v.language, done));
  }

  // ---- coaching
  async function coach(body: { step: "understand" | "score"; transcript: string; [k: string]: unknown }) {
    set({ busy: true });
    try {
      const r = await host.api.coach({ ...body, problem, language: state.language });
      if (r.status === 429) {
        add({ who: "nischay", text: state.ui.busy }); // our API is rate limited: a friendly line, not an error
        return null;
      }
      if (!r.ok) throw new Error(r.data?.error || `HTTP ${r.status}`);
      return r.data;
    } catch (e) {
      add({ who: "error", text: `Coach unavailable: ${e instanceof Error ? e.message : e}` });
      return null;
    } finally {
      set({ busy: false });
    }
  }

  // One line per step, so every step becomes exactly one comment line in any editor
  const writePseudocode = (steps: string[]) =>
    host.writePseudocode(steps.map((s) => s.replace(/\s+/g, " ").trim()), problem?.title);

  async function understand() {
    const u: Understanding | null = await coach({
      step: "understand",
      transcript: turns.join("\n"),
      questions_asked: questionsAsked,
    });
    if (!u) return;
    if (state.phase === "confirm" && understood) {
      if (u.move === "confirmed") return accept(); // keeps the Pseudocode the Student just agreed to
      if (u.move === "rejected") return reject();
    }
    const restatement = u.restatement?.trim() ?? "";
    if (u.move === "question" && u.message) {
      const shareProblem = u.message.trim() === SHARE_PROBLEM; // not a Gap Question: no count, no Hint button
      if (shareProblem || questionsAsked < MAX_GAP_QUESTIONS) {
        if (!shareProblem) questionsAsked++;
        turns.push(`Nischay (question): ${u.message}`);
        add({ who: "nischay", text: u.message });
        return set({ phase: shareProblem ? "explain" : "gap" });
      }
      // past the cap: said as a Hint below
    }
    // A Hint, or a question past the cap: say it, then move on to the Restatement when one exists.
    if ((u.move === "hint" || u.move === "question") && u.message) {
      turns.push(`Nischay (hint): ${u.message}`);
      add({ who: "nischay", title: state.ui.hintTitle, text: u.message });
      // With a Restatement coming, the confirmation writes the Pseudocode: writing it here too would put two blocks in the editor
      if (!restatement && u.pseudocode?.length) writePseudocode(u.pseudocode);
    }
    // Nothing to confirm (or a yes/no with nothing awaiting it): the Student keeps explaining
    if (!restatement || u.move === "confirmed" || u.move === "rejected") return set({ phase: "explain" });
    understood = u;
    turns.push(`Nischay (restatement): ${u.restatement}`);
    add({ who: "nischay", title: state.ui.restated, text: `${u.restatement}\n\n${state.ui.confirmAsk}` });
    set({ phase: "confirm" });
  }

  function accept() {
    if (!understood) return;
    writePseudocode(understood.pseudocode);
    attempts = 0;
    add({ who: "nischay", title: state.ui.interviewTitle, text: understood.interview, speak: true, english: true });
    add({ who: "nischay", text: state.ui.nowYou });
    set({ phase: "repeat" });
  }

  const reject = () => add({ who: "nischay", text: state.ui.whichPart });

  async function hear(text: string) {
    add({ who: "you", text });
    if (state.phase === "explain") {
      if (turns.length === 0) {
        problem = host.problem(); // read now: on LeetCode the student may have navigated to another Problem
        questionsAsked = 0;
      }
      turns.push(`Student: ${text}`);
      return understand();
    }
    if (state.phase === "gap") {
      turns.push(`Student: ${text}`);
      return understand();
    }
    if (state.phase === "confirm") {
      // yes, no, or a correction, in any language: the coach decides (ADR 0007)
      turns.push(`Student (reply to restatement): ${text}`);
      return understand();
    }
    if (state.phase === "done") return add({ who: "nischay", text: state.ui.done });
    const s = await coach({ step: "score", transcript: text, reference: understood?.interview });
    if (!s) return;
    if (!s.attempt) return add({ who: "nischay", text: state.ui.nowYou }); // "okay", "what next?": not scored
    attempts++;
    add({ who: "nischay", title: `Score: ${s.score}/5`, text: `Strength: ${s.strength}\nImprove: ${s.improve}`, english: true });
    if (s.score >= PASS_SCORE || attempts >= MAX_ATTEMPTS) {
      add({ who: "nischay", text: state.ui.done });
      set({ phase: "done" });
    }
  }

  // Sarvam transcript, or null to fall back to the browser's (no key, or Sarvam failed).
  let warnedFallback = false;
  async function transcribe(blob: Blob, seconds: number): Promise<string | null> {
    set({ busy: true });
    try {
      const r = await host.api.transcribe(blob, state.language, seconds);
      if (r.status === 502) {
        console.warn("Transcription failed:", r.data?.error);
        // Once per session, softly: the Student only needs to know transcripts may be rougher.
        if (!warnedFallback) add({ who: "nischay", text: state.ui.sttFallback });
        warnedFallback = true;
      }
      return r.ok ? r.data?.transcript?.trim() || null : null;
    } catch {
      return null;
    } finally {
      set({ busy: false });
    }
  }

  // ---- mic: browser recognition for the live preview + fallback, recorded audio for Sarvam.
  // auto (Hands-free): SILENCE_MS of quiet after speech stops the mic instead of a key release.
  function record(auto: boolean) {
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
    // Hands-free with real-time STT: Sarvam's captions replace the browser's, and its final transcript ends the turn
    let rtText = "";
    let rtCaptions = false;
    const rt =
      auto && realtime && host.api.listen
        ? host.api.listen(state.language, {
            partial(t) {
              if (!t || stopped) return;
              rtCaptions = true;
              set({ live: t });
            },
            final(t) {
              if (!t.trim() || stopped) return; // noise: keep listening
              rtText = t.trim();
              chime();
              mic?.stop();
            },
            error() {
              realtime = false;
              rtDown = true;
              rtCaptions = false; // the browser's captions take over for the rest of the turn
            },
          })
        : null;
    let rtDown = !rt;
    const onLevel = (level: number) => {
      const now = Date.now();
      if (level >= SPEECH_LEVEL) {
        loudMs += 50;
        if (loudMs >= SPEECH_MS) heardSpeech = true; // a keystroke or a cough isn't a turn
        quietSince = now;
      } else if (!heardSpeech && now - quietSince >= GAP_MS) {
        loudMs = 0; // separate clicks don't add up to speech; gaps between words are shorter than this
      } else if (heardSpeech && !stopped && now - quietSince >= SILENCE_MS + (rtDown ? 0 : REALTIME_GRACE_MS)) {
        chime();
        mic?.stop();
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
        if (!rtCaptions) set({ live: heard });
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
                const loudness = meter(stream, auto ? onLevel : undefined, rt ? (pcm) => rtDown || rt.send(pcm) : undefined);
                recorder = new MediaRecorder(stream);
                recorder.ondataavailable = (e) => chunks.push(e.data);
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
                  set({ listening: true }); // only now, so the Student doesn't start talking into a closed mic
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
        rt?.close();
        speech?.stop();
        if (recorder?.state === "recording") recorder.stop();
      },
    };
    if (!canRecord) set({ listening: true });

    Promise.all([speechDone, audio]).then(async ([, rec]) => {
      mic = null;
      set({ listening: false, live: "" });
      if (myEpoch !== epoch) return; // Start over, a new language or Problem, or Hands-free off: drop the clip
      // Hands-free heard nothing: listen again after the time limit; a tap to stop just stops.
      // A meter that never ran (peak Infinity) can't tell, so that clip goes on as a hold would.
      if (auto && !rtText && !heardSpeech && !denied && !heard.trim() && rec?.peak !== Infinity) return timedOut ? resume() : undefined;
      // a tap, or released before the mic opened: either way nothing usable was recorded
      const tap = !auto && (Date.now() - pressedAt < MIN_HOLD_MS || (canRecord && !opened && !denied));
      // Only pay Sarvam for clips that could contain speech; silence and taps go nowhere. A real-time transcript is already paid for.
      const worthSending = !rtText && !!rec?.blob.size && !tap && rec.peak >= SPEECH_LEVEL;
      const text = rtText || ((worthSending ? await transcribe(rec!.blob, rec!.seconds) : null) ?? heard.trim());
      if (myEpoch !== epoch) return; // reset while Sarvam was transcribing
      if (text) await hear(text);
      else if (denied) return add({ who: "error", text: state.ui.micDenied });
      else if (tap) return add({ who: "nischay", text: state.ui.holdLonger });
      else add({ who: "nischay", text: state.ui.notHeard });
      if (myEpoch === epoch) resume(); // no-op in hold-to-talk
    });
  }

  // Stops Hands-free too: the Student taps the mic to start talking again.
  function reset(language: Language) {
    stopLoop();
    turns = [];
    questionsAsked = 0;
    attempts = 0;
    understood = null;
    problem = host.problem?.();
    set(freshState(language, problem, state.handsFree));
  }

  // Hint button: same as saying its label; only meaningful while a Gap Question is open.
  // An open Hands-free mic is dropped first, so its clip can't become a second coach call.
  function askHint() {
    if (state.phase !== "gap" || state.busy) return;
    dropClip();
    const e = epoch;
    hear(state.ui.askHint).then(() => e === epoch && resume()); // not after Start over or minimise
  }

  return {
    get state() {
      return state;
    },
    // Hold-to-talk: press and release. Hands-free: a press starts listening (the loop never starts on its
    // own, so a page load doesn't open the mic), or ends the turn now. Only a press stops Nischay's voice.
    micDown: () => {
      unlock(); // every press is a tap (pointer or Space), so Nischay's later voice can play
      if (state.handsFree && mic) return mic.stop();
      if (mic || state.busy) return;
      hush();
      looping = state.handsFree;
      record(state.handsFree);
    },
    pause: stopLoop, // the panel was minimised: Hands-free waits for the next press
    micUp: () => {
      if (!state.handsFree) mic?.stop();
    },
    accept,
    reject,
    say,
    askHint,
    setLanguage,
    setHandsFree,
    updateProblem,
    restart: () => reset(state.language),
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
