# Voice-first coach Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every coach turn one spoken reply in native script, keep the student in a stage until they have said every core step, offer a Roman display script, and cut the time to first sound from about 3.5–5 s to about 2–2.5 s.

**Architecture:** The server owns the reply contract: `prompts.ts` holds the prompts, `coach.ts` streams one Gemini call, applies the stage gate before anything is spoken, sends one `{ speak }` line per finished sentence, then the final reply (with Roman `display` text when asked). The browser `Session` keeps one card per turn, speaks native text, shows the chosen script, streams voice, and transcribes speculatively at the start of the quiet window.

**Tech Stack:** Next.js 15 route handlers, TypeScript, `@google/genai`, Sarvam REST (`saaras:v4`, `bulbul:v4-flash`, `/transliterate`), Playwright tests, esbuild for the extension.

**Spec:** `docs/superpowers/specs/2026-12-10-voice-first-coach-design.md`. Read it before any task. Terms are from `GLOSSARY.md`.

## Global Constraints

- One Gemini call per coaching turn (ADR 0002); at most one transliteration call more, never on the path to the first spoken word.
- Gap Question cap stays `MAX_GAP_QUESTIONS = 2`; new `MAX_HINTS = 2`; pass score 4/5 and 3 Attempts are unchanged.
- Speech (text-to-speech input, transcripts sent to Gemini) is native script with English words in Latin letters; English is its own Language Mix with no Script choice.
- Script setting: `"native"` (default) or `"roman"`, `localStorage` key `nischay.script`.
- Pseudocode reaches the editor only after Confirmation. The model never writes code.
- Cost is logged server-side only (`logCost`), never sent to the client.
- Hands-free quiet window stays `SILENCE_MS = 1200`; speculative transcription starts at `SPECULATE_MS = 600`.
- Sarvam transliteration: `POST https://api.sarvam.ai/transliterate`, body `{ input, source_language_code, target_language_code: "en-IN" }`, `input` at most 1000 characters. Confirm field names against the current API reference before coding.
- Sarvam streamed voice: `POST https://api.sarvam.ai/text-to-speech/stream`, same body as `/text-to-speech` (see `web/scripts/latency.mts` `ttsStream`).
- `main` is protected: all work on `feat/voice-first-coach`, one PR at the end (`AGENTS.md`).
- Every task ends with `cd web && npm run typecheck && npm run lint && npx playwright test` green.

## Review Focus

1. **Roman text over 1000 characters** (a long Restatement): it must be split at sentence ends into ≤1000-character pieces, never cut mid-word or rejected. Test in Task 4.
2. **Both transliteration providers fail**: the card shows the native text, with no error card and no delay to the voice. Test in Task 5.
3. **Sentence splitting on numbers and missing final punctuation** ("1.5 times", "O of n", a message ending without a full stop): no split inside a number, and the last fragment is spoken once its JSON string closes. Test in Task 3.
4. **Start over or a language change while sentences are still arriving**: queued and later sentences are dropped and the mic doesn't reopen. Test in Task 6.
5. **The student speaks again after the speculative clip was sent**: the speculative transcript is discarded and only the full clip reaches the coach. Test in Task 8.

---

### Task 1: Baseline latency and new latency rows

Measure before changing anything, so the target can be checked.

**Files:**
- Modify: `web/scripts/latency.mts`
- Modify: `docs/testing/LATENCY.md`

**Interfaces:**
- Produces: two new rows, `(g) coach: first { speak } line` and `(h) end to end: quiet → first audio byte (Hands-free, excluding the 1.2 s window)`, printed like the existing rows.

- [ ] **Step 1:** Add row (g): POST the recorded clip's transcript to a locally running `/api/coach` (`npm run dev`) with `Accept: application/x-ndjson`, and time the first line. Add row (h) = (a) + (g) + Sarvam streamed first byte for that line's text.
- [ ] **Step 2:** Run `cd web && npm run latency -- ../tmp/nischay-latency` on `main`'s behaviour (this branch has no code changes yet). Expected: rows (a)–(h) print medians.
- [ ] **Step 3:** Add a dated "Before voice-first (10 Dec 2026)" table to `LATENCY.md` with the medians.
- [ ] **Step 4:** Commit: `git commit -m "Latency: time the first spoken line and end to end before the voice-first change"`.

---

### Task 2: Languages: Script, native Hinglish, Roman sets, spoken fixed lines

