# Nischay Coding Helper Agent & Alternative Approaches Engine Design

> **Date:** 2026-12-13  
> **Branch:** `features/code_helper`  
> **Status:** Approved for Planning  
> **Related ADRs:** [ADR 0004 (Never Generate Code)](../../adr/0004-never-generate-code.md), [ADR 0006 (Extension Shares Session)](../../adr/0006-extension-shares-session.md), [ADR 0007 (Language Is a Parameter)](../../adr/0007-language-is-a-parameter.md), [ADR 0015 (Checklist Stage Gate)](../../adr/0015-checklist-stage-gate.md)

---

## 1. Intent & Why

Today, Nischay guides a student from vernacular logic (`explain` / `gap`) → confirmed pseudocode comments (`confirm`) → spoken English pitch (`repeat`) → `done`. Once the student actually starts writing code in the editor, Nischay stops participating.

This design extends the **same coaching session** (including MongoDB session persistence when configured) into the coding and post-solve phase:
1. **Reasoning-grade debug coaching (`helper_agent`):** While the student implements their pseudocode, the page captures their live editor code and any visible compile/runtime/test error and passes them on demand to a domain-scoped `helper_agent` powered by `gemini-3.8-flash` (`thinkingLevel: "medium"`), whose persona adapts to `problemComplexity` and `interviewComplexity`.
2. **Targeted, zero-cheating editor hints:** When the code has an error (or the student is stuck) and the student asks *"give me a hint"*, the coach explains the hint and inserts a **comment-only** hint at the relevant line in the editor—helping them unblock without writing runnable solution code ([ADR 0004](../../adr/0004-never-generate-code.md)).
3. **Alternative approaches engine:** Once the student's code passes (`Accepted` on Submit, or when they ask/click **Other approaches**), Nischay asks *"Have you thought of any other approaches?"*, generates 2–3 alternative approaches (brute/better/optimal trade-offs relative to their code), and displays them in the panel.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
* **Dual-model routing in `web/lib/llm.ts`:** Keep the fast voice coach on `GEMINI_MODEL` (`gemini-3.5-flash-lite`, zero thinking config) and introduce dedicated reasoning env vars: `GEMINI_REASONING_MODEL=gemini-3.8-flash` and `GEMINI_THINKING_LEVEL=medium` (plus optional OpenAI-compatible `LLM_REASONING_MODEL`).
* **Domain & Complexity-Aware `helper_agent`:** Isolate prompts and persona construction in `web/lib/helperPrompts.ts` and orchestration in `web/lib/helper.ts`. Support `domain` (only `"engineering"` implemented now), `problemComplexity` (`"easy" | "medium" | "hard"`, default `"medium"`), and `interviewComplexity` (`"friendly" | "standard" | "strict"`, default `"standard"`).
* **Post-English `code` phase in `web/lib/session.ts` + persistence in `web/app/api/session/route.ts`:** Transition `repeat` (once scored/finished) → `"code"` (instead of a dead-end `done` state), plus an explicit **"Skip to coding"** action from `repeat`. Persist `code` cards, `codeTurns`, and `acceptedPrompted` in `SavedSession`.
* **Live code + error capture & targeted comment hint injection:** Read live editor code via `extension/main-world.js` (and React state in `web/app/page.tsx`) and read run/submit errors + Submit `Accepted` status via `extension/src/site.ts`. Inject hints as language-appropriate comments above `targetLine` (preserving `pushUndoStop`).
* **One-shot `Accepted` & manual alternatives engine:** Trigger *"Have you thought of any other approaches?"* automatically once per problem when `Accepted` is observed on Submit in `"code"` phase, or manually via an **"Other approaches"** action.

### Non-Goals
* **No UI controls for complexity/domain yet:** `domain`, `problemComplexity`, and `interviewComplexity` use server/session defaults (`"engineering"`, `"medium"`, `"standard"`). No dropdowns or settings UI are added in this scope.
* **No non-engineering domains:** Only the `"engineering"` domain prompt module is authored; other domains remain an extensible type/registry seam.
* **No full remote code runner in the web demo:** `web/app/page.tsx` does not execute Python/JS code; it provides a lightweight optional error/test input in `"code"` phase so developers and Playwright tests can exercise error hints and alternatives locally.

