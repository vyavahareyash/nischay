# Nischay — Round 1 Visual Architecture & Technical Q&A

> **Round 1 Rubric:** Build depth **50%** · Live reliability **20%** · Voice-first flow **15%** · User fit for voice **15%**

---

## 1. 30-Second Pitch (Why Not an API Wrapper?)

* **One shared state machine** (`web/lib/session.ts`) powers both the web app and Chrome MV3 extension.
* **Code-enforced pedagogy (`gate()`):** Never trusts prompts alone; streams NDJSON sentences + `MediaSource` audio, injects Monaco comments across JS worlds (`main-world.js`), and cascades across **Sarvam → Gemini → Browser**.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Tab["leetcode.com Tab"]
    Content["content.ts\nShadow-DOM Panel + session.ts"] -->|"postMessage"| MW["main-world.js\nMonaco / CodeMirror"]
  end
  Content -->|"chrome.runtime"| BG["background.ts\nAPI Relay + Install ID"]
  BG -->|"X-Nischay-Install\nX-Nischay-Code"| Guard["Rate Limit (30/60s)\n+ Access Code (401)"]
  subgraph Server["Next.js Backend (Lightsail)"]
    Guard --> API["/api/coach · /api/transcribe · /api/speak"]
    API --> Coach["coach.ts\ngate() + fast paths"]
    API --> Voice["voice.ts\n3-Tier Cascade"]
  end
  Coach --> LLM["Gemini 3.5 Flash-Lite\n(or OpenAI-compat)"]
  Voice --> Sarvam["Sarvam AI\nsaaras:v4 · bulbul:v4"]
  Voice --> GVoice["Gemini Voice\nFallback"]
```

---

## 3. Core Architecture Diagrams (Quick-Recall)

### A. Code-Enforced Socratic State Machine (`gate()`)
> `propertyOrdering` forces `steps: [{ step, said }]` **before** `move`. `gate()` blocks premature `restate` in code.

```mermaid
stateDiagram-v2
  [*] --> explain
  explain --> gap: "gate() blocks incomplete restate (asked < 2)"
  explain --> confirm: "All core steps said -> restate"
  gap --> gap: "Follow-up gap (MAX_GAP_QUESTIONS = 2)"
  gap --> confirm: "Gap closed or MAX_HINTS = 2 -> restate"
  confirm --> confirm: "Correction / No, fix it"
  confirm --> repeat: "Confirmed -> Inject Pseudocode + Model English"
  repeat --> done: "Spoken Attempt -> 0-5 Score (MAX_ATTEMPTS = 3)"
```

### B. Gate-Aware NDJSON & Audio Streaming Architecture
> `/api/coach` streams sentences early—**unless** `gate()` is going to override an incomplete `restate`.

```mermaid
flowchart LR
  Gem["Gemini Stream"] --> Parser["spokenSentences()\nSplit on . ? ! । ॥"]
  Parser --> Check{"move == restate\n& step missing?"}
  Check -->|"Yes (Gate blocks)"| Hold["Hold speech;\nemit Gap Q / Hint"]
  Check -->|"No (Safe)"| NDJSON["Emit { speak } NDJSON\nper sentence"]
  NDJSON --> MS["Web: MediaSource MP3 Stream\n(Cached in memory = Rs 0 replay)"]
```

### C. 3-Tier Speech & LLM Fallback Cascade

```mermaid
flowchart LR
  Audio["Student Mic"] --> S_STT{"Sarvam saaras:v4\n(codemix + DSA_TERMS)"}
  S_STT -->|"OK"| Coach["Gemini / OpenAI-compat\nCoach + gate()"]
  S_STT -->|"Fail / No Key"| G_STT{"Gemini STT"}
  G_STT -->|"OK"| Coach
  G_STT -->|"Fail"| B_STT["Browser SpeechRecognition\n(Free)"] --> Coach
  Coach --> S_TTS{"Sarvam bulbul:v4\n(<= 800 chars)"}
  S_TTS -->|"Fail / No Key"| G_TTS{"Gemini TTS"}
  G_TTS -->|"Fail"| B_TTS["Browser speechSynthesis\n(Free)"]