**Files:**
- Modify: `web/lib/languages.ts`
- Create: `web/scripts/romanize-ui.mts` (one-off generator, kept for regenerating; run like `latency` with `node --env-file=../.env`)
- Modify: `web/package.json` (script `romanize-ui`, same esbuild pattern as `latency`)
- Test: `web/tests/coach.spec.ts`

**Interfaces:**
- Produces:
  - `export type Script = "native" | "roman"`, `export const DEFAULT_SCRIPT: Script = "native"`, `export const isScript(x: unknown): x is Script`
  - `export const uiFor = (l: Language, s: Script = DEFAULT_SCRIPT): Ui` — English ignores `s`; Hinglish native is the new Devanagari set, Hinglish roman is today's `UI_HINGLISH`; others: native is today's set, roman is the generated set.
  - New `Ui` keys: `shareProblem` (replaces the English-only `SHARE_PROBLEM` reply), `gapFallback` (a Gap Question that names no step: "Almost there. One important step is still missing. Can you walk me through the whole approach again?"), `tryAgain` (English set only is used; every set carries it), `script` label, `native` and `roman` option labels.
  - `LANGUAGES.hinglish.browser` becomes `"hi-IN"`.

- [ ] **Step 1: Write the failing tests**

```ts
test("Script: Roman sets are Latin letters, native sets are not, English ignores the choice", () => {
  const latin = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]*$/u;
  for (const l of Object.keys(LANGUAGES) as Language[]) {
    if (l === "english") { expect(uiFor(l, "roman")).toBe(uiFor(l, "native")); continue; }
    expect(uiFor(l, "roman").greeting).toMatch(latin);
    expect(uiFor(l, "native").greeting).not.toMatch(latin);
  }
});
test("spoken fixed lines carry no on-screen directions", () => {
  for (const l of Object.keys(LANGUAGES) as Language[])
    for (const s of ["native", "roman"] as const)
      expect(uiFor(l, s).nowYou).not.toMatch(/editor|hold the mic|click|press/i);
});
```

- [ ] **Step 2:** Run `npx playwright test -g "Script:|spoken fixed lines"`. Expected: FAIL (`uiFor` takes one argument).
- [ ] **Step 3:** Rewrite the spoken fixed lines in `UI_EN` and every set for speech (spec §4): `confirmAsk`, `whichPart`, `nowYou` (a lead-in to the Model Explanation, e.g. "Great. Now listen, then say it like this in English."), `done`, `notHeard`, `holdLonger`, `busy`; add the new keys. Keep screen-only labels (`hold`, `listen`, `startOver`…) as they are.
- [ ] **Step 4:** Write the Devanagari Hinglish set by hand-converting `UI_HINGLISH` (English words stay Latin, as the Marathi set does). Write `romanize-ui.mts` to call Sarvam `/transliterate` for every string of the five native sets plus the new Hinglish one, and print TypeScript. Run it and paste the output into `languages.ts` as `UI_ROMAN`, under a comment `// Machine-transliterated by scripts/romanize-ui.mts; shown before review (spec 2026-12-10). Replace once a native speaker checks a set.` Update the comment above `UI_BY_LANGUAGE` to match.
- [ ] **Step 5:** Add `beforeEach` init in `coach.spec.ts` and `extension.spec.ts`: `localStorage.getItem("nischay.script") ?? localStorage.setItem("nischay.script", "roman")`, so existing Roman Hinglish assertions ("Maine yeh samjha") still hold.
- [ ] **Step 6:** Run the new tests and the full suite. Expected: PASS.
- [ ] **Step 7:** Commit: `git commit -m "Languages: Script choice, native Hinglish, Roman sets, fixed lines written to be spoken"`.

---

### Task 3: Reply contract, prompts and the stage gate (server)

**Files:**
- Modify: `web/lib/prompts.ts`, `web/lib/coach.ts`, `web/lib/session.ts` (only the `MAX_HINTS` constant)
- Create: `docs/adr/0015-checklist-stage-gate.md`
- Modify: `GLOSSARY.md` (add **Core Step**; Hint no longer writes Pseudocode)
- Test: `web/tests/coach.spec.ts`

