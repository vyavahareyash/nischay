# Voice-first coach: one spoken reply per turn, a real stage gate, native-script speech

Date: 2026-12-10. Status: draft for approval. Terms are from `GLOSSARY.md`.

## Why

Nischay is voice first, but its replies are written to be read: several cards can arrive in one turn, and the coach
text is in Roman letters, which Sarvam's text-to-speech pronounces worse than native script. The coach also leaves a
stage too early: the understand prompt tells Gemini to fill unstated details in itself, so a half-explained Approach is
completed by the model and restated on the first turn. The student never has to close their own gaps, which is the
point of the practice.

## Goals

1. Every Nischay reply is written to be heard: short spoken sentences, no lists, symbols or headings in what is spoken.
2. One turn gets one Nischay reply (one card, one continuous voice).
3. The student stays in a stage until they have said every core step themselves.
4. Speech always uses native script (with English words in Latin letters, as the fixed lines already are); the student
   chooses whether the screen shows native script or Roman letters.
5. Fix the three prompt problems found while mapping the flow (see "Prompt fixes").

## Non-goals

- New languages, or translating replies into English. The Language Mix stays: one Indian language plus English.
- A framework (LangGraph or similar). One Gemini call per turn stays (ADR 0002), plus at most one transliteration call.
- Changing the Code stage, scoring thresholds (pass 4/5, 3 Attempts) or the Gap Question cap (2).

## Anti-goals (a failure even if it works)

- The voice starts later than today. Roman display must never sit on the path to the first spoken word.
- A stuck student is looped: asked or hinted forever with no way forward.
- The model writes code, or the student is shown any cost.

## Decisions

### 1. Native script always, Roman only for display (option B from the discussion)

- Gemini writes every Language Mix reply in native script, English words (technical terms especially) in Latin letters.
  English is its own Language Mix and has no script choice.
- Text-to-speech always receives that native-script text.
- Speech-to-text returns native script too, so the transcript Gemini reads is native script. Sarvam's mode changes from
  `translit` (Roman output); the builder confirms which `saaras:v4` mode keeps English words in Latin letters
  (`codemix` if it exists, else `transcribe`). The Gemini transcription fallback prompt asks for the same script.
  The browser recognizer's Hinglish locale moves from `en-IN` to `hi-IN`.
- New setting **Script**: Native (default) or Roman, beside the language picker, in the web page and the extension,
  remembered in `localStorage` like the language and Hands-free. Hidden for English.
- When Roman is chosen, the server converts the display text with Sarvam's `POST /transliterate`
  (`target_language_code: "en-IN"`, input up to 1000 characters), with a Gemini fallback, the same provider pattern as
  speech. Converted: the coach reply and the student's own transcript. Not on the voice path: `/api/coach` sends the
  early `{ speak }` line from the native text first, then converts, then sends the final reply carrying both texts.
- Fixed lines: the five native-script UI sets stay as they are. Hinglish keeps its reviewed Roman set and gets a
  Devanagari set. Roman versions of the other five are generated once with Sarvam and committed to `languages.ts`.
  Machine-made sets are shown to students straight away (decided: in a voice-first app, English fixed lines inside Tamil
  speech are worse than an imperfect transliteration), marked unreviewed in the code; the rule comment in
  `languages.ts` changes to say so. No runtime calls for fixed lines.
- A card carries `text` (what is shown, in the chosen script) and `say` (native script, what is spoken). The Listen
  button, the voice cache key and the early-voice matching in `session.ts` use `say`.
- Transliteration cost is logged server-side like the other providers (`cost.ts`), never sent to the client.

### 2. The stage gate is a checklist the code reads (option B)

The understand reply gains a checklist:

```
steps: [{ step: string, said: boolean }]   // the core steps of a working Approach to this Problem
```

- The prompt defines a core step as one the Approach gives a wrong answer without, and marks `said` only when the
  student stated it in their own words (a hint they have not repeated does not count). The line
  "Small unstated details are NOT gaps: fill them in yourself" is removed; truly small details (naming, insert order
  that does not change the result) are still not steps.
- The code, not the model, decides whether to restate: a restatement is accepted only when every step is `said`.
  If Gemini returns `restate` with an unsaid step, the session uses the reply's gap text instead (below).
- So that the code always has something to say, the reply always includes `message`: the one spoken reply for this
  turn. When any step is unsaid, `message` is a Gap Question about the first unsaid step, or a Hint once 2 Gap
  Questions were asked. The prompt is told the count, as today.
