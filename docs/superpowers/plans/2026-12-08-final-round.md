# Final Round (Hosted, Hands-free, Costed) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** For the Dec 13 final, a student installs the extension, opens a LeetCode problem and just talks. No keys, and replies are spoken aloud. We know what each session costs us; the Student never sees it.

**Architecture:**
- The existing Next.js routes (`/api/coach`, `/api/transcribe`, `/api/speak`) run on Vercel with our keys. The extension's background worker relays the panel's calls to them ([ADR 0011](../../adr/0011-hosted-backend-with-our-keys.md)).
- `web/lib/session.ts` gains a Hands-free mode:
  1. the existing loudness meter treats 1.2 s of quiet as the end of the turn;
  2. a short tone confirms the student was heard;
  3. every Nischay reply is spoken;
  4. listening resumes when the voice ends ([ADR 0012](../../adr/0012-hands-free-pipeline-not-gemini-live.md)).
- The server prices every call and logs one JSON cost line per call. The cost is read from the Vercel logs and the provider dashboards, never shown in the panel ([ADR 0013](../../adr/0013-session-cost-tracking.md)).

**Tech Stack:** Next.js 15 route handlers on Vercel, `@vercel/firewall`, `@google/genai`, Sarvam REST (`saaras:v4`, `bulbul:v4-flash`), Chrome MV3 extension bundled by esbuild, Playwright for all tests.

**Spec:** [docs/research/final-round-architecture.md](../../research/final-round-architecture.md), plus ADRs 0011–0013. Read all four before starting.

## Global Constraints

- `main` is protected: one feature branch per task (or a group of tasks), a PR with `gh pr create`, and CI green (typecheck, lint, extension bundle check, `npm test`).
- After any change in `extension/src/` or `web/lib/`, run `cd web && npm run build:extension` and commit the bundle. CI fails on a stale bundle.
- Tests run with no real keys (`GEMINI_API_KEY: ""` in the Playwright config). Every provider call is mocked.
- **LeetCode is the only target site.** Leave the HackerRank and CodeChef readers alone; don't extend them.
- Values:

| Constant | Value |
|---|---|
| Production domain | `https://nischay-sage.vercel.app` (assigned by Vercel) |
| `SILENCE_MS` | `1200` |
| `MAX_UTTERANCE_MS` | `28_000` (unchanged) |
| Rate-limit rule IDs | `nischay-api` (install ID + IP, 30 / 60 s). `nischay-api-ip` was dropped: Hobby allows one rate-limit rule |
| Install-ID header | `X-Nischay-Install` |

- Prices in `web/lib/cost.ts`, as checked on 8 Dec 2026:

| Item | Price |
|---|---|
| Gemini input | $0.30 per million tokens |
| Gemini output, thinking tokens included | $2.50 per million tokens |
| Sarvam STT | ₹0.49 per minute |
| Sarvam TTS | ₹2.00 per 1,000 characters |
| Exchange rate | ₹85 per $ |

- Copy uses the terms in GLOSSARY.md: Student, Hands-free, Session Cost, Model Explanation and so on.
- Never send silence to Sarvam. Never write code into the editor. Never add a database.

## Review Focus

1. **Nischay hearing itself.** In Hands-free mode the mic must be closed while Nischay speaks, or it transcribes its own voice and loops. → Task 4 test: "Hands-free: no listening while Nischay speaks".
2. **Mid-sentence pauses.** A pause shorter than `SILENCE_MS` must not end the turn. → Task 4 test: "Hands-free: a short pause does not end the turn".
3. **Backend down or rate limited.** A `429` or a network error must show one friendly card, and Hands-free must not retry in a tight loop. → Task 2 test: "rate limited: one friendly card, no crash"; Task 4 test: "Hands-free stops after a coach error".
4. **Restart, language change or a new Problem mid-turn.** The listening loop must stop: no ghost mic, and no voice from the old session. → Task 4 test: "Hands-free: Start over stops listening and voice".
5. **Missing usage.** A provider reply without usage data must log ₹0, never NaN, and a cost line must never break the reply. → Task 3 test: "no usage = ₹0".

