# Coding Helper Agent & Alternative Approaches Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend Nischay's coaching session into the live coding phase with a reasoning-model `helper_agent` (`gemini-3.8-flash`, `thinkingLevel: "medium"`), domain/complexity-tuned personas, targeted comment-only editor debug hints, and a Submit-triggered alternative approaches engine.

**Architecture:** `web/lib/llm.ts` adds `reasoningLlmFromEnv()` and `thinkingConfig.thinkingLevel` support while keeping the fast voice coach on `gemini-3.5-flash-lite`. A modular `web/lib/helper.ts` + `web/lib/helperPrompts.ts` pair powers `step: "code_hint"` and `step: "alternatives"` via `POST /api/coach`, reusing rate limits, Access Code auth, `problemKey` cost logging, NDJSON sentence streaming, and `background.ts` relay. `web/lib/session.ts` and `web/app/api/session/route.ts` add and persist a silent-coding `"code"` phase with single-turn voice queries, decoupled auto-TTS, `extension/main-world.js` code read + targeted comment insertion, and `extension/src/site.ts` Submit-only `Accepted` + error scraping.

**Tech Stack:** Next.js 15 (App Router), TypeScript, `@google/genai` (`^3.6.1`, `ThinkingLevel`), OpenAI-compatible fallback (`openai`), MongoDB (`mongodb`, optional persistence), Chrome MV3 (`esbuild`), Playwright (`@playwright/test`).

**Spec:** [`docs/superpowers/specs/2026-12-13-coding-helper-approaches-design.md`](../specs/2026-12-13-coding-helper-approaches-design.md)

## Global Constraints

- Preserve [ADR 0004](../../adr/0004-never-generate-code.md): never insert runnable fix/solution code into the editor; `editorHint` must always be sanitized into a single comment line (`max 160 chars`, no code fences or newlines).
- Keep fast Socratic voice coaching (`step: "understand" | "score"`) on `GEMINI_MODEL` (`gemini-3.5-flash-lite`) with no `thinkingConfig`.
- Default reasoning config: `GEMINI_REASONING_MODEL=gemini-3.8-flash` and `GEMINI_THINKING_LEVEL=medium`.
- Default persona config (no UI controls yet): `domain = "engineering"`, `problemComplexity = "medium"`, `interviewComplexity = "standard"`.
- In `"code"` phase, continuous hands-free mic looping must stay **off** (`loop(false)`), while auto-TTS for `"code"` replies runs when `handsFree` is on (and **Listen** buttons appear on hint/alternative cards).
- On LeetCode, `accepted: true` triggers **only** from `[data-e2e-locator="submission-result"]` (Submit), never `[data-e2e-locator="console-result"]` (sample Run); both containers are checked for `error`.
- Keep MongoDB persistence (`/api/session`) backward-compatible with previously saved `"done"` sessions and strictly sanitized for new `Card` (`speakable`, `approaches`) and `SavedSession` (`codeTurns`, `acceptedPrompted`) fields.
- Keep `cd web && npm run typecheck && npm run lint && npm run build:extension` passing with synced extension bundles.

## Review Focus

- **Sample Run vs. Submit `Accepted`:** Clicking Run on LeetCode shows `"Accepted"` inside `console-result`; `site.status()` must return `accepted: false` there and only return `accepted: true` for `submission-result`.
- **Hint Sanitization Against Code Injection:** If `gemini-3.8-flash` emits backticks, multi-line code, or leading `#`/`//` inside `editorHint`, `sanitizeEditorHint()` must collapse/strip them to one safe comment line without corrupting indentation or code below `targetLine`.
- **Invalid/Out-of-Bounds `targetLine`:** If `targetLine` is `null`, `<= 0`, or exceeds editor line count, `main-world.js` and `web/app/page.tsx` must fall back cleanly to line `1` without throwing.
- **Repeated `Accepted` Mutations & Reload Persistence:** `MutationObserver` fires repeatedly as LeetCode re-renders result panels, and reloading a solved problem restores `"code"` from `/api/session`; `notifyCodeOutcome({ accepted: true })` must fire `alternatives` at most once per problem until `restart()` or `updateProblem()`, including across session hydration.
- **Continuous Mic Leak in `"code"` Phase:** Tapping the mic in `"code"` with `handsFree = true` must process a single utterance and return to paused idle—never keeping the mic open while the student types code.

---

### Task 1: Reasoning Model Env & `thinkingLevel` Support

