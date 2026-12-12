# Round 1 Project Review: Nischay

Evaluated against [EvaluationCriteria.txt](../../EvaluationCriteria.txt) (**Build depth 50% · Live reliability 20% · Voice-first flow 15% · User fit for voice 15%**) based on inspecting the codebase, architecture/ADRs, benchmark logs, and running static checks (`typecheck` and `lint`).

---

## Scorecard Summary

| Criterion | Weight | Score | Assessment |
|---|---:|---:|---|
| **Build depth** | 50% | **46 / 50** | Genuine systems engineering beyond API wrappers: deterministic stage gate, sentence-level NDJSON/audio streaming, multi-provider fallbacks, and cross-world IDE injection. |
| **Live reliability** | 20% | **16 / 20** | Strong loop guards, offline/rate-limit degradation, and 103 Playwright tests; docked for a confirmation button state bug, ~3.0–3.5s latency, and raw-RMS VAD noise sensitivity. |
| **Voice-first flow** | 15% | **13 / 15** | Core loop (explain → gap question/hint → voice confirm → model English → spoken score) runs hands-free on voice; extension lacks streamed TTS playback. |
| **User fit for voice** | 15% | **14 / 15** | Sharp problem–modality fit: Tier-2/3 students think in code-switched vernacular and are evaluated verbally in English interviews. |
| **Total** | **100%** | **89 / 100** | **Strong Round 1 Advance** — well ahead of typical API-wrapper demos, with a few concrete fixes needed before live mentor judging. |

---

## 1. Build Depth (46 / 50)

What stands out well beyond calling Gemini and Sarvam APIs:

- **Shared, framework-free coaching engine ([`web/lib/session.ts`](../../../web/lib/session.ts)):** Powers both the Next.js web demo ([`web/app/page.tsx`](../../../web/app/page.tsx)) and the Chrome MV3 extension ([`extension/src/content.ts`](../../../extension/src/content.ts)) with one 5-phase state machine (`explain` → `gap` → `confirm` → `repeat` → `done`), epoch-based stale-clip cancellation (`epoch`), and pre-flight silence/tap gating (`MIN_HOLD_MS = 300`, `SPEECH_LEVEL = 0.015` RMS) so accidental taps and silence are never billed.
- **Code-enforced pedagogical stage gate ([`web/lib/coach.ts`](../../../web/lib/coach.ts), [ADR 0015](../../adr/0015-checklist-stage-gate.md)):** Rather than trusting prompt instructions alone, the schema forces `steps: [{ step, said }]` *before* `move` and `message` (`propertyOrdering`). `gate()` blocks premature `restate` moves whenever any core step has `said: false` (until `MAX_HINTS = 2`), while `understandSchema()` + `gate()` cap `MAX_GAP_QUESTIONS = 2` and `MAX_HINTS = 2`.
- **Gate-aware sentence streaming & audio piping ([`web/lib/coach.ts`](../../../web/lib/coach.ts), [`web/app/api/coach/route.ts`](../../../web/app/api/coach/route.ts), [`web/lib/session.ts`](../../../web/lib/session.ts)):** `/api/coach` streams Gemini JSON and emits `{ speak }` NDJSON lines per finished sentence (`. ? ! । ॥`), suppressing early speech if `gate()` is going to override an incomplete `restate`. On the web app, `streamed()` feeds Sarvam MP3 chunks straight into `MediaSource` while caching completed audio blobs in memory (`voices`).
- **Deterministic zero-LLM-cost fast paths ([`web/lib/coach.ts`](../../../web/lib/coach.ts)):** `classifyRestatementReply()` handles plain confirmations/rejections across 7 languages (both Roman and native scripts, guarding against questions and double negatives like `"galat nahi"`) in code with zero API cost, and `hasStudentStatedProblemOrApproach()` catches missing problem context before calling Gemini.
- **3-tier speech & portable LLM fallbacks ([`web/lib/voice.ts`](../../../web/lib/voice.ts), [`web/lib/llm.ts`](../../../web/lib/llm.ts)):**
  - STT: Sarvam `saaras:v4` (`mode: "codemix"`, `DSA_TERMS` as `keyterms`) → Gemini → Browser `SpeechRecognition`.
  - TTS: Sarvam `bulbul:v4-flash` → Gemini (`gemini-3.8-flash-lite-tts`) → Browser `speechSynthesis`.
  - LLM: Gemini (`gemini-3.5-flash-lite`) or any OpenAI-compatible endpoint (`LLM_PROVIDER=openai`) via `portableSchema()`.