---

### Task 1: Latency and voice test (decides the Hindi voice, Sarvam-30B, and the go/no-go for Task 6)

> **Status:** done in #34 (issue #20); results in [LATENCY.md](../../testing/LATENCY.md). `SPEAK_ALL = true`, speaker `simran_en_customer`. Sarvam-30B is deprecated: dropped. End to end ~2.97 s, but the coach is ~2.1 s of it, so Task 6 is a no-go and Task 7 is the stretch pick.

A one-off measurement script, run by hand with real keys. It ships no product code.

**Files:**
- Create: `web/scripts/latency.mts`
- Modify: `web/package.json`: add a script `"latency"` built exactly like `compare:stt` (esbuild to `scripts/.latency.mjs`, then `node --env-file=../.env`). Add `scripts/.latency.mjs` to `web/.gitignore` under `scripts/.compare-stt.mjs`.
- Create: `docs/testing/LATENCY.md` (the results)

**Interfaces:**
- Consumes: `coach()` from `web/lib/coach.ts`; `transcribe()` and `speak()` from `web/lib/sarvam.ts`.
- Produces: decisions recorded in LATENCY.md that later tasks read:
  - `SPEAK_ALL` (true or false) for Task 4;
  - the Bulbul speaker name and the `target_language_code` rule for Task 4;
  - Task 6 go/no-go;
  - whether Sarvam-30B is worth a follow-up.

- [x] **Step 1: Write `latency.mts`.** Usage: `npm run latency -- <folder with one .m4a/.webm clip>`. It times 3 runs of each item and prints the median:
  - (a) `sarvam.transcribe(clip, "hinglish", key)`;
  - (b) `coach({ step: "understand", transcript: "Student: main ek hash map banaunga aur complement check karunga", questions_asked: 0, problem: { title: "Two Sum", statement: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target." }, language: "hinglish" }, geminiKey)`;
  - (c) Sarvam TTS, full response, for the English line `"So, first I store each number in a hash map, then for each number I check if target minus it is already there. That's O of n time and O of n space."` with `target_language_code: "en-IN"`;
  - (d) the Hinglish line `"Tumhara approach sahi hai: har number ka complement hash map mein check karo."` with `target_language_code: "hi-IN"`;
  - (e) the same two lines through `POST https://api.sarvam.ai/text-to-speech/stream`, timing the first byte;
  - (f) if `SARVAM_API_KEY` works for chat: `POST https://api.sarvam.ai/v1/chat/completions` with `model: "sarvam-30b"` and the same understand prompt, recording the time and printing the reply.

  Save every audio reply as an MP3 in the folder so a person can listen. Write a markdown table to `<folder>/latency.md`.
- [x] **Step 2: Run it.** `cd web && npm run latency -- ~/nischay-latency`. Expect the table to print and the MP3s to be saved. Listen to the Hinglish MP3.
- [x] **Step 3: Record the results.** Copy the table into `docs/testing/LATENCY.md` and add a **Decisions** section:
  - `SPEAK_ALL`: true if the Hinglish MP3 sounds natural, otherwise false;
  - the chosen speaker and the language-code rule;
  - Sarvam-30B: follow up or drop;
  - Task 6: go only if the end-to-end median of (a) + (b) + (e) is over 2.5 s **and** the team has time.
- [x] **Step 4: Commit.**
  ```bash
  git add web/scripts/latency.mts web/package.json web/.gitignore docs/testing/LATENCY.md
  git commit -m "Measure Sarvam and Gemini latency; decide what Hands-free speaks"
  ```

---

### Task 2: Hosted backend with our keys; the extension stops taking keys

> **Status:** code landed in #29 (issue #21). Step 6, the deploy, is open as #22. The review added a second rule, `nischay-api-ip`, keyed on IP alone; it was dropped at deploy because the Hobby plan allows one rate-limit rule. The extension now clears the keys stored by older versions on update.