**Files:**
- Modify: `.env.example`
- Modify: `web/lib/llm.ts:1-63`
- Test: `web/tests/llm.spec.ts`

**Interfaces:**
- Produces in `web/lib/llm.ts`:
  - `export type ThinkingLevelName = "minimal" | "low" | "medium" | "high";`
  - `export const DEFAULT_REASONING_MODEL = "gemini-3.8-flash";`
  - `export const DEFAULT_THINKING_LEVEL: ThinkingLevelName = "medium";`
  - `export type Llm = { provider: "gemini" | "openai"; apiKey: string; model: string; baseUrl?: string; usdPerM?: [number, number]; thinkingLevel?: ThinkingLevelName };`
  - `export function reasoningLlmFromEnv(env?: Record<string, string | undefined>): Llm | undefined;`
  - `generate()` passes `thinkingConfig: { thinkingLevel: ThinkingLevel[level] }` on Gemini calls when `llm.thinkingLevel` is set.

- [ ] **Step 1: Write the failing tests in `web/tests/llm.spec.ts`**

Add tests asserting:
1. `reasoningLlmFromEnv({})` returns `undefined`.
2. `reasoningLlmFromEnv({ GEMINI_API_KEY: "k" })` returns `{ provider: "gemini", apiKey: "k", model: "gemini-3.8-flash", thinkingLevel: "medium" }`.
3. `reasoningLlmFromEnv({ GEMINI_API_KEY: "k", GEMINI_REASONING_MODEL: "gemini-3.8-flash", GEMINI_THINKING_LEVEL: "invalid" })` falls back to `thinkingLevel: "medium"`.
4. `reasoningLlmFromEnv({ GEMINI_API_KEY: "k", GEMINI_THINKING_LEVEL: "HIGH" })` normalizes to `thinkingLevel: "high"`.
5. `reasoningLlmFromEnv({ LLM_PROVIDER: "openai", LLM_API_KEY: "k", LLM_BASE_URL: "http://x/v1", LLM_MODEL: "m", LLM_REASONING_MODEL: "r" })` picks `model: "r"` and omits `thinkingLevel`.
6. `llmFromEnv({ GEMINI_API_KEY: "k" })` still has `thinkingLevel: undefined`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx playwright test tests/llm.spec.ts`
Expected: FAIL (`reasoningLlmFromEnv` not exported).

- [ ] **Step 3: Update `.env.example` and implement `reasoningLlmFromEnv` + `thinkingConfig` in `web/lib/llm.ts`**

- In `.env.example`, add `GEMINI_REASONING_MODEL=gemini-3.8-flash`, `GEMINI_THINKING_LEVEL=medium`, and optional `# LLM_REASONING_MODEL=gemini-3.8-flash`.
- In `web/lib/llm.ts`:
  - Import `ThinkingLevel` from `@google/genai`.
  - Map `ThinkingLevelName` (`"minimal" | "low" | "medium" | "high"`) to `ThinkingLevel` (`MINIMAL`, `LOW`, `MEDIUM`, `HIGH`).
  - Parse `env.GEMINI_THINKING_LEVEL?.trim().toLowerCase()`, defaulting to `"medium"` if missing or invalid.
  - Inside `generate()` for `llm.provider === "gemini"`, include `...(llm.thinkingLevel && { thinkingConfig: { thinkingLevel: THINKING_MAP[llm.thinkingLevel] } })` inside `config`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx playwright test tests/llm.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add .env.example web/lib/llm.ts web/tests/llm.spec.ts