```

### D. Hands-Free VAD & Pre-Flight Cost Gate (`session.ts`)
> Accidental taps (`< 300ms`) and quiet room noise (`< 0.015 RMS`) never hit `/api/transcribe`.

```mermaid
sequenceDiagram
  participant U as Student Mic
  participant VAD as session.ts (VAD + Gate)
  participant API as /api/transcribe & /api/coach
  participant TTS as Audio Output
  U->>VAD: Speech > 0.015 RMS for 250ms
  Note over VAD: Waits 1.2s silence (max 28s)
  VAD->>VAD: Check duration >= 300ms & peak > 0.015
  alt Noise or Tap
    VAD-->>U: Dropped locally (Rs 0 billed)
  else Valid Speech
    VAD->>API: Audio -> Transcript -> NDJSON {speak}
    API-->>TTS: Play Spoken Reply
    Note over VAD,TTS: Mic muted during playback (no echo)
    TTS-->>U: Resume Listening
  end
```

### E. Cross-World Chrome MV3 Editor Injection
> Isolated content scripts can't touch `window.monaco`, so `content.ts` bridges via `postMessage` to `main-world.js`.

```mermaid
flowchart LR
  UI["content.ts\n(Isolated World · Shadow DOM)"] -->|"window.postMessage"| MW["main-world.js\n(Page MAIN World)"]
  MW --> E1["window.monaco / React-fiber Monaco\n(pushUndoStop + # / // Comments)"]
  MW --> E2["Ace / CodeMirror 5 & 6\n/ Iframe / Textarea"]
```

### F. Security, Rate Limit & Cost Logging Pipeline

```mermaid
flowchart LR
  Req["POST /api/*"] --> RL{"rateLimit.ts\n30 req / 60s\n(install + IP)"}
  RL -->|"Over"| R429["429 Busy Card\n(or Browser Fallback)"]
  RL -->|"OK"| AC{"ACCESS_CODES\nCheck"}
  AC -->|"Bad"| R401["401 Ask Code"]
  AC -->|"OK"| Run["Run Provider +\nlogCost() to stdout"]
```

---

## 4. Fast Judge Q&A Cheat Sheet

| Judge Question | Crisp 1-Sentence Answer |
| :--- | :--- |
| **Why not Gemini Live / OpenAI Realtime?** | Sarvam `saaras:v4` (`codemix` + 36 `DSA_TERMS`) beats generic models on Indian accents, and separating `understand` from TTS lets `gate()` enforce pedagogy + cap TTS cost (`800 chars`). |
| **How do you stop LLM from writing code or skipping steps?** | [ADR 0004](../adr/0004-never-generate-code.md) restricts output to comments, `propertyOrdering` forces checklist evaluation first, and `gate()` blocks incomplete `restate` moves in code. |
| **What if Sarvam fails or runs out of ₹100 credit?** | `voice.ts` cascades automatically to **Gemini**, then **Browser** `SpeechRecognition`/`speechSynthesis` with zero crash. |
| **How does LeetCode editor injection preserve Undo?** | `main-world.js` runs in the page’s `MAIN` world, finds Monaco/CodeMirror, and wraps comment insertion with `pushUndoStop()`. |
| **What about noisy hostels or thinking pauses?** | `250ms` onset ignores keystrokes and `1.2s` silence handles pauses; if noisy, **Hold-to-Talk** (`Space`) is 1 click away (ML VAD is next on roadmap). |
| **Why is latency ~3.0–3.5s (and slower in extension)?** | `1.2s` is the intentional silence wait + ~2s STT/LLM; extension currently relays whole base64 blobs in `background.ts` instead of port-streaming like the web demo. |
| **What known gaps are you fixing next?** | (1) `"No, fix it"` confirmation state bug in `session.ts`, (2) adding SQLite persistence for Private Self-Mirror, (3) `600ms` speculative STT double-billing, (4) verifying CodeChef/HackerRank DOM selectors. |

---

## 5. Pre-Demo Live Checklist

- [ ] Disable uBlock / Brave Shields on LeetCode (can block Lightsail calls).
- [ ] Verify `ACCESS_CODES` is entered once and mic permission is granted.
- [ ] In loud rooms, switch **Hands-free OFF** and use **Hold-to-Talk** (`Space`).

---

## 6. In-Depth Technical Terms & Flows (For Live Judge Deep-Dives)

### 1. VAD (Voice Activity Detection)
* **What it is:** A browser-side audio detector in `web/lib/session.ts` that decides **when the student started speaking** and **when they finished**, without sending silent audio to paid Speech-to-Text APIs.
* **How Nischay does it:**
  * Measures mic loudness (RMS — Root Mean Square) against `SPEECH_LEVEL = 0.015`.
  * **Onset Guard (`SPEECH_MS = 250ms`):** Requires 250ms of continuous speech before marking a turn active—so a keyboard tap or cough doesn't trigger a recording.
  * **Thinking-Pause Window (`SILENCE_MS = 1200ms`):** Waits 1.2 seconds of quiet before stopping the recorder, giving students room to pause (*"umm… matlab…"*) mid-sentence.
  * **Pre-Flight Cost Gate (`MIN_HOLD_MS = 300ms`):** If a clip is shorter than 300ms or its peak loudness never crosses `0.015`, it is **dropped locally** and never billed to Sarvam.
  * **Hard Cap (`28s`) & Echo Guard:** Caps utterances at 28 seconds (under Sarvam's 30s sync limit) and mutes/drops the mic while Nischay's TTS plays so Nischay never transcribes its own voice.

### 2. Chrome MV3 (Manifest V3), Isolated World vs. Main World & Shadow DOM
* **What Chrome MV3 is:** Google Chrome's modern extension architecture (`extension/manifest.json`), which replaces persistent background pages with an event-driven **Service Worker** (`background.ts`) and enforces strict **Content Security Policy (CSP)** isolation.
* **Why we split `content.ts` and `main-world.js`:**
  * **`content.ts` (Isolated World):** Runs safely on `leetcode.com` to render Nischay's panel, but Chrome blocks isolated scripts from reading LeetCode's JavaScript variables (`window.monaco`).
  * **`main-world.js` (`"world": "MAIN"` in `manifest.json`):** Runs inside LeetCode's own JS context so it can locate `window.monaco` (or React-fiber Monaco, Ace, CodeMirror 5/6, iframes, `<textarea>`), insert `#` / `//` / `--` pseudocode comments, and call `pushUndoStop()` so `Ctrl+Z` still works.
  * **Bridge:** `content.ts` and `main-world.js` communicate via `window.postMessage`.