- **7-language vernacular & script layer ([`web/lib/languages.ts`](../../../web/lib/languages.ts), [`web/lib/display.ts`](../../../web/lib/display.ts)):** Native + Roman UI string sets across Hinglish, Tamil, Telugu, Kannada, Marathi, Bengali, and English, plus off-the-voice-path Roman transliteration with Latin/length/repeat validation (`validRoman`) and a 2.5s timeout fallback.
- **Cross-world IDE & DOM bridge ([`extension/main-world.js`](../../../extension/main-world.js), [`extension/src/content.ts`](../../../extension/src/content.ts), [`extension/src/site.ts`](../../../extension/src/site.ts)):** Shadow-DOM panel with a non-overlapping right-docked partition layout (`clampPartition`) that constrains `100vw` / `position: fixed` elements and injects language-appropriate comment blocks (`#`, `--`, `//`) into `window.monaco`, React-fiber bundled Monaco, Ace, CodeMirror 5/6, same-origin iframes, or generic textareas while preserving undo history.
- **Cost & abuse controls ([`web/lib/cost.ts`](../../../web/lib/cost.ts), [`web/lib/rateLimit.ts`](../../../web/lib/rateLimit.ts)):** Per-call INR logging to server logs and fail-open Vercel Firewall rate limiting (`nischay-api`).

**Deductions (-4 points):**
- **No persistence across sessions ([ADR 0003](../../adr/0003-no-persistence.md)):** Progress and past 0–5 scores disappear on reload, even though [activity-3-impact.md](../../round-1/activity-3-impact.md) describes tracking student improvement over 20 problems on the device.
  - **Explain in Simple Words:** If a student refreshes the page or comes back tomorrow, Nischay forgets everything they practiced and their past scores, so they cannot see how much they improved over time.