git commit -m "feat(llm): add reasoning model env and thinkingLevel support"
```

---

### Task 2: Domain & Complexity-Aware `helper_agent` and Prompts

**Files:**
- Modify: `web/lib/prompts.ts` (export `SPOKEN_STYLE`, `NATIVE`)
- Create: `web/lib/helperPrompts.ts`
- Create: `web/lib/helper.ts`
- Test: `web/tests/helper.spec.ts`

**Interfaces:**
- Produces in `web/lib/helperPrompts.ts`:
  - `export type Domain = "engineering";`
  - `export type ProblemComplexity = "easy" | "medium" | "hard";`
  - `export type InterviewComplexity = "friendly" | "standard" | "strict";`
  - `export const DEFAULT_DOMAIN: Domain = "engineering";`
  - `export const DEFAULT_PROBLEM_COMPLEXITY: ProblemComplexity = "medium";`
  - `export const DEFAULT_INTERVIEW_COMPLEXITY: InterviewComplexity = "standard";`
  - `export type AlternativeApproach = { name: string; intuition: string; timeComplexity: string; spaceComplexity: string; tradeoff: string };`
  - `export const HELPER_SCHEMAS: { codeHint: object; alternatives: object };` (both schemas put `"message"` first in `propertyOrdering`)
  - `export function helperPersona(opts: { problem: { title: string; statement: string }; language: Language; domain?: Domain; problemComplexity?: ProblemComplexity; interviewComplexity?: InterviewComplexity }): string;`
  - `export const helperPrompts: { codeHint: (args: { code: string; error: string; pseudocode: string[]; history: string; question: string }) => string; alternatives: (args: { code: string; approach: string }) => string };`
- Produces in `web/lib/helper.ts`:
  - `export function sanitizeEditorHint(raw: unknown): string;`
  - `export async function helperHint(body: any, llm: Llm, onSpeak?: (text: string) => void): Promise<{ status: number; data: any; cost?: Cost }>;`
  - `export async function helperAlternatives(body: any, llm: Llm, onSpeak?: (text: string) => void): Promise<{ status: number; data: any; cost?: Cost }>;`

- [ ] **Step 1: Write the failing tests in `web/tests/helper.spec.ts`**

Test with an in-memory fake `Llm` (no network):
1. `helperPersona` includes `"engineering"` domain guidance, adapts wording for `problemComplexity: "hard"` + `interviewComplexity: "strict"` vs defaults (`"medium"`, `"standard"`), and preserves `LANGUAGES[lang]` script/pronoun rules.
2. `sanitizeEditorHint` strips markdown code fences, newlines, and leading `//` / `#` / `--`, and caps output at `160` characters.
3. `helperHint` caps `code` (12,000 chars), `error` (3,000 chars), `pseudocode`, and `history` (4,000 chars), sanitizes `editorHint`, validates `targetLine` as a positive integer or `null`, and falls back to defaults for unknown `domain`/`problemComplexity`/`interviewComplexity`.
4. `helperAlternatives` caps `approaches` to max `3` normalized entries and guarantees a non-empty `message`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx playwright test tests/helper.spec.ts`
Expected: FAIL (`Cannot find module '../lib/helper'`).

- [ ] **Step 3: Implement `web/lib/helperPrompts.ts` and `web/lib/helper.ts`**

- Reuse `LANGUAGES`, `SPOKEN_STYLE`, `NATIVE` exported from `web/lib/prompts.ts`.
- In `HELPER_SCHEMAS.codeHint`, set `propertyOrdering: ["message", "editorHint", "targetLine"]` (`required: ["message", "editorHint", "targetLine"]`, `targetLine: { type: ["integer", "null"] }`).
- In `HELPER_SCHEMAS.alternatives`, set `propertyOrdering: ["message", "approaches"]`.
- Instruct `alternatives` prompt to open `message` with *"Have you thought of any other approaches?"* (localized in `language` when not `"english"`) followed by 1–2 short spoken sentences, and return 2–3 distinct `approaches`.
- Instruct `codeHint` prompt never to output runnable code in `message` or `editorHint`, only conceptual/diagnostic guidance pointing at the bug or edge case.
- On invalid JSON / provider error, `helperHint` and `helperAlternatives` return `{ status: 502, data: { error: ... }, cost }` matching `coach()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx playwright test tests/helper.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/lib/prompts.ts web/lib/helperPrompts.ts web/lib/helper.ts web/tests/helper.spec.ts
git commit -m "feat(helper): add domain and complexity-aware helper_agent"
```

---

### Task 3: `/api/coach` Routing & Streaming Support for `helper_agent`

**Files:**
- Modify: `web/lib/coach.ts:27-37` (`spokenSentences`)
- Modify: `web/app/api/coach/route.ts:1-70`
- Test: `web/tests/helper.spec.ts`

**Interfaces:**
- Modifies `web/lib/coach.ts`: `export function spokenSentences(json: string, requireMove = true): string[] | undefined` — when `requireMove === false`, extracts sentences directly from `"message"` without waiting for `"move"`.
- Modifies `web/app/api/coach/route.ts`: dispatches `step === "code_hint"` → `helperHint` and `step === "alternatives"` → `helperAlternatives` using `reasoningLlmFromEnv()` (returning `503` if unset), preserving `logCost("coach", req, r.cost, problemKey)` and `withDisplay(..., problemKey)`.

- [ ] **Step 1: Write failing tests for `spokenSentences(..., false)` and `/api/coach` `code_hint` / `alternatives` routing**

Add tests in `web/tests/helper.spec.ts` checking:
1. `spokenSentences('{"message":"First check bounds. ', false)` returns `["First check bounds."]`.
2. Calling `/api/coach` `POST` handler with `step: "code_hint"` and `step: "alternatives"` against an OpenAI-compat local fake server returns `200` JSON (and streams `{ speak }` NDJSON lines when `Accept: application/x-ndjson` is set) using `LLM_REASONING_MODEL`.
3. Calling `/api/coach` `POST` with `step: "code_hint"` when keys are unset returns `503`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx playwright test tests/helper.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Update `spokenSentences` in `web/lib/coach.ts`, wire `spokenSentences(t, false)` in `web/lib/helper.ts`, and update `POST` in `web/app/api/coach/route.ts`**

- In `web/lib/coach.ts`, add `requireMove = true` parameter to `spokenSentences`. When `requireMove` is `false`, skip the `"move"` regex gate and parse `"message"` directly.
- In `web/lib/helper.ts`, emit finished sentences from `spokenSentences(t, false)` to `onSpeak`.
- In `web/app/api/coach/route.ts`:
  - Parse `input` before choosing the LLM (`const isHelper = input?.step === "code_hint" || input?.step === "alternatives"`).
  - Pick `const llm = isHelper ? reasoningLlmFromEnv() : llmFromEnv();` and return `503` with `llmKeyHint()` if undefined.
  - Route `code_hint` → `helperHint`, `alternatives` → `helperAlternatives`, else `coach`, preserving `logCost("coach", req, r.cost, problemKey)` and `withDisplay(..., problemKey)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx playwright test tests/helper.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/lib/coach.ts web/lib/helper.ts web/app/api/coach/route.ts web/tests/helper.spec.ts