### Anti-Goals
* **Never write runnable fix code into the editor:** Editor hint insertion must always format text as comments (`// ...`, `# ...`, `-- ...`) and never emit code patches ([ADR 0004](../../adr/0004-never-generate-code.md)).
* **Never poll `helper_agent` on every keystroke or error:** Hints run strictly on explicit student request (voice or button) to protect `gemini-3.8-flash` token budget and avoid interrupting typing.
* **Never degrade existing `explain`/`gap`/`repeat` latency:** Socratic voice turns stay on `gemini-3.5-flash-lite` without `thinkingConfig`.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **1. Unified Session + Modular `helper_agent` via `/api/coach`** | Add `helper.ts` + `helperPrompts.ts` for reasoning calls (`gemini-3.8-flash`, `thinkingLevel: "medium"`), route `step: "code_hint" \| "alternatives"` through `POST /api/coach`, and add `"code"` phase to `web/lib/session.ts` + `/api/session`. | Reuses NDJSON streaming, `rateLimit.ts`, `ACCESS_CODES`, `logCost(..., problemKey)`, `romanDisplay`, MongoDB persistence, and `background.ts` relay with zero new Chrome message types. | **Selected** |
| **2. Separate `/api/helper` Route + Separate Extension Controller** | Freeze `session.ts` at `done`; build an independent `/api/helper` route, `background.ts` handler, and coding controller in `content.ts`. | Isolates `session.ts`, **but** duplicates mic/voice-turn handling when the user speaks *"give me a hint"*, duplicates `background.ts` auth/rate-limit relay, and splits one session across two persistence flows. | Rejected |
| **3. Continuous Background Error Watcher** | Automatically invoke `helper_agent` whenever `site.ts` detects a compiler/test error or code edit. | Proactive, **but** burns reasoning tokens + TTS on trivial syntax typos, interrupts flow while typing, and breaks unit-cost discipline. | Rejected |

---

## 4. Architecture & Design Details

### 4.1 Environment & Reasoning LLM Configuration (`web/lib/llm.ts`, `.env.example`)
* **New env vars in `.env.example`:**
  * `GEMINI_REASONING_MODEL=gemini-3.8-flash`
  * `GEMINI_THINKING_LEVEL=medium` (supported values: `"minimal" | "low" | "medium" | "high"`)
* **`web/lib/llm.ts` additions:**
  * Add `ThinkingLevelName = "minimal" | "low" | "medium" | "high"` and map it to `@google/genai`'s `ThinkingLevel` enum (`MINIMAL`, `LOW`, `MEDIUM`, `HIGH`).
  * Extend `Llm` with optional `thinkingLevel?: ThinkingLevelName`.
  * Add `DEFAULT_REASONING_MODEL = "gemini-3.8-flash"` and `DEFAULT_THINKING_LEVEL: ThinkingLevelName = "medium"`.
  * Add `reasoningLlmFromEnv(env = process.env): Llm | undefined`:
    * If `LLM_PROVIDER === "openai"`: uses `LLM_REASONING_MODEL || LLM_MODEL` with `LLM_API_KEY` and `LLM_BASE_URL` (no Gemini `thinkingConfig`).
    * Otherwise (Gemini): requires `GEMINI_API_KEY`, uses `env.GEMINI_REASONING_MODEL || DEFAULT_REASONING_MODEL`, and parses `env.GEMINI_THINKING_LEVEL` (falling back to `"medium"` if unset or invalid).
  * Update `generate(llm, req, onText)` so when `llm.provider === "gemini"` and `llm.thinkingLevel` is set, it passes `thinkingConfig: { thinkingLevel: toSdkThinkingLevel(llm.thinkingLevel) }` inside `config`. Existing `llmFromEnv()` callers (`coach`, `romanDisplay`) leave `thinkingLevel` undefined, preserving current behavior.

### 4.2 Domain, Complexity Persona & `helper_agent` (`web/lib/helperPrompts.ts`, `web/lib/helper.ts`)
* **Domain & Complexity Types (`web/lib/helperPrompts.ts`):**
  * `Domain = "engineering"` (default `"engineering"`)
  * `ProblemComplexity = "easy" | "medium" | "hard"` (default `"medium"`)
  * `InterviewComplexity = "friendly" | "standard" | "strict"` (default `"standard"`)
  * Persona builder `helperPersona({ problem, language, domain, problemComplexity, interviewComplexity })`:
    * Reuses `LANGUAGES[lang]` script/pronoun/tone rules and `SPOKEN_STYLE` for `message`.
    * Applies `DOMAIN_PROMPTS[domain]` (for `"engineering"`: focus on data structures, invariants, boundary conditions, runtime/compiler diagnostics, and big-O trade-offs; strictly no runnable code output).
    * Adapts coaching depth and challenge level from `problemComplexity` (`easy` vs `medium` vs `hard`) and `interviewComplexity` (`friendly` vs `standard` vs `strict`).
* **Two Structured Helper Moves (`web/lib/helper.ts`):**
  1. **`code_hint`**
     * **Input:** `{ problem, code, error, pseudocode, history, question, language, script, domain?, problemComplexity?, interviewComplexity? }` (length-capped: `code <= 12000`, `error <= 3000`, `pseudocode <= 2000`, `history <= 4000`, `question <= 1000`).
     * **Schema (`codeHint`):**
       * `message: string` — 1–2 short spoken sentences in `language` explaining *why* the issue happens or what to check next.
       * `editorHint: string` — 1 concise plain-English comment line (max 160 chars, stripped of any leading `#`/`//`/`--`, fences, or newlines).
       * `targetLine: number | null` — 1-based line number in `code` where the comment should be placed immediately above (or `null` if top of editor).
  2. **`alternatives`**
     * **Input:** `{ problem, code, approach, language, script, domain?, problemComplexity?, interviewComplexity? }`.
     * **Schema (`alternatives`):**
       * `message: string` — 1–2 short spoken sentences in `language` starting with *"Have you thought of any other approaches?"* (localized) followed by the core alternative angle (one-shot, no duplicate lead card).
       * `approaches: Array<{ name: string; intuition: string; timeComplexity: string; spaceComplexity: string; tradeoff: string }>` — 2–3 distinct alternative approaches (capped at 3) compared to the student's current code/approach.