- A stuck student still gets a Hint at once, as today: "pata nahi", "hint do" or the Hint button gives a Hint
  without spending a Gap Question first. The 2-question cap only decides when an open gap turns into a Hint.
- After a Hint the student stays in the stage and says the step back; nothing is restated in that turn.
- Pseudocode is written to the editor only after Confirmation (decided). Hints no longer write it, since it would show
  the steps the gate wants the student to say, and the glossary already says nothing is written before Confirmation.
  `pseudocode` is filled only on a restatement, like `interview`.
- Loop guard: the request carries `hints_given` (counted by the session for the whole Approach, like Gap Questions).
  Once it reaches 2, the prompt must restate on the student's next turn whatever they say, filling in every unsaid
  step, not only the hinted ones, so a Restatement is never an Approach that gives a wrong answer. The code accepts a
  `restate` with unsaid steps only in this case. (Builder's call, settled here: one call per turn stays.)

### 3. One spoken reply per turn (my call, accepted)

| Today (several cards in one turn) | After (one reply) |
|---|---|
| Hint card, then Restatement card | Hint only; the student repeats the step first |
| Restatement + "Is that right? Say yes or no." | One spoken message that ends by asking, in the Language Mix |
| Model Explanation card + "now you say it" card | One card in two parts: a Language Mix lead-in, then the English Model Explanation (English voice) |
| Score card + "done" card | One English reply: score, strength, what to add, and either "try again" or the wrap-up |

A card may have two parts only when they need different voices (Language Mix vs English). Card titles ("Hint",
"Score 4/5") stay visual and are not spoken.

### 4. Written to be heard (my call, accepted)

- Prompts ask for spoken style: one or two short sentences, no lists, no brackets or symbols, complexity said as
  "O of n", numbers as words where they are spoken, no "Restatement:"-style labels.
- Fixed spoken lines are rewritten the same way (for example `nowYou` no longer describes where to click).
  Instructions that only make sense on screen stay screen-only text, not spoken.
- Pseudocode stays text only: it goes to the editor as comments and is never spoken.

### 5. Prompt fixes (my call, accepted)

- **Score gets its own system prompt**, in English, without the Language Mix persona.
- **The no-problem rule is stated once**, in the understand prompt. The code shortcut in `coach.ts` stays. The fixed
  "share the problem" reply becomes Language Mix text; the session recognises it by a flag in the reply (for example
  `move: "share_problem"`), not by its exact English text.
- **The Model Explanation (`interview`) is written only on a restatement**: optional in the schema, required by the
  prompt only when the move is `restate`.

### 6. Latency: closer to real time

**Today**, from the student going quiet to Nischay's first sound, in Hands-free (numbers from
`docs/testing/LATENCY.md`, 9 Dec 2026, medians):

| Step | Time | Streamed or concurrent today? |
|---|---|---|
| Quiet window that ends the turn | 1.2 s | fixed |
| Sarvam speech-to-text, whole clip | ~0.7 s | no; the browser recognizer runs alongside only as a fallback |
| Gemini until the spoken field closes | part of ~2.1 s | yes: the reply streams and `{ speak }` goes out early (#28) |
| Sarvam text-to-speech, whole reply | 0.7–1.5 s | no: `/api/speak` waits for the full MP3. Sarvam's stream gives the first byte in ~0.17 s |

That is roughly 3.5–5 s. The `~2.97 s` in LATENCY.md assumed streamed voice and left out the quiet window.
One spoken reply per turn makes replies longer, so whole-reply voice would get slower without the changes below.

**Changes, biggest saving first:**

1. **Stream the voice.** `/api/speak` pipes Sarvam's `/text-to-speech/stream` to the browser, which starts playing at
   the first bytes. Measured: ~0.17 s to first byte against 0.7–1.5 s. Saves about 0.5–1.3 s. The web page plays it
   progressively; the extension keeps today's whole-file path (background worker, data URL) until streamed playback is
   checked on a real LeetCode page, because LeetCode's content-security policy could not be read from outside
   (`docs/research/final-round-architecture.md`). That check is a manual step in the plan; if it passes, the extension
   switches too. Gemini voice and browser voice stay whole-reply fallbacks.
2. **Speak sentence by sentence while Gemini is still writing.** `spokenPart` grows into a reader that hands over each
   finished sentence of `message` as it streams; the route sends one `{ speak }` line per sentence and the session
   queues them. While one sentence plays, the next one's audio is already being fetched (prefetch the queue's next
   item, not only the current). First sound then waits for Gemini's first sentence, not the whole message.