git commit -m "feat(api): route code_hint and alternatives through /api/coach with reasoning LLM"
```

---

### Task 4: Session `"code"` Phase, Decoupled Auto-TTS, Single-Turn Voice & Persistence

**Files:**
- Modify: `web/lib/languages.ts`
- Modify: `web/lib/session.ts`
- Modify: `web/app/api/session/route.ts`
- Test: `web/tests/coach.spec.ts`, `web/tests/session.spec.ts`

**Interfaces:**
- Modifies `web/lib/languages.ts`: add `skipToCode`, `otherApproaches`, `alternativesTitle`, `codeHintFailed` to `UI_EN` and all `Ui` language maps.
- Modifies `web/lib/session.ts`:
  - `export type Phase = "explain" | "gap" | "confirm" | "repeat" | "code";`
  - `export const stageOf = (p: Phase) => (p === "repeat" ? 1 : p === "code" ? 2 : 0);`
  - `Card` adds optional `approaches?: AlternativeApproach[]` and `speakable?: boolean`.
  - `SavedSession` adds optional `codeTurns?: string[]` and `acceptedPrompted?: boolean`.
  - `Action` adds `"askCodeHint" | "askAlternatives" | "skipToCode"`.
  - `Host` adds optional `readCodeContext?: () => Promise<{ code: string; error: string; accepted?: boolean }>` and `insertCodeHint?: (hint: string, targetLine?: number | null) => void`.
  - `createSession` returns `askCodeHint`, `askAlternatives`, `skipToCode`, `notifyCodeOutcome(outcome: { accepted?: boolean })`.
- Modifies `web/app/api/session/route.ts`:
  - `PHASES` includes `"code"` and `"done"` (legacy `"done"` normalized to `"code"` on hydrate).
  - `sanitizeCard()` validates `speakable` and `approaches[]`.
  - `parsePutBody()` validates optional `codeTurns` and `acceptedPrompted`.

- [ ] **Step 1: Write failing tests in `web/tests/coach.spec.ts` and `web/tests/session.spec.ts`**

Add tests covering:
1. In `coach.spec.ts`: reaching score `>= 4` renders `uiFor("english").done`, sets stage to `"Code"`, stops continuous hands-free listening, and shows `"Give me a hint"` + `"Other approaches"`.
2. In `coach.spec.ts`: clicking `"Skip to coding"` in `"repeat"` enters `"code"` immediately.
3. In `coach.spec.ts`: clicking `"Give me a hint"` in `"code"` calls `/api/coach` with `step: "code_hint"`, passes `code` and `error` from the host, displays the hint card with a **Listen** button, and triggers editor comment insertion.
4. In `coach.spec.ts`: tapping mic (`Space`) in `"code"` when `handsFree` is `true` captures one utterance, routes `"other approaches"` phrases to `alternatives` and other coding questions to `code_hint` (appending `codeTurns`), and leaves hands-free **inactive** afterward.
5. In `coach.spec.ts`: `notifyCodeOutcome({ accepted: true })` triggers `step: "alternatives"` once per problem until `restart()` or `updateProblem()`.
6. In `session.spec.ts`: `PUT /api/session` persists and `GET /api/session` restores `"code"` phase, `approaches` cards, `speakable`, `codeTurns`, and `acceptedPrompted` (preventing duplicate `alternatives` prompt after reload).

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd web && npx playwright test tests/coach.spec.ts tests/session.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Update `web/lib/languages.ts`, `web/lib/session.ts`, and `web/app/api/session/route.ts`**

- In `web/lib/languages.ts`, add `skipToCode`, `otherApproaches`, `alternativesTitle`, `codeHintFailed` to `UI_EN` and every `Ui` object.
- In `web/lib/session.ts`:
  - Update `Phase`, `stageOf`, `actionsOf`:
    - `"repeat"` → `[{ label: s.ui.skipToCode, run: "skipToCode" }]`
    - `"code"` → `[{ label: s.ui.askHint, run: "askCodeHint" }, { label: s.ui.otherApproaches, run: "askAlternatives" }]`
  - Update `add(c)` auto-TTS guard: `if (!(state.handsFree && (looping || c.speakable) && c.who === "nischay")) return;`.
  - Update `resume()` guard: `if (state.phase === "code" || state.cards.at(-1)?.who === "error") return loop(false);`.
  - In `micDown()`: if `state.phase === "code"`, `unlock(); record(false); return;` (single-turn capture without enabling `loop(true)`).
  - Track `codeTurns: string[]` and `acceptedPrompted = false`, include them in `persist()` / `hydrate()` (mapping legacy `"done"` → `"code"`), and reset them in `reset()` / `updateProblem()`.
  - Implement `askCodeHint(question?)`, `askAlternatives()`, `skipToCode()`, and `notifyCodeOutcome()`.
- In `web/app/api/session/route.ts`, accept `"code"` (and `"done"`), sanitize `Card.speakable` + `Card.approaches`, and validate `codeTurns` + `acceptedPrompted`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd web && npx playwright test tests/coach.spec.ts tests/session.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/lib/languages.ts web/lib/session.ts web/app/api/session/route.ts web/tests/coach.spec.ts web/tests/session.spec.ts
git commit -m "feat(session): add code phase, single-turn voice, decoupled TTS, and persistence"
```