* **Shadow DOM (`attachShadow`):** `content.ts` mounts Nischay's UI inside a **Shadow DOM** boundary so LeetCode's CSS styles never break Nischay's layout (and Nischay's CSS never leaks onto LeetCode), paired with `clampPartition` to keep the panel docked cleanly on the right.

### 3. How We Call the APIs (End-to-End Request Flow)
* **Zero API Keys in the Browser ([ADR 0011](../adr/0011-hosted-backend-with-our-keys.md)):** The Chrome extension holds **no** Gemini or Sarvam keys.
* **Step-by-Step Relay:**
  1. `content.ts` (`session.ts`) triggers an action (e.g., transcribe audio, coach turn, or speak).
  2. It sends a `chrome.runtime` message to **`background.ts`** (the MV3 service worker).
  3. `background.ts` calls our hosted Next.js backend on **AWS Lightsail** (`API_BASE`, baked in at build time via `esbuild`), attaching two headers:
     * `X-Nischay-Install`: A random UUID generated once and stored in `chrome.storage.local` (for rate-limiting & cost grouping, not linked to identity).
     * `X-Nischay-Code`: The student's Access Code ([ADR 0016](../adr/0016-access-code-entered-once.md)).
  4. The Next.js API route (`/api/coach`, `/api/transcribe`, `/api/speak`) runs `rateLimit.ts` (`30 req / 60s` per `install + IP` → `429` if exceeded), validates `ACCESS_CODES` (`401` if invalid), calls **Sarvam** or **Gemini** using server-side env keys, and logs one JSON cost line (`logCost`) to stdout.

### 4. NDJSON Streaming & `MediaSource` Audio Piping
* **What NDJSON is (`application/x-ndjson`):** Newline-Delimited JSON—each line is a complete, independently parseable JSON object streamed over HTTP.
* **How `/api/coach` uses it:** As Gemini streams tokens, `spokenSentences()` in `coach.ts` watches for finished sentences (`. ? ! । ॥` followed by whitespace, ignoring decimals like `"1.5"`). Each finished sentence is emitted immediately as `{"speak":"..."}`—**except** when `move === "restate"`, which is held until `gate()` verifies every core step was said.
* **How `MediaSource` works (Web Demo):** Instead of waiting for the entire TTS audio file to finish generating, `streamed()` feeds incoming Sarvam MP3 chunks directly into an HTML5 `MediaSource` buffer so playback starts on the first sentence, while caching the full audio blob in memory (`voices`) for ₹0 replays. *(Note: `background.ts` in the extension currently relays whole base64 blobs, which is why upgrading it to port-streaming is a top priority.)*