**Interfaces:**
- Consumes: `uiFor(l, s)`, `Ui.shareProblem`, `Ui.gapFallback` (Task 2).
- Produces, in `coach.ts`:
  - `export type Step = { step: string; said: boolean }`
  - `export type Move = "question" | "hint" | "restate" | "confirmed" | "rejected" | "share_problem"`
  - `export type Understanding = { steps: Step[]; move: Move; message: string; pseudocode: string[]; interview: string; display?: string }` — `message` is the one spoken reply (for `restate`, the Restatement ending with the confirmation question); `pseudocode` and `interview` are non-empty only on `restate`; `restatement` is removed.
  - `export type Score = { attempt: boolean; score: number; strength: string; improve: string }` (unchanged shape).
  - `export function gate(u: Understanding, asked: number, hints: number, ui: Ui): Understanding`
  - `export function spokenSentences(json: string): string[] | undefined`
  - request body adds `hints_given: number` (0..`MAX_HINTS`) and `script: Script`.
- Produces, in `prompts.ts`: `persona(p, lang)`, `prompts.understand(t: string, asked: number, hints: number)`, `prompts.score(t, ref)`, `export const SCORE_SYSTEM: string`, `SCHEMAS.understand` with properties in the order `steps, move, message, pseudocode, interview` (`propertyOrdering` set to that order; `pseudocode` and `interview` not required).
- Produces, in `session.ts`: `export const MAX_HINTS = 2`.

Gate rule, for `gate`:

```
if u.move === "restate" and some step is unsaid and hints < MAX_HINTS:
    return { ...u, move: asked < MAX_GAP_QUESTIONS ? "question" : "hint", message: ui.gapFallback, pseudocode: [], interview: "" }
otherwise return u
```

`spokenSentences` returns `undefined` until `move` is known; `[]` for `confirmed`, `rejected`, a Score, or a `restate` that `gate` would replace (detected as `"said":false` before `"move"` with `hints < MAX_HINTS`; the caller passes that flag, see Step 5); otherwise the finished sentences of `message` so far: a sentence ends at `.`, `?`, `!`, `।` or `॥` followed by whitespace, never between digits, and the remaining text counts as a sentence once the JSON string has closed.

- [ ] **Step 1: Write the failing tests** (replace the three `spokenPart` assertions test)

```ts
test("gate: a restatement with an unsaid core step becomes the fallback Gap Question", () => {
  const ui = uiFor("english");
  const u = { steps: [{ step: "store complement", said: true }, { step: "check before insert", said: false }], move: "restate", message: "So you…", pseudocode: ["a"], interview: "So," } as const;
  expect(gate({ ...u }, 0, 0, ui)).toMatchObject({ move: "question", message: ui.gapFallback, pseudocode: [], interview: "" });
  expect(gate({ ...u }, MAX_GAP_QUESTIONS, 0, ui).move).toBe("hint");
  expect(gate({ ...u }, 0, MAX_HINTS, ui).move).toBe("restate"); // loop guard: restates anyway
  expect(gate({ ...u, steps: [{ step: "x", said: true }] }, 0, 0, ui).move).toBe("restate");
});
test("spokenSentences: whole sentences only, numbers kept, last one once the string closes", () => {
  const head = '{"steps":[{"step":"a","said":true}],"move":"hint","message":"';
  expect(spokenSentences('{"steps":[')).toBeUndefined();
  expect(spokenSentences(head + "Use 1.5 times. Then")).toEqual(["Use 1.5 times."]);
  expect(spokenSentences(head + 'That is O of n. Then check it","pseu')).toEqual(["That is O of n.", "Then check it"]);
  expect(spokenSentences('{"steps":[],"move":"confirmed","message":"","pseu')).toEqual([]);
});
test("prompts: score has its own English system prompt; understand no longer fills gaps", () => {
  expect(SCORE_SYSTEM).not.toContain("Reply to the student in");
  expect(prompts.understand("Student: x", 0, 0)).not.toContain("fill them in yourself");
  expect(prompts.understand("Student: x", 0, 2)).toContain("Hints already given: 2");
  expect(persona({ title: "", statement: "" }, "tamil")).toContain("native script");
});
```