**Files:**
- Create: `web/lib/rateLimit.ts`
- Modify: `web/app/api/coach/route.ts`, `web/app/api/transcribe/route.ts`, `web/app/api/speak/route.ts` (call the limiter first)
- Modify: `web/lib/session.ts` (`fetchApi` takes extra headers; a `429` produces a friendly card)
- Modify: `web/lib/languages.ts` (new string `busy` in `UI_EN`, `UI_HINGLISH` and each reviewed set)
- Rewrite: `extension/src/background.ts` (relay to `API_BASE` with the install header)
- Modify: `extension/manifest.json`:
  - remove `options_page` and the `action` title "Nischay settings";
  - set `host_permissions` to `["https://nischay.vercel.app/*"]`;
  - keep `storage`.
- Delete: `extension/options.html`, `extension/options.js`
- Modify: `web/package.json`: in `build:extension` add `--define:API_BASE='"https://nischay.vercel.app"'`. Add the dependency `@vercel/firewall`.
- Modify tests: `web/tests/extension.spec.ts`
  - Rewrite the first test and the Gemini-only/402 loop to route `https://nischay.vercel.app/api/**`.
  - Delete the options-page test.
- Modify docs:
  - README.md: Install (no step 3), Privacy (calls go to our server with our keys; the ad-blocker note lists our domain);
  - docs/DEVELOPMENT.md: Extension section, a new Deploy section;
  - docs/ARCHITECTURE.md: diagram, the Pieces table rows for background/options, Server contract (429, header).

**Interfaces:**
- Produces:
  - `limited(req: Request): Promise<Response | null>` in `web/lib/rateLimit.ts`. It returns a `429` JSON `{ error: "rate limited" }` Response, or null. It always returns null when `process.env.VERCEL` is unset (local runs and tests).
  - `fetchApi(base = "", headers: Record<string, string> = {}): Api`. Every request carries `headers`.
  - The background worker answers `{type:"coach"|"transcribe"|"speak"}` messages exactly as today (same reply shapes), but through `fetchApi(API_BASE, { "X-Nischay-Install": id })`.

- [x] **Step 1: Write the failing extension test** "extension on a LeetCode page: relays to our API with the install header, no keys". This rewrites the first test in `extension.spec.ts`.
  - Route `https://nischay.vercel.app/api/transcribe` to reply `{ transcript: "main ek hash map banaunga" }`.
  - Route `/api/coach` to reply with the `restate` JSON used today.
  - Route `/api/speak` to reply `body: "fake mp3"`, `contentType: "audio/mpeg"`.
  - Assert:
    - the panel shows "Maine yeh samjha";
    - the coach request's `postDataJSON().problem.title` is `"1. Two Sum"`;
    - every request has a non-empty `x-nischay-install` header, and it is the same on all of them;
    - nothing is requested from `generativelanguage.googleapis.com` or `api.sarvam.ai`.
- [x] **Step 2: Write the failing test** "rate limited: one friendly card, no crash" in `coach.spec.ts`. Mock `/api/coach` to return `429`. After `speak(page, "hash map")`, exactly one card with `ui.busy` text is visible and no `.card.error` is shown.
- [x] **Step 3: Run both.** `cd web && npm test -- -g "install header|rate limited"`. Expect FAIL.
- [x] **Step 4: Implement.**
  - `rateLimit.ts`: `checkRateLimit("nischay-api", { request: req, rateLimitKey: \`${req.headers.get("x-nischay-install") ?? "web"}:${ip}\` })`.
    - Also check `nischay-api-ip` keyed on the IP alone, so a new install ID per call can't dodge the limit. Over either rule → `429`. Warn in the log when a rule returns `error: "not-found"`.
    - Read `ip` from `x-forwarded-for`.
    - Fail open on a `TimeoutError`: a firewall hiccup must not take the demo down.
  - Each route: `const blocked = await limited(req); if (blocked) return blocked;` as the first line.
  - In `session.ts` `coach()`: when `r.status === 429`, `add({ who: "nischay", text: state.ui.busy })` and return null without an error card.
  - English `busy` copy: `"Lots of students practising right now. Try again in a minute."`; the Hinglish copy: `"Abhi bahut students practice kar rahe hain. Ek minute mein phir try karo."`
  - `background.ts`:
    - generate the install ID with `crypto.randomUUID()` on first use and keep it in `chrome.storage.local` under `installId`;
    - decode `msg.audio` (a data URL) to a Blob as today, call `api.transcribe(blob, msg.language)`;
    - for `speak`, turn the Blob into a data URL for the reply;
    - `declare const API_BASE: string;`.
