(() => {
  // lib/session.ts
  var GREETING = {
    who: "nischay",
    text: "Problem samajh aaya? Apna approach bolo, jaise dost ko samjhate ho. Hindi, English, mix, sab chalega."
  };
  var initialState = { cards: [GREETING], phase: "explain", live: "", listening: false, busy: false, voiceLoading: null };
  var YES = /^(haan|han|ha|yes|yeah|sahi|correct|theek)\b/i;
  var NO = /^(nahi|nahin|nah|no)\b/i;
  var MAX_UTTERANCE_MS = 28e3;
  var MIN_HOLD_MS = 300;
  var SPEECH_LEVEL = 0.015;
  var MAX_GAP_QUESTIONS = 2;
  var HINT_REQUEST = "Hint do";
  function meter(stream) {
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    let peak = 0;
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      peak = Math.max(peak, Math.sqrt(sum / buf.length));
    }, 50);
    return () => {
      clearInterval(timer);
      const running = ctx.state === "running";
      ctx.close();
      return running ? peak : Infinity;
    };
  }
  function browserSay(text) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-IN";
    const v = speechSynthesis.getVoices().find((v2) => v2.lang.replace("_", "-") === "en-IN");
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  function createSession(host2) {
    let state = initialState;
    let turns = [];
    let questionsAsked = 0;
    let problem;
    let understood = null;
    let mic2 = null;
    const set = (patch) => {
      state = { ...state, ...patch };
      host2.onChange(state);
    };
    const add = (c) => set({ cards: [...state.cards, c] });
    const voices = /* @__PURE__ */ new Map();
    let playing = null;
    let sayId = 0;
    function hush() {
      sayId++;
      speechSynthesis.cancel();
      playing?.pause();
    }
    async function say(text) {
      hush();
      const id = sayId;
      if (!voices.has(text))
        voices.set(
          text,
          host2.api.speak(text).then((b) => b?.size ? URL.createObjectURL(b) : null).catch(() => null).then((url2) => {
            if (!url2) voices.delete(text);
            return url2;
          })
        );
      set({ voiceLoading: text });
      const url = await voices.get(text);
      if (state.voiceLoading === text) set({ voiceLoading: null });
      if (id !== sayId) return;
      if (!url) return browserSay(text);
      playing = new Audio(url);
      playing.play().catch(() => browserSay(text));
    }
    async function coach(body) {
      set({ busy: true });
      try {
        const r = await host2.api.coach({ ...body, problem });
        if (!r.ok) throw new Error(r.data?.error || `HTTP ${r.status}`);
        return r.data;
      } catch (e) {
        add({ who: "error", text: `Coach unavailable: ${e instanceof Error ? e.message : e}` });
        return null;
      } finally {
        set({ busy: false });
      }
    }
    async function understand() {
      const u = await coach({
        step: "understand",
        transcript: turns.join("\n"),
        questions_asked: questionsAsked
      });
      if (!u) return;
      understood = u;
      if (u.move === "question" && u.message && questionsAsked < MAX_GAP_QUESTIONS) {
        questionsAsked++;
        turns.push(`Nischay (question): ${u.message}`);
        add({ who: "nischay", text: u.message });
        return set({ phase: "gap" });
      }
      if (u.move !== "restate" && u.message) {
        turns.push(`Nischay (hint): ${u.message}`);
        add({ who: "nischay", title: u.move === "hint" ? "Hint" : void 0, text: u.message });
      }
      turns.push(`Nischay (restatement): ${u.restatement}`);
      add({ who: "nischay", title: "Maine yeh samjha", text: `${u.restatement}

Sahi hai? "Haan" ya "nahi" bolo.` });
      set({ phase: "confirm" });
    }
    function accept() {
      if (!understood) return;
      host2.writePseudocode(understood.pseudocode);
      add({ who: "nischay", title: "Interview mein aise bolo", text: understood.interview, speak: true });
      add({ who: "nischay", text: "Ab tum English mein bolo. Mic dabao aur same approach explain karo." });
      set({ phase: "repeat" });
    }
    const reject = () => add({ who: "nischay", text: "Kaunsa part galat hai? Bas woh part bolo." });
    async function hear(text) {
      add({ who: "you", text });
      if (state.phase === "explain") {
        problem = host2.problem();
        turns = [`Student: ${text}`];
        questionsAsked = 0;
        return understand();
      }
      if (state.phase === "gap") {
        turns.push(`Student: ${text}`);
        return understand();
      }
      if (state.phase === "confirm") {
        if (YES.test(text)) return accept();
        if (NO.test(text) && text.split(/\s+/).length < 3) return reject();
        turns.push(`Student (correction): ${text}`);
        return understand();
      }
      const s = await coach({ step: "score", transcript: text, reference: understood?.interview });
      if (s) add({ who: "nischay", title: `Score: ${s.score}/5`, text: `Strength: ${s.strength}
Improve: ${s.improve}` });
    }
    let warnedFallback = false;
    async function transcribe(blob) {
      set({ busy: true });
      try {
        const r = await host2.api.transcribe(blob);
        if (r.status === 502) {
          console.warn("Sarvam transcription failed:", r.data?.error);
          if (!warnedFallback)
            add({ who: "nischay", text: "Behtar transcription abhi nahi chal rahi, browser wali use kar raha hoon." });
          warnedFallback = true;
        }
        return r.ok ? r.data?.transcript?.trim() || null : null;
      } catch {
        return null;
      } finally {
        set({ busy: false });
      }
    }
    function micDown() {
      if (mic2 || state.busy) return;
      const w = window;
      const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
      const canRecord = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
      if (!SR && !canRecord) return add({ who: "error", text: "Voice input needs Chrome or Edge." });
      hush();
      let heard = "";
      let stopped = false;
      let denied = false;
      let recorder;
      const pressedAt = Date.now();
      let opened = false;
      const speech = SR ? new SR() : null;
      const speechDone = new Promise((resolve) => {
        if (!speech) return resolve();
        speech.lang = "en-IN";
        speech.continuous = true;
        speech.interimResults = true;
        speech.onresult = (e) => {
          heard = Array.from(e.results, (x) => x[0].transcript).join(" ");
          set({ live: heard });
        };
        speech.onerror = (e) => {
          if (e.error === "not-allowed") denied = true;
        };
        speech.onend = () => resolve();
        speech.start();
      });
      const audio = canRecord ? navigator.mediaDevices.getUserMedia({ audio: true }).then(
        (stream) => new Promise((resolve) => {
          const chunks = [];
          const loudness = meter(stream);
          recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (e) => chunks.push(e.data);
          recorder.onstop = () => {
            const peak = loudness();
            stream.getTracks().forEach((t) => t.stop());
            resolve({ blob: new Blob(chunks, { type: recorder.mimeType }), peak });
          };
          recorder.start();
          if (stopped) recorder.stop();
          else {
            opened = true;
            set({ listening: true });
          }
        })
      ).catch(() => {
        denied = true;
        return null;
      }) : Promise.resolve(null);
      const limit = setTimeout(() => mic2?.stop(), MAX_UTTERANCE_MS);
      mic2 = {
        stop() {
          if (stopped) return;
          stopped = true;
          clearTimeout(limit);
          speech?.stop();
          if (recorder?.state === "recording") recorder.stop();
        }
      };
      if (!canRecord) set({ listening: true });
      Promise.all([speechDone, audio]).then(async ([, rec]) => {
        set({ listening: false, live: "" });
        const tap = Date.now() - pressedAt < MIN_HOLD_MS || canRecord && !opened && !denied;
        const worthSending = !!rec?.blob.size && !tap && rec.peak >= SPEECH_LEVEL;
        const text = (worthSending ? await transcribe(rec.blob) : null) ?? heard.trim();
        mic2 = null;
        if (text) hear(text);
        else if (denied) add({ who: "error", text: "Mic permission chahiye. Browser mein allow karo." });
        else if (tap) add({ who: "nischay", text: "Mic ko dabake rakho jab tak bol rahe ho, phir chhodo." });
        else add({ who: "nischay", text: "Kuch sunai nahi diya. Thoda paas aake, thoda zor se bolo." });
      });
    }
    function restart() {
      hush();
      turns = [];
      questionsAsked = 0;
      understood = null;
      set(initialState);
    }
    const askHint = () => state.phase === "gap" && !state.busy && hear(HINT_REQUEST);
    return {
      get state() {
        return state;
      },
      micDown,
      micUp: () => mic2?.stop(),
      accept,
      reject,
      say,
      askHint,
      restart,
      note: add,
      dispose: () => {
        hush();
        mic2?.stop();
      }
    };
  }
  function bindSpaceKey(session2, target = window) {
    const typing = (e) => e.composedPath().some((n) => n instanceof HTMLElement && n.matches("input, textarea, [contenteditable], .monaco-editor"));
    const down = (e) => {
      if (e.code !== "Space" || typing(e)) return;
      e.preventDefault();
      if (!e.repeat) session2.micDown();
    };
    const up = (e) => {
      if (e.code !== "Space" || typing(e)) return;
      e.preventDefault();
      session2.micUp();
    };
    target.addEventListener("keydown", down);
    target.addEventListener("keyup", up);
    return () => {
      target.removeEventListener("keydown", down);
      target.removeEventListener("keyup", up);
    };
  }

  // ../extension/src/content.ts
  var send = (msg) => chrome.runtime.sendMessage(msg);
  var toDataUrl = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
  var api = {
    coach: (body) => send({ type: "coach", body }),
    transcribe: async (audio) => send({ type: "transcribe", audio: await toDataUrl(audio) }),
    speak: async (text) => {
      const r = await send({ type: "speak", text });
      return r.ok && r.audio ? (await fetch(r.audio)).blob() : null;
    }
  };
  function readProblem() {
    const title = document.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim();
    const statement = document.querySelector('[data-track-load="description_content"]')?.textContent ?? document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
    return { title, statement: statement.trim() };
  }
  var host = document.createElement("div");
  host.id = "nischay-root";
  document.documentElement.append(host);
  var root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