- [ ] **Step 2:** Run `npx playwright test -g "gate:|spokenSentences|prompts:"`. Expected: FAIL (not exported).
- [ ] **Step 3:** Rewrite `prompts.ts` per spec §2, §4, §5: persona says native script with English words in Latin letters, spoken style, no lists or symbols, complexity as "O of n"; the no-problem rule appears once, in `understand`; `understand` defines a Core Step and `said`, is told `Gap questions already asked` and `Hints already given`, gives a Hint at once when the student is stuck, and at `hints >= MAX_HINTS` must restate filling in every unsaid step; `SCORE_SYSTEM` is a short English examiner persona; the guideline "include 3-5 pseudocode steps" for help requests is removed.
- [ ] **Step 4:** Implement `gate` and `spokenSentences` in `coach.ts`; remove `spokenPart`.
- [ ] **Step 5:** In `coach()`: read `hints_given` (clamp 0..`MAX_HINTS`) and `script` (`isScript`, default native); score uses `SCORE_SYSTEM`; the no-problem shortcut returns `{ steps: [], move: "share_problem", message: uiFor(language, "native").shareProblem, pseudocode: [], interview: "" }`; while streaming, call `onSpeak(sentence)` once per new sentence from `spokenSentences`, except when the partial JSON shows `"move":"restate"` with a `"said":false` step and `hints < MAX_HINTS` (the gate will replace it); apply `gate` (with `uiFor(language, "native")`) to the parsed reply. `onSpeak`'s type stays `(text: string) => void`. Check whether `gemini-3.5-flash-lite` thinks by default (`usageMetadata.thoughtsTokenCount` on a real call); if it does, set `thinkingConfig` to the smallest budget that still passes Task 9's gate check, and say which in a code comment.
- [ ] **Step 6:** In `route.ts`: send `{ speak }` for every `onSpeak` call, not only the first; keep the single-body path when no sentence was spoken.
- [ ] **Step 7:** Write ADR 0015 (checklist gate, code decides, loop guard, Pseudocode only after Confirmation) and the glossary entries.
- [ ] **Step 8:** Run the new tests. Expected: PASS. Session tests that use the old reply shape will fail until Task 6; run `npx playwright test -g "gate:|spokenSentences|prompts:|persona"` only.
- [ ] **Step 9:** Commit: `git commit -m "Coach: checklist stage gate, one spoken message, sentence-by-sentence early voice, score's own prompt"`.

---

### Task 4: Native-script transcription and transliteration providers

**Files:**
- Modify: `web/lib/sarvam.ts`, `web/lib/geminiVoice.ts`, `web/lib/voice.ts`, `web/lib/prompts.ts`, `web/lib/cost.ts`
- Test: `web/tests/coach.spec.ts`, `web/tests/cost.spec.ts`

**Interfaces:**
- Produces:
  - `sarvam.transliterate(text: string, language: Language, apiKey: string): Promise<{ status: number; data: { text?: string; error?: string } }>`
  - `geminiVoice.transliterate(text: string, language: Language, apiKey: string, model?: string)` same return plus `cost`; prompt `romanizePrompt(name: string, text: string)` in `prompts.ts` ("Rewrite in Roman letters the way people type in chat; do not translate; English words unchanged; output only the text").
  - `voice.transliterate(text: unknown, language: unknown, k: Keys): Promise<{ status: number; data: { text?: string; error?: string }; cost?: Cost }>` — Sarvam first, Gemini on Sarvam failure (same `keepSarvam` rule), input split by `romanChunks`.
  - `export function romanChunks(text: string, max = 1000): string[]` in `voice.ts`: splits at sentence ends (same ends as `spokenSentences`), then at spaces, each piece ≤ `max`; joined results with a single space.
  - `PRICES.TRANSLIT_INR_PER_1K_CHARS` and `translitCost(chars: number): Cost` in `cost.ts`; look the price up on Sarvam's pricing page and update `PRICES.CHECKED`.
  - Sarvam transcription mode: whichever `saaras:v4` mode returns native script with English words in Latin letters (`codemix` if the API offers it, else `transcribe`); `transcribePrompt` asks for the same.

- [ ] **Step 1: Write the failing tests**

```ts
test("romanChunks: long text splits at sentence ends, every piece within the limit", () => {
  const s = "एक वाक्य है. ".repeat(120);
  const parts = romanChunks(s);
  expect(parts.every((p) => p.length <= 1000)).toBe(true);
  expect(parts.join(" ").replace(/\s+/g, " ").trim()).toBe(s.replace(/\s+/g, " ").trim());
  expect(romanChunks("short")).toEqual(["short"]);
});
test("Sarvam transliteration: 1,000 characters at the checked price", () => {
  expect(translitCost(1000).inr).toBeCloseTo(PRICES.TRANSLIT_INR_PER_1K_CHARS);
});
```