### 5. Code-Enforced Stage Gate (`gate()` + `propertyOrdering`)
* **The Problem with Prompts Alone:** LLMs often jump ahead and summarize/solve a problem even when the student skipped a crucial step (like time complexity or edge cases).
* **How Nischay Prevents It:** Gemini's `understandSchema()` uses `propertyOrdering` so the model must output `steps: [{ step, said }]` *before* it outputs `move` or `message`. In `coach.ts`, `gate()` checks `u.steps.every(s => s.said)`. If any core step is `false` and `hints < MAX_HINTS (2)`, `gate()` **overrides `move: "restate"` in TypeScript** and forces a `question` (up to `MAX_GAP_QUESTIONS = 2`) or `hint`.

### 6. Deterministic Fast Paths & `epoch` Cancellation
* **`classifyRestatementReply()`:** When the student replies to a restatement with a short yes/no in any of 7 languages (`haan`, `aama`, `avunu`, `houdu`, `hyan`, etc.—Roman or native script), `coach.ts` resolves it in TypeScript with **zero LLM call** (guarding against questions and double negatives like `"galat nahi"`).
* **`epoch` Cancellation:** `session.ts` maintains an incrementing `epoch` counter. If the student hits *Start over*, changes language, or interrupts Nischay mid-turn, `epoch` increments and any slow in-flight STT/LLM/TTS response from the old `epoch` is silently discarded so stale audio never plays over a new turn.