- [x] **Step 5: Run the whole suite.** `npm run typecheck && npm run lint && npm run build:extension && npm test`. Expect PASS. Delete any test that only covered user keys; the Gemini fallback is still covered by the web tests.
- [ ] **Step 6: Deploy (a person with the Vercel account does this).**
  1. Create the Vercel project with root directory `web`.
  2. Set the env vars `GEMINI_API_KEY`, `SARVAM_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite`.
  3. Add the firewall rules, both rate limit, action deny: `nischay-api`, 30 requests per 60 s per key; `nischay-api-ip`, 300 requests per 60 s per key (a classroom shares one IP).
  4. Set spending limits in AI Studio and in the Sarvam dashboard.
  5. Check `curl https://nischay.vercel.app/api/coach` returns `{"keySet":true}`.

  If the domain differs, change the `--define`, `host_permissions` and `API` in `web/tests/extension.spec.ts`, rebuild, and commit.
- [x] **Step 7: Update the docs in the same PR.**
  - Mark this change as landed in the ARCHITECTURE.md note.
  - DEVELOPMENT.md gets the Deploy steps from Step 6.
- [x] **Step 8: Commit and open a PR.**
  ```bash
  git commit -am "Extension calls our hosted API; no user keys; rate limit per install (ADR 0011)"
  ```

---

### Task 3: The server prices and logs every call

> **Status:** landed in #31 (issue #23). `cost.ts` also exports `sttCost` and `ttsCost`, which wrap `sttInr` and `ttsInr` in a `Cost`.

The cost is never sent to the panel or shown to the Student ([ADR 0013](../../adr/0013-session-cost-tracking.md)). It is read from the Vercel logs (one session) and the AI Studio and Sarvam dashboards (total spend).

**Files:**
- Create: `web/lib/cost.ts`
- Modify:
  - `web/lib/coach.ts`: log the cost from `res.usageMetadata`;
  - `web/lib/voice.ts` and `web/lib/geminiVoice.ts`: log the cost on both the Sarvam and the Gemini fallback paths;
  - `web/app/api/transcribe/route.ts`: read the form field `seconds`, clamp it to 0–30;
  - each route: call `logCost` with the `x-nischay-install` header.
- Modify `web/lib/session.ts`: `Api.transcribe(audio, language, seconds)`. The session measures `seconds` from the recorder opening to stopping, because the server can't cheaply read a webm clip's length.
- Modify `extension/src/background.ts` and `extension/src/content.ts`: pass `seconds` through.
- Create test: `web/tests/cost.spec.ts`.

**Interfaces:**
- Produces, from `web/lib/cost.ts`:
  - `PRICES` (the Global Constraints table, plus `CHECKED = "2026-12-08"`);
  - `geminiInr(u: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number } | undefined): number`;
  - `sttInr(seconds: number): number`;
  - `ttsInr(chars: number): number`;
  - `Cost = { provider: "gemini" | "sarvam"; units: number; inr: number }` and `geminiCost(usageMetadata): Cost`. Provider results carry an optional `cost`;
  - `logCost(route: string, req: Request, cost: Cost | undefined): void`, which writes one `console.log(JSON.stringify({ cost: { route, ...cost, install } }))`, with `install` taken from the `x-nischay-install` header.
- Reply shapes don't change, so Task 4 doesn't depend on this task.

- [x] **Step 1: Write the failing unit tests** in `cost.spec.ts` (pure, no page, like the persona test):
  - `geminiInr({ promptTokenCount: 1_000_000, candidatesTokenCount: 0 })` is about `0.30 * 85` (`toBeCloseTo(25.5)`);
  - thinking tokens are billed as output: `geminiInr({ thoughtsTokenCount: 1_000_000 })` is close to `212.5`;
  - `sttInr(60)` is close to `0.49`;
  - `ttsInr(1000)` is close to `2`;
  - no usage = ₹0: `geminiInr(undefined) === 0`.