- [ ] **Step 2:** Run `npx playwright test -g "romanChunks|transliteration:"`. Expected: FAIL.
- [ ] **Step 3:** Implement the interfaces above; change the Sarvam transcription mode and `transcribePrompt`.
- [ ] **Step 4:** Check against the real APIs: with `../.env` loaded, transliterate one Tamil and one Devanagari Hinglish sentence and transcribe the clip in `tmp/nischay-latency/`. Expected: Roman output with English words intact; a native-script transcript with English words in Latin letters. Note the mode name used in a code comment.
- [ ] **Step 5:** Run the new tests. Expected: PASS.
- [ ] **Step 6:** Commit: `git commit -m "Voice: native-script transcription, Sarvam transliteration with a Gemini fallback"`.

---

### Task 5: Roman display text from the routes

**Files:**
- Modify: `web/app/api/coach/route.ts`, `web/app/api/transcribe/route.ts`, `web/lib/coach.ts`
- Create: `docs/adr/0014-native-script-speech-display-script.md` (supersedes the Roman-script part of ADR 0010; add a line to ADR 0010 pointing to it)
- Test: `web/tests/coach.spec.ts`

**Interfaces:**
- Consumes: `voice.transliterate`, `translitCost`, `logCost` (Task 4); `Understanding`, `coach()` (Task 3).
- Produces:
  - `/api/coach` final line: the `Understanding` plus `display?: string` (Roman `message`) when `script === "roman"` and the language is not English. Transliteration starts only after the last `{ speak }` line was sent. Its cost is logged with route `"transliterate"`. On failure `display` is omitted.
  - `/api/transcribe` form field `script`; reply `{ transcript: string; language: string | null; display?: string }`, `display` only for Roman and non-English.
  - Single-body (non-streamed) replies carry `display` the same way.

- [ ] **Step 1: Write the failing test** (Review Focus 2; uses `mockCoach` with a reply lacking `display`)

```ts
test("Roman script: a reply without display text shows the native message, no error", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [{ steps: [{ step: "a", said: false }], move: "question", message: "நீங்கள் map-ல் எப்போது சேர்ப்பீர்கள்?", pseudocode: [], interview: "" }]);
  await page.goto("/");
  await page.getByLabel("Language").selectOption("tamil");
  await speak(page, "hash map use pannuven");
  await expect(page.getByText("நீங்கள் map-ல் எப்போது சேர்ப்பீர்கள்?")).toBeVisible();
  await expect(page.locator(".card.error")).toHaveCount(0);
});
```

(This test needs Task 6's session changes to pass; it is written here because it pins this task's contract. Mark it `test.fixme` until Task 6, then remove the mark.)

- [ ] **Step 2:** Implement the route changes; make the coach route accept `script` in the body and the transcribe route accept it in the form.
- [ ] **Step 3:** Check with the dev server and real keys: `curl -N -H 'Accept: application/x-ndjson' -d '{"step":"understand","transcript":"Student: hash map use pannuven","language":"tamil","script":"roman"}' localhost:3000/api/coach`. Expected: one or more `{"speak":…}` lines in Tamil script, then the reply with `display` in Roman letters.
- [ ] **Step 4:** Write ADR 0014.
- [ ] **Step 5:** Commit: `git commit -m "Routes: Roman display text after the voice, native transcripts"`.

---

### Task 6: Session: one reply per turn, gate counts, Script setting, display vs speech

**Files:**
- Modify: `web/lib/session.ts`, `web/app/page.tsx`, `extension/src/content.ts`
- Test: `web/tests/coach.spec.ts`, `web/tests/extension.spec.ts`

**Interfaces:**
- Consumes: `Understanding`, `Move`, `MAX_HINTS` (Task 3); `Script`, `uiFor(l, s)`, `isScript` (Task 2); `display` on coach and transcribe replies (Task 5).
- Produces:
  - `Card` gains `say?: string` (native text to speak; defaults to `text`) and `extra?: { text: string; english: true }` (the second part of a two-part card, spoken with the English voice after the first).
  - `State` gains `script: Script`; session method `setScript(s: Script)` (stores `nischay.script`, resets like `setLanguage`).
  - `Api.transcribe(audio, language, seconds, script)`; `Api.coach` body carries `script` and `hints_given`.
  - Early voice: `early: string[]` (sentences already queued); when the card arrives, the part of `say` already queued is skipped by comparing with whitespace collapsed.