### 7. 3-Tier Speech & LLM Fallbacks
* **STT (`voice.ts`):** Sarvam `saaras:v4` (`mode: "codemix"`, `DSA_TERMS` passed as `keyterms` so terms like *"hash map"* and *"sliding window"* aren't misheard) → **Gemini Multimodal STT** → **Browser `SpeechRecognition`**.
* **TTS (`voice.ts`):** Sarvam `bulbul:v4-flash` (refuses text `> 800 chars` in `sarvam.ts` to cap spend) → **Gemini `gemini-3.8-flash-lite-tts`** → **Browser `speechSynthesis`**.
* **LLM (`llm.ts`):** Gemini `gemini-3.5-flash-lite` or any OpenAI-compatible endpoint (`LLM_PROVIDER=openai` via `portableSchema()`).

---

## 7. End-to-End User Flows (Technical Execution Trace)

### A. Happy-Path Technical Flow (`explain → gap → confirm → repeat → done`)

```mermaid
sequenceDiagram
  autonumber
  participant User as Student (LeetCode Tab)
  participant Content as content.ts + session.ts
  participant BG as background.ts (MV3 Worker)
  participant API as Lightsail Next.js API
  participant MW as main-world.js (MAIN World)

  User->>Content: Tap Mic / Space (micDown) + Enter Access Code
  Content->>Content: host.problem() scrapes title & statement (200/6000 chars)
  Content->>Content: MediaRecorder + AnalyserNode (SPEECH_MS=250, SILENCE_MS=1200)
  User->>Content: Speaks approach in code-mixed Hinglish
  Content->>BG: chrome.runtime.sendMessage (Audio Blob, language, seconds)
  BG->>API: POST /api/transcribe (X-Nischay-Install, X-Nischay-Code)
  API-->>Content: { transcript, language } (Sarvam saaras:v4 codemix + DSA_TERMS)
  Content->>BG: POST /api/coach (Accept: application/x-ndjson, step: "understand")
  API->>API: Gemini JSON (propertyOrdering) -> gate() checks steps[].said
  API-->>Content: NDJSON { speak } sentences -> final { steps, move, message, pseudocode, interview }
  alt move === "question" (Gap found, asked < MAX_GAP_QUESTIONS=2)
    Content->>Content: state.phase = "gap" -> User answers -> re-runs /api/coach
  else move === "restate" (All core steps said)
    Content->>Content: state.phase = "confirm" -> Shows restated steps
    User->>Content: Says "Haan" or clicks Confirm (classifyRestatementReply -> "confirmed")
    Content->>MW: window.postMessage({ type: "NISCHAY_INSERT", pseudocode })
    MW->>MW: Injects # / // comments + pushUndoStop() in Monaco/CodeMirror
    Content->>API: POST /api/speak (Model Explanation <= 800 chars, Bulbul v4 Flash)
    API-->>Content: audio/mpeg (MediaSource stream on web / base64 on ext)
    Content->>Content: state.phase = "repeat" -> User speaks English attempt
    Content->>API: POST /api/coach (step: "score", { transcript, reference })
    API-->>Content: { attempt: true, score: 0..5, strength, improve } -> state.phase = "done"
  end
```

* **Phase 0 (`explain`):** `micDown()` calls `unlock()` (for HTML5 audio autoplay) and starts `MediaRecorder` + Web Audio `AnalyserNode`. Once speech exceeds `SPEECH_LEVEL = 0.015` RMS for `SPEECH_MS = 250ms` and then drops below for `SILENCE_MS = 1200ms` (up to `MAX_UTTERANCE_MS = 28s`), the clip passes the pre-flight gate (`duration >= 300ms` & `peak >= 0.015`) and hits `POST /api/transcribe`.
* **Phase 1 (`gap`):** `POST /api/coach` (`step: "understand"`) runs Gemini with `understandSchema()`. `propertyOrdering` forces `steps: [{ step, said }]` before `move`. If any core step has `said: false`, `gate()` overrides `restate` → `question` (max `MAX_GAP_QUESTIONS = 2`) or `hint` (max `MAX_HINTS = 2`).
* **Phase 2 (`confirm`):** When `gate()` allows `restate`, `state.phase` transitions to `"confirm"`. A spoken reply passes through `classifyRestatementReply()` (deterministic regex/keyword match across 7 languages with zero LLM cost) or falls back to `POST /api/coach`.
* **Phase 3 (`repeat` → `done`):** On `"confirmed"`, `accept()` dispatches `window.postMessage` to `main-world.js`, which writes comment lines into `window.monaco` (or React-fiber Monaco / Ace / CodeMirror) wrapped in `pushUndoStop()`. `POST /api/speak` voices `understood.interview`, and the student’s English rehearsal is scored via `POST /api/coach` (`step: "score"`, `MAX_ATTEMPTS = 3`).

---

### B. Stuck, Hint & Correction Technical Flow

```mermaid
flowchart LR
  Gap["state.phase === 'gap'"] -->|"askHint() or spoken 'pata nahi'"| CoachHint["/api/coach -> u.move === 'hint'\nhintsGiven++ (cap MAX_HINTS = 2)"]
  CoachHint -->|"At cap"| ForceRestate["gate() permits restate\n(fills unsaid steps)"]
  Confirm["state.phase === 'confirm'"] -->|"Spoken correction"| ReCoach["/api/coach appends Student turn\n-> returns updated restatement"]
  Confirm -->|"reject() button ('No, fix it')"| Clarify["Displays ui.whichPart\n(Known Issue #101: phase stays 'confirm')"]
```

* **Hint Escalation:** Clicking `askHint` or saying *"pata nahi"* / *"hint do"* increments `hintsGiven` (`coach.ts` / `session.ts`). Once `hintsGiven >= MAX_HINTS (2)`, `gate()` stops blocking `restate` so the student can never get trapped in an infinite questioning loop.
* **Conversation Memory:** Every turn is appended as `Student: ...` / `Nischay (question|hint|restatement): ...` and sent in `transcript` (capped at `8000 chars`) so Gemini never repeats an earlier gap question.

---

### C. Resilience, Rate-Limit & Fallback Technical Trace

```mermaid
flowchart TD
  Req["Session / API Event"] --> Noise{"duration < 300ms OR\npeakRMS < 0.015?"}
  Noise -->|"Yes"| Drop["Dropped in session.ts\n(Rs 0 billed, ui.micTooShort)"]
  Noise -->|"Empty STT x 3"| Pause["MAX_EMPTY_ROUNDS = 3\nstopLoop() pauses Hands-free"]
  Req --> Epoch{"epoch !== currentEpoch\n(Reset / Interrupt)?"}
  Epoch -->|"Yes"| Discard["Stale async reply discarded\n(no ghost audio playback)"]
  Req --> HTTP{"HTTP Status from\nLightsail API"}
  HTTP -->|"401"| Auth["Prompt Access Code again\n(no browser STT fallback)"]
  HTTP -->|"429 (coach)"| Busy["rateLimit.ts (30 req/60s)\nShows friendly ui.busy card"]
  HTTP -->|"502 / 402 / 503"| Cascade["voice.ts cascades:\nSarvam -> Gemini -> Browser Speech"]
```

* **`epoch` Concurrency Guard (`session.ts`):** Every session reset, language switch, or tap-to-interrupt increments `epoch`. Any in-flight `transcribe()`, `coach()`, or `speak()` promise checks `e === epoch` before mutating `state` or playing audio.
* **Provider Cascade (`voice.ts`):** Non-200 responses from Sarvam (`402` out of credit, `502` upstream error, `429` on `/api/transcribe` or `/api/speak`) automatically fall back to `geminiVoice.ts` and then to browser-native `SpeechRecognition` / `speechSynthesis` with a single once-per-session soft notice.