- [x] **Step 2: Run them.** `npm test -- -g "cost"`. Expect FAIL.
- [x] **Step 3: Implement.** Missing counts count as 0. `logCost` never throws, so a cost line can't break a reply.
- [x] **Step 4: Run the whole suite.** `npm run typecheck && npm run lint && npm run build:extension && npm test`. Expect PASS.
- [x] **Step 5: Update the docs.** In ARCHITECTURE.md, the Server contract gets the `seconds` form field and the cost log line; mark ADR 0013 as landed in the note. DEVELOPMENT.md's Deploy section: how to read the cost from the Vercel logs.
- [x] **Step 6: Commit and open a PR.** Message: `"Server prices and logs every call (ADR 0013)"`.

---

### Task 4: Hands-free mode

> **Status:** split into two issues. **Listening** landed in #32 (issue #24). **Speaking** is open as #25 and waits on Task 1 (#20) for `SPEAK_ALL` and the speaker. The #32 review changed three things from the steps below:
> - The loop starts on the first tap or Space, never on page load, and minimising the panel stops it. So the extension asks for the mic only after a tap.
> - `say()` already closes the mic and drops its clip, and listening resumes when the voice ends. #25 still has to queue replies so they are spoken without a tap.
> - Speech counts only after 250 ms of loud audio, so a click is not a turn.

**Files:**
- Modify `web/lib/session.ts`:
  - `meter(stream, onLevel?)`;
  - a Hands-free loop, a speak queue, `say` returning a promise that settles when playback ends, a chime;
  - `State.handsFree`, `State.speaking`;
  - `setHandsFree(on)`, saved under the localStorage key `nischay.handsFree` (default `true`).
- Modify `web/lib/sarvam.ts` and `web/lib/voice.ts`:
  - `speak(text, language, …)`;
  - `target_language_code` is `"en-IN"` for English cards and `LANGUAGES[language].stt` otherwise;
  - the speaker comes from LATENCY.md.
- Modify `web/app/api/speak/route.ts`: body `{ text, language }`.
- Modify `web/lib/languages.ts`: `handsFree` label in every UI set (English `"Hands-free"`); `hold` stays for hold mode.
- Modify `web/app/page.tsx` and `extension/src/content.ts`:
  - a Hands-free toggle in the header;
  - the mic button shows `ui.listening` while listening and a "speaking" state while Nischay talks;
  - tapping the mic in Hands-free stops the voice and starts listening.
- Modify `extension/src/background.ts`: pass `language` with `speak`.
- Modify `web/tests/coach.spec.ts`:
  - `fakeMic` gains a mode `"burst"`: a tone for 600 ms, then silence;
  - existing tests switch Hands-free off in `beforeEach` (`localStorage.setItem("nischay.handsFree","false")`), so the hold-to-talk tests stay as they are.

**Interfaces:**
- Produces:
  - `Card.english?: boolean`, set on the Model Explanation card and the score card;
  - `session.setHandsFree(on: boolean): void`;
  - `State.handsFree: boolean`, `State.speaking: boolean`;
  - `export const SILENCE_MS = 1200`;
  - `export const SPEAK_ALL: boolean`, taken from LATENCY.md. When false, only `english` cards are spoken.