Turn rules (spec §3), replacing today's `understand()` branches:

| Reply | Card | Phase |
|---|---|---|
| `share_problem` | `message`, not counted | explain |
| `question` | `message`; `questionsAsked++` | gap |
| `hint` | title `ui.hintTitle`, `message`; `hintsGiven++`; no Pseudocode | explain (or gap if a question is open) |
| `restate` | title `ui.restated`, `message` (already ends with the question); keep `understood` | confirm |
| `confirmed` | `ui.nowYou` + `extra: interview`; write Pseudocode | repeat |
| `rejected` | `ui.whichPart` | confirm |
| score, `attempt` | one English card: `Score n/5` title, strength, improve, then `UI_EN.tryAgain` or `UI_EN.done` | repeat / done |

- [ ] **Step 1: Update fixtures and write the failing tests.** Change `UNDERSTOOD`, `QUESTION`, `HINT`, `CONFIRMED`, `REJECTED` to the new shape (`steps`, `message` carrying the Restatement, no `restatement`). Add:

```ts
test("one card per Nischay turn, all the way to the score", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [QUESTION, HINT, UNDERSTOOD, CONFIRMED]);
  await page.goto("/");
  const nischay = page.locator(".card.nischay");
  const turn = async (said: string, total: number) => { await speak(page, said); await expect(nischay).toHaveCount(total); };
  await turn("hash map", 2); await turn("pata nahi", 3); await turn("pehle check, phir daalo", 4);
  await turn("haan", 5); await turn("First I store each number…", 6);
});
test("a Hint writes no Pseudocode; only Confirmation does", async ({ page }) => { /* mockCoach [HINT, UNDERSTOOD, CONFIRMED]; assert the editor has no comment lines after the Hint and one block after "haan" */ });
test("hints are counted and sent; after 2 the next reply may restate", async ({ page }) => { /* sent.map(b => b.hints_given) equals [0, 1, 2] over three stuck turns */ });
test("Script: Roman shows display text, speaks native, and is remembered", async ({ page }) => { /* reply with display; card shows display; recordSpeaks gets message; reload keeps the select at Roman */ });
```

Rewrite the existing tests that assert two cards per turn ("Stuck: 'pata nahi' gets a Hint, then the Restatement", "Question cap…", "coach stream: voice request starts before the full reply") to the table above, and the extension test "a Hint with a Restatement writes no Pseudocode" to "a Hint writes no Pseudocode". Remove `test.fixme` from Task 5's test.

- [ ] **Step 2:** Run `npx playwright test`. Expected: the new and rewritten tests FAIL.
- [ ] **Step 3:** Implement the turn rules, `hintsGiven` (reset with `questionsAsked`), `setScript`, `say`/`extra`, and `display` on "you" cards (text = `display ?? transcript`, the coach still receives the native transcript). Recognise the share-problem reply by `move`, not by text; delete the `SHARE_PROBLEM` text comparison.
- [ ] **Step 4:** Add the Script select beside the language select in `page.tsx` and `content.ts` (label `ui.script`, options `ui.native`/`ui.roman`, hidden when the language is English); render `extra` as a second paragraph with its own Listen button (English voice).
- [ ] **Step 5: Review Focus 4.** Add: `"Start over while sentences are still arriving drops the rest"`: `streamCoach` variant sending two `{ speak }` lines with a release between; click Start over after the first; assert `recordSpeaks` got only the first sentence and `.mic.on` stays absent.
- [ ] **Step 6:** Run `npx playwright test` and `npm run build:extension`. Expected: PASS, extension builds.
- [ ] **Step 7:** Commit: `git commit -m "Session: one spoken reply per turn, hints counted, Script setting, native speech with Roman display"`.

---

### Task 7: Streamed voice on the web page

**Files:**
- Modify: `web/lib/sarvam.ts`, `web/lib/voice.ts`, `web/app/api/speak/route.ts`, `web/lib/session.ts`
- Test: `web/tests/coach.spec.ts`