### 4.3 API Routing (`web/app/api/coach/route.ts`, `web/lib/coach.ts`, `web/app/api/session/route.ts`)
* Update `spokenSentences(json, requireMove = true)` in `web/lib/coach.ts` so `helper.ts` can pass `requireMove = false` and stream `"message"` sentences over NDJSON immediately without waiting for a `"move"` field.
* Extend `POST /api/coach` to dispatch `step === "code_hint"` → `helperHint` and `step === "alternatives"` → `helperAlternatives` using `reasoningLlmFromEnv()` (returning `503` if unconfigured). Reuses `limited(req)`, `logCost("coach", req, r.cost, problemKey)`, NDJSON streaming, and `withDisplay(..., problemKey)`.
* Extend `web/app/api/session/route.ts`:
  * Include `"code"` (and keep `"done"` for backward compatibility with existing MongoDB documents) in `PHASES`.
  * Sanitize `Card.speakable` and `Card.approaches` in `sanitizeCard()`.
  * Persist optional `codeTurns` (`string[]`, capped) and `acceptedPrompted` (`boolean`) in `SavedSession`.

### 4.4 Session State Machine & Flow (`web/lib/session.ts`)
```mermaid
stateDiagram-v2
  [*] --> explain
  explain --> gap: gap question
  explain --> confirm: restate
  gap --> confirm: gap closed / max hints
  confirm --> repeat: Yes -> insert pseudocode + Model English
  repeat --> code: Score card shown (or "Skip to coding")
  code --> code: Hint button / single-turn voice -> reads code + error -> comment hint in editor
  code --> code: Submit Accepted / "Other approaches" -> "Have you thought of any other approaches?" + alternatives card
```
* **Phase change:** Transition `repeat` completion (`over` is true) and `skipToCode()` to `phase: "code"` (`stageOf("code") === 2`, while keeping `UI_EN.done` text on the completion score card). Map legacy hydrated `"done"` sessions to `"code"`.
* **Voice, TTS & Single-Turn Mic in `"code"` phase:**
  * Entering `"code"` calls `stopLoop()` so continuous hands-free listening never picks up keyboard clicks.
  * **Decoupled auto-TTS for `"code"` replies:** `Card.speakable?: boolean` enables auto-TTS in `add()` when `state.handsFree && (looping || c.speakable) && c.who === "nischay"`. `resume()` keeps `loop(false)` when `state.phase === "code"`. Hint and alternative cards also render a **Listen** button.
  * **Single-turn voice queries in `"code"`:** Tapping the mic (or `Space`) in `"code"` records a single utterance without enabling continuous `looping`. `hear()` in `"code"` routes spoken alternative-approach requests to `askAlternatives()`, and routes any other spoken debugging question to `askCodeHint(text)`, appending to `codeTurns` so repeated hints build on earlier ones.
* **Triggers & `alternatives` one-shot flow:**
  * `actionsOf(s)` in `"repeat"` includes `[{ label: s.ui.skipToCode, run: "skipToCode" }]`; in `"code"` returns `[{ label: s.ui.askHint, run: "askCodeHint" }, { label: s.ui.otherApproaches, run: "askAlternatives" }]`.
  * `notifyCodeOutcome({ accepted: true })` triggers `askAlternatives()` once per problem until `restart()` or `updateProblem()`.

### 4.5 Editor & Page Integration (`extension/main-world.js`, `extension/src/site.ts`, `extension/src/content.ts`, `web/app/page.tsx`)
* **`extension/main-world.js`:**
  * Handles `{ nischay: "read-code", id }` → posts `{ nischay: "code-read", id, code, lang }`.
  * Handles `{ nischay: "code-hint", hint, targetLine }` → inserts `${marker} Hint: ${hint}\n` above `targetLine` (1-based; falls back to line `1`) preserving leading indentation and `pushUndoStop()` in Monaco; posts `{ nischay: "code-hint-failed" }` on failure.
* **`extension/src/site.ts`:**
  * Extends `readerFor(hostname, doc)` with `status(): { error: string; accepted: boolean }`:
    * `accepted: true` **only** from `[data-e2e-locator="submission-result"]` (`/\bAccepted\b/i` without error indicators).
    * `error` extracted from `[data-e2e-locator="submission-result"]` and `[data-e2e-locator="console-result"]` (plus compile/runtime alert blocks outside `#nischay-root` and editors), capped at 3000 chars.
* **`extension/src/content.ts` & `web/app/page.tsx`:**
  * Implement `readCodeContext` and `insertCodeHint`.
  * `content.ts` observes DOM mutations in `"code"` phase and calls `session.notifyCodeOutcome({ accepted: true })` once when Submit `Accepted` appears.
  * `page.tsx` provides a collapsible demo error textarea in `"code"` phase for local testing.
  * Both render **Listen** buttons on `c.speakable` cards and structured `c.approaches` cards.