- [ ] **Step 1: Write the failing tests** in `coach.spec.ts`. Each sets `nischay.handsFree` to `"true"` and uses `fakeMic(page, "burst")`; `/api/transcribe` and `/api/speak` are mocked.
  - "Hands-free: speech then silence sends one clip with no key press": after `page.goto("/")`, with no keyboard input, exactly 1 transcribe request is made within 5 s, and the coach then receives `Student: <mocked transcript>`.
  - "Hands-free: replies are spoken without a tap": `/api/speak` receives the Restatement card's text with `language: "hinglish"`, and the Model Explanation with the English language code after confirmation.
  - "Hands-free: no listening while Nischay speaks": while the speak mock is held open (delay its response 2 s), the mic button is not `.on` and no second transcribe request arrives. After it resolves, `.mic.on` comes back.
  - "Hands-free: a short pause does not end the turn": the fake mic plays tone 400 ms, silence 700 ms, tone 400 ms, then silence. Exactly 1 transcribe request is made, and its clip is longer than 1.4 s (check the `seconds` form field ≥ 1.4).
  - "Hands-free: Start over stops listening and voice": click Start over while listening; `.mic.on` disappears and no speak or transcribe request follows within 2 s.
  - "Hands-free stops after a coach error": `/api/coach` returns 502; one error card is shown, the loop does not restart, and `.mic.on` is absent after 2 s.
  - "Hands-free toggle off returns to hold-to-talk and is remembered across reload".
- [ ] **Step 2: Run them.** `npm test -- -g "Hands-free"`. Expect FAIL.
- [ ] **Step 3: Implement in `session.ts`.**
  - `listen()` = `micDown()` with auto-stop: the `onLevel` callback tracks `heardSpeech` (level ≥ `SPEECH_LEVEL`) and `quietSince`. It calls `mic.stop()` once `heardSpeech && now - quietSince ≥ SILENCE_MS`.
  - A no-speech hold ends silently after `MAX_UTTERANCE_MS`: no "notHeard" card in Hands-free, and listening restarts.
  - On auto-stop, play `chime()`: a WebAudio oscillator at 660 Hz for 80 ms, no audio asset.
  - `add()` queues `say()` for `nischay` cards (filtered by `SPEAK_ALL` and `english`). `State.speaking` is true while the queue runs.
  - When the queue drains, `!busy`, `phase !== "done"` and `handsFree` is on, call `listen()`.
  - After a coach error or a mic denial, the loop is not restarted.
  - `reset()` and `dispose()` clear the queue and stop the mic.
  - The `voices` cache key becomes `` `${english ? "en" : state.language}|${text}` ``.
- [ ] **Step 4: Run the whole suite.** `npm run typecheck && npm run lint && npm run build:extension && npm test`. Expect PASS: both the old hold-to-talk tests and the new Hands-free tests.
- [ ] **Step 5: Manual check (needs a person).** Web demo at the Vercel URL, earphones, Hinglish:
  1. a full Two Sum session without touching the keyboard;
  2. a 1 s thinking pause mid-sentence is not cut off;
  3. Nischay never answers itself.
- [ ] **Step 6: Update the docs.** ARCHITECTURE.md gets a Session-flow paragraph on Hands-free, and the Known limits get the loudness-based turn detection. README "How it works" step 1 becomes "Just talk". DEVELOPMENT.md: tests now cover Hands-free.
- [ ] **Step 7: Commit and open a PR.** Message: `"Hands-free voice: silence ends the turn, replies spoken, listening resumes (ADR 0012)"`.

---

### Task 5: Full flow on real LeetCode, measured cost, demo readiness

No new code unless this run finds bugs. Each bug gets a test and a fix in a small PR.

**Files:**
- Modify: `docs/testing/VOICE_TEST.md` (a dated "Final-round run" section)
- Modify: `docs/COSTS.md` (fill in the **Measured** line)
- Modify: `docs/ARCHITECTURE.md` (remove the "changes in progress" note once Tasks 2–4 have landed)

- [ ] **Step 1: Load the freshly built extension** in a clean Chrome profile. Expect: no options page opens on install, and the panel appears on `https://leetcode.com/problems/two-sum/`.
- [ ] **Step 2: Run 3 problems end to end in Hands-free mode**: Two Sum, Valid Parentheses, Best Time to Buy and Sell Stock. Use one Hinglish run, one Tamil + English and one English. For each, write down:
  - the Session Cost when the Code stage is reached, from the Vercel logs (Step 3);
  - the number of turns;
  - the slowest reply, timed by hand;
  - any bug.