---

### Task 5: Editor Read/Hint Injection & Coding Site Status Scraping

**Files:**
- Modify: `extension/main-world.js`
- Modify: `extension/src/site.ts`
- Test: `web/tests/extension.spec.ts`

**Interfaces:**
- `extension/main-world.js` window messages:
  - Inbound `{ nischay: "read-code", id }` → posts `{ nischay: "code-read", id, code, lang }`.
  - Inbound `{ nischay: "code-hint", hint, targetLine }` → inserts `${commentMarker} Hint: ${hint}\n` above `targetLine` (1-based; falls back to line `1`), preserving line indentation & Monaco undo stops; posts `{ nischay: "code-hint-failed" }` if no editor found.
- `extension/src/site.ts`: `readerFor(hostname, doc)` adds `status(): { error: string; accepted: boolean }`.

- [ ] **Step 1: Write failing tests in `web/tests/extension.spec.ts`**

Add tests covering:
1. `main-world.js` `read-code` reads text from global Monaco, React-fiber Monaco, Ace, CodeMirror 6, and `<textarea>`.
2. `main-world.js` `code-hint` inserts an indented `# Hint: ...` or `// Hint: ...` comment immediately above `targetLine` (e.g., line 3) in Monaco/CodeMirror/textarea with `pushUndoStop()`, and falls back to line `1` when `targetLine` is `null` or out of bounds.
3. `readerFor("leetcode.com", doc).status()`:
   - Returns `{ accepted: false, error: "" }` when `[data-e2e-locator="console-result"]` shows `"Accepted"` (sample Run).
   - Returns `{ accepted: true, error: "" }` when `[data-e2e-locator="submission-result"]` shows `"Accepted"` (Submit).
   - Extracts bounded error text when `console-result` or `submission-result` shows `Compile Error`, `Runtime Error`, or `Wrong Answer`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx playwright test tests/extension.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `read-code` / `code-hint` in `extension/main-world.js` and `status()` in `extension/src/site.ts`**