<style>
  :host { all: initial; }
  .panel { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 360px; max-height: 72vh;
    display: flex; flex-direction: column; background: #fff; color: #1d1d1b; border: 1px solid #e3e1da;
    border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.18); font: 14px/1.5 system-ui, -apple-system, sans-serif; }
  header { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid #e3e1da; }
  header strong { color: #d9480f; }
  header button { margin-left: auto; background: none; border: 0; color: #6b6a65; cursor: pointer; font: inherit; text-decoration: underline; }
  header button + button { margin-left: 4px; text-decoration: none; font-size: 18px; line-height: 1; }
  .feed { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; min-height: 120px; }
  .card { padding: 8px 12px; border-radius: 10px; max-width: 92%; white-space: pre-wrap; }
  .card h3 { margin: 0 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: #d9480f; }
  .card p { margin: 0; }
  .nischay { background: #f6f5f1; align-self: flex-start; }
  .you { background: #eef4ff; align-self: flex-end; }
  .live { opacity: .7; font-style: italic; }
  .error { background: #fdecea; align-self: stretch; max-width: 100%; }
  .speak { margin-top: 6px; padding: 4px 10px; border-radius: 6px; border: 1px solid #e3e1da; background: #fff; color: inherit; cursor: pointer; font: inherit; }
  .speak:disabled { opacity: .6; cursor: wait; }
  .actions { display: flex; gap: 8px; padding: 0 12px; }
  .actions button { flex: 1; padding: 8px; border-radius: 8px; border: 1px solid #e3e1da; background: #fff; color: inherit; cursor: pointer; font: inherit; }
  .mic { margin: 10px auto 12px; width: 96px; height: 96px; border-radius: 50%; border: 0; background: #d9480f; color: #fff;
    font: 600 13px system-ui, sans-serif; cursor: pointer; user-select: none; touch-action: none; display: flex;
    flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
  .mic small { font-weight: 400; font-size: 11px; opacity: .85; }
  .mic.on { box-shadow: 0 0 0 8px rgba(217,72,15,.3); }
  .mic:disabled { opacity: .5; cursor: wait; }
  button:focus-visible { outline: 2px solid #d9480f; outline-offset: 2px; }
  .min .feed, .min .actions, .min .mic { display: none; }
  @media (prefers-color-scheme: dark) {
    .panel { background: #1f1f1d; color: #ecebe6; border-color: #34332f; }
    header { border-color: #34332f; }
    .nischay { background: #161614; } .you { background: #1f2a3d; } .error { background: #3d1f1f; }
    .actions button, .speak { background: #1f1f1d; border-color: #34332f; }
  }
</style>
<section class="panel" aria-label="Nischay voice coach">
  <header><strong>Nischay</strong><span>Hinglish</span>
    <button id="restart">Start over</button><button id="min" aria-label="Minimise">\u2013</button></header>
  <div class="feed" aria-live="polite"></div>
  <div class="actions"></div>
  <button class="mic" aria-pressed="false"></button>
</section>`;
  var $ = (sel) => root.querySelector(sel);
  var panel = $(".panel");
  var feed = $(".feed");
  var actions = $(".actions");
  var mic = $(".mic");
  function cardEl(c, extra = "", voiceLoading = null) {
    const el = document.createElement("div");
    el.className = `card ${c.who} ${extra}`;
    if (c.title) el.append(Object.assign(document.createElement("h3"), { textContent: c.title }));
    el.append(Object.assign(document.createElement("p"), { textContent: c.text }));
    if (c.speak) {
      const loading = voiceLoading === c.text;
      const b = button(loading ? "Aawaz bana raha hoon\u2026" : "\u{1F50A} Suno", () => session.say(c.text));
      b.className = "speak";
      b.disabled = loading;
      el.append(b);
    }
    return el;
  }
  function button(label, onClick) {
    return Object.assign(document.createElement("button"), { textContent: label, onclick: onClick });
  }
  function render(s) {
    feed.replaceChildren(
      ...s.cards.map((c) => cardEl(c, "", s.voiceLoading)),
      ...s.live ? [cardEl({ who: "you", text: s.live }, "live")] : [],
      ...s.busy ? [cardEl({ who: "nischay", text: "Soch raha hoon\u2026" })] : []
    );
    feed.scrollTop = feed.scrollHeight;
    actions.replaceChildren(
      ...s.phase === "confirm" && !s.busy ? [button("Haan, sahi hai", session.accept), button("Nahi, fix karo", session.reject)] : [],
      ...s.phase === "gap" && !s.busy ? [button("Hint do", session.askHint)] : []
    );
    mic.classList.toggle("on", s.listening);
    mic.setAttribute("aria-pressed", String(s.listening));
    mic.disabled = s.busy;
    mic.replaceChildren(
      s.listening ? "Sun raha hoon\u2026" : s.busy ? "\u2026" : "Hold to speak",
      Object.assign(document.createElement("small"), { textContent: "or hold Space" })
    );
  }
  var session = createSession({
    api,
    problem: readProblem,
    writePseudocode: (steps) => window.postMessage({ nischay: "pseudocode", steps }, "*"),
    onChange: render
  });
  window.addEventListener("message", (e) => {
    if (e.source === window && e.data?.nischay === "pseudocode-failed")
      session.note({ who: "error", text: "LeetCode ka editor nahi mila, isliye pseudocode editor mein nahi gaya." });
  });
  var stop = () => session.micUp();
  mic.addEventListener("pointerdown", () => session.micDown());
  mic.addEventListener("pointerup", stop);
  mic.addEventListener("pointerleave", stop);
  mic.addEventListener("pointercancel", stop);
  mic.addEventListener("contextmenu", (e) => e.preventDefault());
  $("#restart").onclick = session.restart;
  $("#min").onclick = () => panel.classList.toggle("min");
  bindSpaceKey(session);
  render(session.state);
})();