- **Duplicate/wasted work in speculative transcription ([`web/lib/session.ts`](../../../web/lib/session.ts#L654-L663)):** After 600 ms of pause, the app sends the audio clip early to save time, but if the student starts speaking again before 1,200 ms, that first transcription is thrown away and a new full clip is sent and billed again.
  - **Explain in Simple Words:** If a student pauses for half a second to think mid-sentence and then keeps talking, Nischay sends their half-finished speech to the server, throws away the result, and pays to transcribe the whole sentence a second time.
- **Unchecked CodeChef/HackerRank selectors ([README.md](../../../README.md#L49)):** While LeetCode is tested, CodeChef and HackerRank page readers have not been manually verified against the live sites.
  - **Explain in Simple Words:** Nischay is built to work on CodeChef and HackerRank too, but nobody has tested it by hand on those actual websites yet, so it might fail to read the problem text there.

---

## 2. Live Reliability (16 / 20)

**What holds up well off-script:**
- Hard caps (`MAX_GAP_QUESTIONS = 2`, `MAX_HINTS = 2`, `MAX_ATTEMPTS = 3`, `MAX_EMPTY_ROUNDS = 3`) prevent infinite loops whether a user is stuck or sitting in steady room noise.
- Missing keys (`503`), Vercel rate limits (`429` → friendly `"busy"` card), Sarvam failures (`502` → soft once-per-session notice + browser STT), and mic permission denial all degrade gracefully without crashing the UI.
- Benchmarks in [STT_COMPARISON.md](../../testing/STT_COMPARISON.md) and [LATENCY.md](../../testing/LATENCY.md) document real measured latency and failure modes.

**Concrete reliability & off-script gaps found in code (-4 points):**
1. **Confirmation rejection button bug ([`web/lib/session.ts`](../../../web/lib/session.ts#L566) & [L814](../../../web/lib/session.ts#L814)):** Clicking `"No, fix it"` runs `reject()`, which shows `"Which part is wrong? Just tell me that part."` while keeping `state.phase === "confirm"` and leaving `turns` ending with `Nischay (restatement): ...`. If a user then replies `"haan"` or `"yes"`, `hear()` logs `Student (reply to restatement): yes`, and `classifyRestatementReply()` deterministically marks it `"confirmed"` and inserts the rejected pseudocode into the editor.
   - **Explain in Simple Words:** If you click "No, fix it" because Nischay got your logic wrong, and then say "yes" when Nischay asks "Which part is wrong?", Nischay gets confused and thinks you agreed to the wrong summary—putting the wrong steps into your code editor anyway.
2. **Loudness-only turn detection in noisy rooms ([`web/lib/session.ts`](../../../web/lib/session.ts#L645-L664)):** Hands-free relies on raw RMS (`SPEECH_LEVEL = 0.015`) + `SILENCE_MS = 1200`. As documented in [ARCHITECTURE.md](../../ARCHITECTURE.md#L128), loud room noise can pin a turn open until 28s, while a >1.2s thinking pause cuts the user off mid-explanation.
   - **Explain in Simple Words:** In hands-free mode, Nischay only checks how loud the mic is, not whether someone is actually speaking. A noisy fan or roommate talking can keep the mic stuck open, while pausing for just over 1 second to think makes Nischay interrupt you too early.
3. **End-to-end voice latency ([LATENCY.md](../../testing/LATENCY.md#L64-L66)):** Measured ~3.0–3.5s from end-of-speech to first sound on the web demo (missing the 2–2.5s target), and **slower on the Chrome extension** because [`extension/src/content.ts`](../../../extension/src/content.ts#L20-L33) does not implement `speakStream` and instead relays whole base64 audio files through [`extension/src/background.ts`](../../../extension/src/background.ts#L61-L64).
   - **Explain in Simple Words:** After you finish talking, it takes 3 to 3.5 seconds before Nischay starts speaking back (and even longer on the Chrome extension), because the extension waits for the entire voice file to finish downloading instead of playing it as soon as the first words arrive.
4. **Extension ad-blocker fragility ([README.md](../../../README.md#L55-L57)):** Calls to `nischay-sage.vercel.app` can be silently blocked by uBlock/Brave Shields on LeetCode.
   - **Explain in Simple Words:** If a student or judge has an ad blocker or Brave Shields turned on, the extension's requests to Nischay's server can get blocked silently and stop working without a clear warning.

---

## 3. Voice-First Flow (13 / 15)

- **Strengths:** Hands-free is on by default; the entire coaching loop—explaining logic in any language mix, answering Socratic gap questions, confirming/correcting the restatement, hearing the Model Explanation, and delivering the English interview attempt—runs over voice, with the mic automatically muted during TTS playback so Nischay never transcribes itself.
- **Deductions (-2 points):**
  - The Chrome extension lacks `speakStream`, adding full TTS generation time before playback starts.
    - **Explain in Simple Words:** Talking to Nischay inside LeetCode feels less like a real-time conversation than the web demo because you have to wait for Nischay to generate the whole audio reply before you hear the first word.
  - Speculative STT at `SPECULATE_MS = 600ms` ([`web/lib/session.ts`](../../../web/lib/session.ts#L654-L663)) fires an early `/api/transcribe` call that is discarded (yet still billed on Sarvam) whenever the student pauses for 600–1200ms and keeps talking, and the initial turn requires a manual click or `Space` tap to unlock audio autoplay.
    - **Explain in Simple Words:** You still have to press a button or Space once to start, and natural thinking pauses between 0.6 and 1.2 seconds waste a speech-to-text call in the background.

---

## 4. User Fit for Voice (14 / 15)

- **Clear user & pain point:** Tier-2/3 Indian engineering students who solve problems mentally in Hinglish or regional languages + English DSA terms, then freeze when asked to walk through their approach out loud in English.
- **Why voice wins:** Technical interviews test spoken articulation, not silent typing. Letting students explain raw intuition out loud in their natural mix, locking it as pseudocode comments ([ADR 0004](../../adr/0004-never-generate-code.md)—never runnable code), and scoring a spoken English retry targets the exact skill gap.
- **Minor mismatch to clean up (-1 point):** [docs/round-1/](../../round-1/activity-1-idea.md) still describes a Wispr Flow + GeeksforGeeks + local-storage-history prototype, whereas the shipped product uses Sarvam + Gemini on LeetCode/CodeChef/HackerRank with no persistence ([ADR 0003](../../adr/0003-no-persistence.md)). Judges reading both will notice the discrepancy.
  - **Explain in Simple Words:** Your Round 1 write-up promises Wispr Flow, GeeksforGeeks support, and saved practice history, while the actual app you built uses Sarvam + Gemini on LeetCode and doesn't save history yet—so judges reading both will see they don't match.

---

## Verification Scope

- **Passed:** `cd web && npm run typecheck && npm run lint` exited `0`.
- **Not verified end-to-end:** `npx playwright test --list` confirmed **103 tests** across `coach.spec.ts`, `extension.spec.ts`, `cost.spec.ts`, and `llm.spec.ts`, but running `npm test` failed inside the sandbox because Playwright's web server check could not bind/check `http://localhost:3100` (`Error: http://localhost:3100 is already used`), and live Sarvam/Gemini/LeetCode behavior requires API keys and manual testing ([VOICE_TEST.md](../../testing/VOICE_TEST.md)).

---

## Top 3 Fixes Before Mentor Judging

1. **Fix the `"No, fix it"` state bug in [`web/lib/session.ts`](../../../web/lib/session.ts#L566):** When `reject()` runs, record a flag (or append `Student: No, fix it` / `Nischay (clarify): ...` to `turns`) so the next utterance isn't misclassified by `classifyRestatementReply()` as `"confirmed"` if the student says `"haan"` / `"yes"`.
2. **Stream TTS in the Chrome extension ([`extension/src/content.ts`](../../../extension/src/content.ts), [`extension/src/background.ts`](../../../extension/src/background.ts)):** Forward streamed audio chunks (or connect `speakStream` via port messaging) so the extension matches the web demo's ~200ms first-byte voice start.
3. **Align [docs/round-1/](../../round-1/activity-1-idea.md) (or clarify the pivot):** Ensure Round 1 pitch/submission notes match the actual Sarvam + Gemini + Chrome extension architecture and don't claim on-device progress history that isn't persisted yet.