- Refactor `extension/main-world.js` editor discovery cleanly so `pseudocode`, `read-code`, and `code-hint` share Monaco/Ace/CodeMirror/textarea lookup without duplicating traversal logic.
- Clamp `targetLine` to `1..lineCount` (falling back to `1` when `null` or invalid), match leading whitespace of that line, and format `${commentMarker} Hint: ${hint}\n`.
- In `extension/src/site.ts`, inspect `[data-e2e-locator="submission-result"]` for `accepted` (`/\bAccepted\b/i` when no error indicators), and inspect `[data-e2e-locator="submission-result"], [data-e2e-locator="console-result"]` (plus compile/runtime alert blocks outside `#nischay-root` and code editors) for `error` (capped at 3000 chars).

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx playwright test tests/extension.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add extension/main-world.js extension/src/site.ts web/tests/extension.spec.ts
git commit -m "feat(extension): read editor code, insert line hints, and scrape LeetCode status"
```

---

### Task 6: Extension & Web Demo UI Wiring + Final Verification

**Files:**
- Modify: `extension/src/content.ts`
- Modify: `web/app/page.tsx`
- Modify: `web/app/globals.css`
- Test: `web/tests/extension.spec.ts`, `web/tests/coach.spec.ts`

**Interfaces:**
- `extension/src/content.ts`:
  - `readCodeContext()` resolves `main-world.js` `read-code` (with 500ms timeout fallback to `{ code: "", lang: "" }`) + `site.status()`.
  - `insertCodeHint(hint, targetLine)` posts `{ nischay: "code-hint", hint, targetLine }` and listens for `code-hint-failed`.
  - `MutationObserver` debounces `site.status()` when `session.state.phase === "code"` and calls `session.notifyCodeOutcome({ accepted: true })` once when `accepted` becomes `true`.
  - `cardEl()` renders **Listen** button on `c.speakable` cards and renders `c.approaches` cards cleanly.
- `web/app/page.tsx`:
  - Wires `codeRef`, `demoError` textarea (shown in `"code"` phase), `readCodeContext`, `insertCodeHint` (inserting `# Hint: ...` above `targetLine`), **Listen** button on `c.speakable` cards, and `c.approaches` rendering.

- [ ] **Step 1: Write failing end-to-end tests in `web/tests/extension.spec.ts` and `web/tests/coach.spec.ts`**

1. In `extension.spec.ts`: Full flow through `explain` → `confirm` → `Skip to coding` → LeetCode DOM error appears → click **Give me a hint** → `main-world.js` receives `code-hint` with `targetLine` and inserts comment → LeetCode DOM `submission-result` switches to `Accepted` → panel asks *"Have you thought of any other approaches?"* and renders the alternatives list.
2. In `coach.spec.ts`: Web demo flow enters `"code"` phase, user enters a traceback in the demo error box and clicks **Give me a hint**, comment hint appears in Monaco editor state, and clicking **Other approaches** renders the structured alternatives card.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd web && npx playwright test tests/extension.spec.ts tests/coach.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Implement UI wiring in `extension/src/content.ts`, `web/app/page.tsx`, and `web/app/globals.css`, then rebuild extension bundle**

- Add `.approaches` card styles inside `extension/src/content.ts` Shadow DOM and `web/app/globals.css`.
- Rebuild `extension/*.js` via `cd web && npm run build:extension`.

- [ ] **Step 4: Run full verification suite**

Run:
```bash
cd web && npm run build:extension && npm run typecheck && npm run lint && npm test
```
Expected: All 4 commands exit `0` with all Playwright tests passing and `extension/` compiled bundles up to date.

- [ ] **Step 5: Commit**

```bash
git add extension/src/content.ts extension/content.js extension/background.js extension/popup.js web/app/page.tsx web/app/globals.css web/tests/extension.spec.ts web/tests/coach.spec.ts
git commit -m "feat(ui): wire coding helper hints and alternative approaches into extension and web demo"
```