**Interfaces:**
- Produces:
  - `sarvam.speakStream(t: string, language: unknown, apiKey: string): Promise<Response>` (Sarvam's streamed MP3).
  - `/api/speak` body `{ text, language, stream?: true }`: with `stream`, pipes Sarvam's body through with `Content-Type: audio/mpeg` (cost logged as today); on Sarvam failure falls back to today's whole reply (Gemini WAV or error).
  - `Api.speak` is unchanged (the extension keeps using it). `fetchApi` gains `speakStream(text, language): Promise<Response | null>`, optional on `Api`; when present, `next()` plays through `MediaSource` (`audio/mpeg`), appending chunks as they arrive, and stores the assembled `Blob` URL in `voices` when the stream ends so replays are never billed twice. A non-`audio/mpeg` reply or no `MediaSource` falls back to the whole-blob path.
  - Prefetch: when an item starts playing, start fetching the next queued item's audio.

- [ ] **Step 1: Write the failing test**

```ts
test("streamed voice: playback starts before the whole reply is downloaded, replays are not re-fetched", async ({ page }) => {
  /* route /api/speak to stream a valid MP3 in two chunks with a held gap; assert `.mic.speaking` before the second chunk is sent;
     click Listen again after it ends; assert /api/speak was requested once */
});
```

Keep "Model Explanation is spoken only on request, fetched once, replays reuse it" passing.

- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the interfaces above. The extension keeps the whole-file path (no `speakStream` on its `Api`).
- [ ] **Step 4:** Run `npx playwright test`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "Voice: stream Sarvam audio on the web page, prefetch the next line"`.

---

### Task 8: Speculative transcription in Hands-free

**Files:**
- Modify: `web/lib/session.ts`
- Test: `web/tests/coach.spec.ts`

**Interfaces:**
- Produces: `export const SPECULATE_MS = 600`. In `record(auto: true)`: when quiet reaches `SPECULATE_MS` after speech, call `recorder.requestData()`, build a Blob from the chunks so far, and start `transcribe()` for it, keeping the promise and the chunk count. When the turn ends at `SILENCE_MS` with no new loud audio since, use that promise's transcript; if loud audio came back, drop it and transcribe the full clip as today. A dropped speculative call is still logged by the server (it was billed).

- [ ] **Step 1: Write the failing tests** (Review Focus 5 included)

```ts
test("Hands-free: the transcript is requested during the quiet window, not after it", async ({ page }) => {
  /* fakeMic "burst"; record the time of the /api/transcribe request and of the chime; expect the request ~600 ms before */
});
test("Hands-free: speaking again after the early transcript drops it; one coach call with the full turn", async ({ page }) => {
  /* fakeMic([600, 800, 600]); transcribe mock returns "part one" then "part one part two"; expect one coach call whose transcript ends with "part one part two" */
});
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Keep every existing Hands-free rule (silence and clicks are never sent, epoch checks, `MAX_UTTERANCE_MS`).
- [ ] **Step 4:** Run `npx playwright test`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "Hands-free: start transcribing at 0.6 s of quiet"`.

---

### Task 9: Measure, listen, check LeetCode, open the PR

**Files:**
- Modify: `docs/testing/LATENCY.md`, `docs/adr/0012-hands-free-pipeline-not-gemini-live.md` (one line pointing to the new streaming steps)

- [ ] **Step 1:** Run `npm run latency -- ../tmp/nischay-latency`. Add an "After voice-first" table beside Task 1's. Expected: row (h) plus the 1.2 s window is about 2–2.5 s; if not, record the gap and which row causes it.
- [ ] **Step 2: Manual, with the user.** Listen to one native-script reply per language (Hinglish, Tamil, Telugu, Kannada, Marathi, Bengali) via `npm run dev`; note any language that sounds wrong in `LATENCY.md`.
- [ ] **Step 3: Manual, with the user.** Load the unpacked extension on a real LeetCode problem page and check, in the panel's console, whether `MediaSource` playback of a URL from `nischay-sage.vercel.app` is blocked by the page's security policy. Record the result in `docs/research/final-round-architecture.md`. If it works, add `speakStream` to the extension's `Api` in a follow-up ticket (not this PR).
- [ ] **Step 4:** Update the flow artifact (`https://claude.ai/artifact/RTZaFU2fj1FiNfAg88tH1D`) to the new prompts and flow.
- [ ] **Step 5:** Run `npm run typecheck && npm run lint && npx playwright test && npm run build:extension`. Expected: all green.
- [ ] **Step 6:** Push and open the PR with `gh pr create`, body listing the spec, the before/after latency table and the manual checks.