3. **Transcribe early, in parallel with the end of the quiet window.** At 0.6 s of quiet the session sends the clip so
   far to `/api/transcribe` (`MediaRecorder.requestData()`). If the student is still quiet at 1.2 s, that transcript is
   used and is usually ready already; if they speak again, it is thrown away and the full clip goes later. Saves most
   of the ~0.7 s, for the cost of some discarded Sarvam seconds (logged like other calls). Nothing is sent to Gemini
   speculatively: a discarded coach call costs more and would have spoken.
4. **Keep Gemini's first spoken word early.** The checklist adds output before `message`. The schema orders
   `steps`, then `move`, then `message`, with each step a few words, and the builder checks whether the model thinks by
   default and sets the smallest thinking budget that keeps the gate correct. `npm run latency` gains a row for time to
   the first `{ speak }` line, so the cost of the checklist is measured, not guessed.

**Ruled out:** real-time speech-to-text over a WebSocket (built in closed PR #39; saved about 0.5 s and was not worth
its parts; change 3 gets most of that for far less); Gemini Live (ADR 0012); a shorter quiet window (students pause
mid-thought, ADR 0012).

**Target:** first sound about 2–2.5 s after the student goes quiet (1.2 s window + Gemini's first sentence + ~0.2 s
voice), down from about 3.5–5 s. These are estimates from the measured parts; the plan measures before and after.

## Approaches considered

- Script: (A) Gemini writes directly in the chosen script: one prompt change, but Roman-letter speech sounds worse.
  (B, chosen) native always, transliterate for display: best speech, one extra call only for Roman readers, off the
  voice path. A second Gemini call for transliteration was the user's first idea; Sarvam's transliteration endpoint does
  the same job faster and cheaper, with Gemini kept as the fallback.
- Stage gate: (A) prompt only: least work, but "done" stays a judgment hidden in the reply. (B, chosen) checklist in
  the reply, checked by code: visible, testable, and the code owns the decision to move on.
- LangGraph: not adopted (see the flow page): one call per turn and a five-phase switch do not need it.

## Older extension builds

The extension is only installed unpacked from this repo (README), not from a store, so an old build against the new
server may simply break; whoever runs one rebuilds it. `/api/coach` drops its compatibility path for clients that do
not ask for the stream only if that simplifies the change; keeping it is fine too. (Builder's call, settled here.)

## Files this touches

- `web/lib/prompts.ts`: persona (native script, spoken style), understand (checklist, single `message`, no fill-in),
  a new score system prompt, transcription fallback prompt (native script).
- `web/lib/coach.ts`: new schema, `spokenPart` reads `message` only, Roman conversion after the early `{ speak }`.
- `web/app/api/coach/route.ts`, `web/app/api/transcribe/route.ts`: accept `script`, return display text.
- `web/lib/sarvam.ts`, `web/lib/voice.ts`, `web/lib/geminiVoice.ts`: native-script transcription, a `transliterate`
  provider pair.
- `web/lib/session.ts`: Script setting, card `say`/`text`, two-part cards, the gate, Hint count and loop guard, one
  reply per turn.
- `web/lib/languages.ts`: Hinglish native set, Roman sets, spoken-style fixed lines, Hinglish browser locale.
- `web/app/page.tsx`, `extension/src/content.ts`: Script control, two-part cards.
- `web/lib/cost.ts`: transliteration price.
- `web/app/api/speak/route.ts`, `web/lib/sarvam.ts`: streamed voice. `web/scripts/latency.mts`: time to first
  `{ speak }` line and to first sound.
- `web/tests/coach.spec.ts`: mocks move to the new reply shape; new tests for the gate, the loop guard, Roman display
  not delaying the voice, and one card per turn.
- `docs/adr/`: a new ADR for native-script speech with a display Script (supersedes the Roman-script part of ADR 0010)
  and one for the checklist stage gate; `GLOSSARY.md` gains Script and Core Step.

## Left to the builder

- Exact prompt wording, within the rules above.
- The Sarvam transcription mode name, after checking the current API.
- Whether the server transliterates the transcript inside `/api/transcribe` or in the coach call (either is fine as long
  as the voice path is not delayed).
- How a two-part card looks, within the existing card style.

## How we'll know it works

- In a scripted conversation where the student omits a core step, Nischay asks about it instead of restating.
- A student who says "pata nahi" twice reaches the Restatement after at most 2 Gap Questions and 2 Hints.
- Every Nischay turn produces exactly one card.
- With Script set to Roman, the first spoken word starts no later than with Native (measured with `npm run latency`).
- On the web page, first sound is about 2–2.5 s after the student goes quiet (measured before and after the change).
- One listen-through per language of a native-script reply, to confirm the voice sounds right.