- [ ] **Step 3: Read the cost** in the Vercel logs right after each run, before they expire: filter `"cost"` and add up `inr` for the run's install ID within the run's time window (the ID covers every session on that install). Check the total against the AI Studio and Sarvam dashboards.
- [ ] **Step 4: Record the results.**
  - COSTS.md **Measured**: the average per problem, ×10 for the "10 problems" pitch line.
  - VOICE_TEST.md: the table from Step 2.
- [ ] **Step 5: Commit and open a PR.** Message: `"Final-round run on LeetCode: measured Session Cost and latency"`.

---

### Task 6 (stretch, only if Task 1 said go): Sarvam real-time speech-to-text through a Vercel WebSocket

> **Status:** dropped for the final (issue #27 left open as post-final work). Built anyway in #39, behind `NISCHAY_REALTIME=1`, and on the preview two Hands-free turns ended on Sarvam's final transcript with no `/api/transcribe` call. The partial captions rewrote themselves as the Student spoke (and Hinglish partials come in Devanagari), so live captions are replaced by a typing indicator (Task 8). That leaves an estimated, unmeasured ~0.5 s per turn, not worth a WebSocket relay, two dependencies and an untested extension path before the final. #39 was closed unmerged; the code is on the `feat/realtime-stt` branch. Corrections for whoever picks it up: the Vercel helper is `upgradeWebSocket` (the `experimental_` name is deprecated), and Sarvam's key goes in the `api-subscription-key` header.

Live Sarvam captions, and Sarvam decides when the turn ends. Hands-free from Task 4 stays the fallback whenever the socket fails.

**Files:**
- Create: `web/app/api/listen/route.ts`. It upgrades with `experimental_upgradeWebSocket()` from `@vercel/functions`, opens `wss://api.sarvam.ai/speech-to-text-realtime/ws` with our key in the `api-subscription-key` subprotocol, and passes audio frames up and transcript events down.
- Modify: `web/lib/session.ts`: when `Api.listen` exists, the Hands-free `listen()` streams 16 kHz PCM frames and uses Sarvam's end-of-turn event instead of `SILENCE_MS`. Partial transcripts go to `state.live`.
- Modify: `extension/src/background.ts`: holds the WebSocket. The content script sends PCM chunks over a `chrome.runtime.connect` port, because LeetCode's page rules may block the socket.

**Interfaces:**
- Produces:
  - optional `Api.listen?(language: Language, on: { partial(t: string): void; final(t: string, seconds: number): void; error(): void }): { send(pcm: Int16Array): void; close(): void }`;
  - `final` replaces the transcribe call. Cost is `sttInr(seconds)`, logged server-side.

- [ ] **Step 1: Check the relay on Vercel.** Deploy the route behind the env flag `NISCHAY_REALTIME=1` and connect from a test page. Expect partial transcripts while speaking Hinglish, and an end-of-turn event after about 1 s of silence. If connections drop or the event never arrives, stop here and record why in LATENCY.md.
- [ ] **Step 2: Write the failing page test** "Hands-free with real-time STT: live captions then one coach call". Mock `Api.listen` in the page (the web demo's `fetchApi` picks it up from `window.__nischayListen` when present in tests). Assert partials appear in the live preview, and the coach receives the `final` text exactly once.
- [ ] **Step 3: Implement**, run the whole suite and expect PASS.
- [ ] **Step 4: Manual check on LeetCode.** Captions appear while speaking; turning off `NISCHAY_REALTIME` falls back to Task 4 behaviour.
- [ ] **Step 5: Commit and open a PR.** Message: `"Real-time Sarvam STT through Vercel WebSocket (ADR 0012 stage 2)"`.

---

### Task 7 (stretch): Speak the coach's message before the rest of the reply arrives

- Change the JSON schema field order so `message` and `restatement` come first.
- Switch `coach()` to `generateContentStream`.
- `/api/coach` streams newline-delimited JSON: first `{ "speak": "<message or restatement>" }` once that field's string has closed in the accumulated text, then the full reply.
- The session starts `say()` on the first line.
- Test: "coach stream: voice request starts before the full reply". Hold the mocked stream's second line for 1 s and assert `/api/speak` is called before the Restatement card appears.
- Do this only after Task 5 shows coach time is the largest part of the delay.

---

### Task 8: Typing indicators instead of live captions (issue #40)

Added on 9 Dec after the Task 6 trial: live captions rewrite themselves as the Student speaks, which reads as flicker. Display only: no change to transcription, the end of the turn, or latency.

- While the mic is listening, the Student's side of the feed shows a typing bubble (three animated dots) instead of `state.live`. When the turn ends, the final transcript replaces it, shown once. Both modes, web app (`web/app/page.tsx`) and extension panel (`extension/src/content.ts`).
- While a reply is pending (`state.busy`: transcription and the coach call), Nischay's side shows the same bubble instead of the "thinking" text card. `ui.thinking` becomes its screen-reader label. Not while Nischay's voice loads: the mic button already shows "speaking".
- Browser speech recognition keeps running, only as the fallback transcript when Sarvam fails.
- The dots hold still under `prefers-reduced-motion`. The Student's bubble is labelled "Listening" in the UI language.
- Tests: while listening, a typing bubble and no interim text, then one "you" card with the final transcript; while the coach call is pending, a Nischay typing bubble that the reply card replaces. Full suite, rebuilt extension bundle, and ARCHITECTURE.md's description of the live preview updated.

---

## Timeline

| Day | Tasks |
|---|---|
| Dec 9 | Task 1 (morning), Task 2, Task 3 |
| Dec 10 | Task 4, Task 5. Demo to the mentors and Sanket. |
| Dec 10–11 | Task 8; then Task 7 only if Task 5 passed and time remains (Task 6 dropped) |
| Dec 11 | Feature freeze. Pitch slides use the measured cost from COSTS.md. |
| Dec 12 | Mock presentation: Hands-free on real LeetCode, with the web demo at the same domain as the backup |

## After the final

Not built before Dec 13. For the pitch, the business-model slide shows these as the roadmap: every call already goes through our server with a per-install ID and per-call cost, so login, profiles and a score history plug in there.

- **Business model needs the server.** Each revenue idea from the [mentor call](../../meetings/Nischay%20hackathon%20final%20round%20prep%20with%20Sumit%20and%20Aditya.md) depends on the hosted backend, not on the extension alone:
  - *Sponsorships* (a company gets access to top students): accounts, a stored Explanation Score history, a ranking and the Student's opt-in. Scores worked out in the browser can be faked, so the server must compute and store them.
  - *College and event ads* in the panel: served from a list we can change without a Chrome Web Store update, with views and clicks counted on the server.
  - *A very low-priced subscription*: login, payment, and a server check on every call. Any check inside the extension can be patched out.
- **Login and profiles.** An auth provider (e.g. Clerk or Auth.js on Vercel). The install ID becomes a user ID, and the per-install rate limit becomes a per-plan limit.
- **A database for profiles and score history** (Postgres from the Vercel Marketplace). It records the "Explanation Score trend over 20 Problems" promised in [Activity 3](../../round-1/activity-3-impact.md), which is what makes "top students" measurable for sponsors. This supersedes [ADR 0003](../../adr/0003-no-persistence.md), so it needs a new ADR first.
- **Consent and privacy before any student data is kept.** Opt-in before a sponsor sees anything; the README privacy section rewritten; India's DPDP Act (consent, stricter rules for anyone under 18). Get a legal check before sponsorship or subscription goes live.
- **Choose the backend language again at that point.** Today the server is about 430 lines of TypeScript relay, and the session logic runs in the browser. Once it holds accounts, score history and possibly a multi-step agentic coach, Python with LangGraph is a fair option. Decide in the same ADR.

- **Real-time speech-to-text (Task 6, #27).** Working code on the `feat/realtime-stt` branch (closed PR #39). Worth reviving if the turn's end needs to be faster or smarter than the loudness meter; measure the gain against Hands-free over HTTP first.

- **A lasting cost history across Students.** Vercel keeps runtime logs only briefly. If we want history, add Upstash Redis through the Vercel Marketplace (free tier): `logCost` adds each call's cost to a total per day and per install, read in Upstash's console. This reverses "never add a database", so it needs a new ADR first.
