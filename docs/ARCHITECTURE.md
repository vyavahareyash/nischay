# Architecture

Nischay has two front ends over one coaching session, and one server that holds every key:

- **Chrome extension** (the product): a panel on LeetCode problem pages.
- **Web app** (the `docker compose up` main screen and demo): the same flow on a built-in Two Sum.
- **Server** (Next.js): three stateless routes. Sarvam transcribes audio, Gemini coaches, Sarvam speaks the Model Explanation. Without a Sarvam key, Gemini also transcribes and speaks ([ADR 0009](adr/0009-gemini-voice-without-sarvam.md)).

Both front ends are thin UIs over [web/lib/session.ts](../web/lib/session.ts): phases, mic, transcription fallback and voice output live there once. See [ADR 0006](adr/0006-extension-shares-session.md). Terms in **bold** are defined in [GLOSSARY.md](../GLOSSARY.md).

```mermaid
flowchart LR
  subgraph LC["leetcode.com tab"]
    Panel["content.js\npanel + session.ts"] -- "postMessage" --> MW["main-world.js\nwindow.monaco"]
  end
  Panel -- "chrome.runtime message" --> BG["background.js\nrelay"]
  subgraph Web["localhost:3000 (web app)"]
    Page["page.tsx + session.ts"]
  end
  BG --> API
  Page --> API
  subgraph API["Next.js server"]
    T["/api/transcribe"] --> SarvamSTT["Sarvam STT\nsaaras:v4 translit"]
    C["/api/coach"] --> Gemini["Gemini"]
    S["/api/speak"] --> SarvamTTS["Sarvam TTS\nbulbul:v4-flash"]
  end
```

While the mic is held, browser recognition shows a live preview and the audio is recorded; the mic button turns "on" only once recording has actually started. On release:

- **Silence and taps never reach Sarvam.** A hold under 300 ms, or a clip whose peak loudness stays under room-noise level, is not sent (Sarvam bills per second). The Student gets one friendly line ("hold the mic while speaking" or "speak a little closer"), not an error.
- Otherwise the Sarvam transcript becomes the Student's words. If Sarvam has no key, fails, or hears nothing, the preview text is used instead; a failure shows one soft note per session and is logged to the console.

## Pieces

| File | Role |
|---|---|
| [web/lib/session.ts](../web/lib/session.ts) | The coaching session, framework-free: phase machine, mic + recording, Sarvam/browser fallbacks, cached voice output, Space-to-talk |
| [web/lib/languages.ts](../web/lib/languages.ts) | The Language Mixes on offer (name, speech locales, tone) and every fixed UI string; see [ADR 0007](adr/0007-language-is-a-parameter.md) |
| [web/app/page.tsx](../web/app/page.tsx) | Web UI: Two Sum, Monaco editor, card feed; renders session state |
| [extension/src/content.ts](../extension/src/content.ts) → `content.js` | Extension UI: shadow-DOM panel on LeetCode, reads the Problem from the page, renders session state |
| [extension/main-world.js](../extension/main-world.js) | Runs in LeetCode's JS world; inserts Pseudocode comments above the student's code in the solution editor |
| [extension/background.js](../extension/background.js) | Relays panel calls to the server (`SERVER` constant); audio passed as data URLs |
| [web/app/api/coach/route.ts](../web/app/api/coach/route.ts) | Validates input (incl. the client's Problem, length-capped), holds the prompts and JSON schemas, calls Gemini |
| [web/app/api/transcribe/route.ts](../web/app/api/transcribe/route.ts) | Forwards recorded audio to Sarvam with common DSA terms as `keyterms`; keeps the Sarvam key server-side |
| [web/app/api/speak/route.ts](../web/app/api/speak/route.ts) | Turns the Model Explanation into Sarvam speech (MP3); refuses text over 800 chars to cap cost |
| [web/lib/problem.ts](../web/lib/problem.ts) | The web demo's **Problem** (Two Sum) and the DSA terms used as speech hints |
| [docker-compose.yml](../docker-compose.yml), [web/Dockerfile](../web/Dockerfile) | One-command start; `.env` is optional |

## Session flow

The page holds a phase; each spoken utterance is handled according to it.

```mermaid
stateDiagram-v2
  [*] --> explain
  explain --> gap: Gap Question (real gap only)
  explain --> confirm: Restatement shown
  gap --> gap: Follow-up, still a gap (max 2 questions)
  gap --> confirm: Follow-up closes it, or Hint (stuck / cap) + Restatement
  confirm --> confirm: Correction → new Restatement
  confirm --> repeat: Confirmation → Pseudocode + Model Explanation
  repeat --> repeat: each Attempt → Explanation Score
```

Code phase names map to glossary terms: `explain` and `gap` build the **Approach**, `confirm` awaits **Confirmation**, `repeat` collects **Attempts**.

- **Confirmation by voice:** in `confirm`, every reply goes to the coach, which returns `confirmed` (a plain yes, any language), `rejected` (a plain no: Nischay asks which part), or treats it as a **Correction**. The buttons do the same without a model call.
- **Language Mix:** picked in the panel header and remembered in the browser. It is sent with every coach and transcribe call. Fixed UI strings are Hinglish or English; other languages get the English UI. See [ADR 0007](adr/0007-language-is-a-parameter.md).
- **Conversation, not just answers:** every turn about the Approach is kept as `Student: …` / `Nischay (question|hint|restatement): …` lines and re-sent in full, so the model sees its own earlier questions and doesn't repeat them.
- **Stuck → Hint:** the model chooses `question`, `hint` or `restate`. "Pata nahi", "hint do" (also a button) or a wrong repeat gets a **Hint**, followed straight by the Restatement.
- **Hard cap:** the session allows at most `MAX_GAP_QUESTIONS` (2) Gap Questions per Approach. A third question from the model is shown and then the Restatement follows, so the loop can't continue whatever the model returns.

## Server contract

`GET /api/coach` → `{ keySet: boolean }` (drives the "key not set" banner).

`POST /api/transcribe`: multipart fields `audio` (≤ 5 MB) and optional `language` (a Language Mix key, sent to Sarvam as a hint) → `{ transcript, language }`. `503` key not set, `400` bad input, `502` Sarvam failure. The page treats any non-200 as "use the browser transcript".

`POST /api/speak`: `{ text }` (≤ 800 chars) → `audio/mpeg`. Same error codes. Voice plays only when the Student taps the listen button on a card; the page caches audio per text in memory, so replays are free, and uses the browser voice on any failure.

`POST /api/coach`

| step | request | response |
|---|---|---|
| `understand` | `{ transcript, questions_asked, problem?, language? }` (the conversation about the Approach; `problem` = `{ title, statement }` from LeetCode, else the demo) | `{ move: question\|hint\|restate\|confirmed\|rejected, message, restatement, pseudocode[], interview }` |
| `score` | `{ transcript, reference }` (Attempt, Model Explanation) | `{ score 0–5, strength, improve }` |

Errors: `503` key not set, `400` bad input, `502` Gemini failure (message passed through and shown as an error card). Inputs are length-capped (8000 / 2000 chars). The client's Problem is capped (200 / 6000 chars) and only used inside the prompt.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `GEMINI_API_KEY` | none | Without it the app runs; coaching returns 503 |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Free-tier model names change; set to what AI Studio lists |
| `SARVAM_API_KEY` | none | Without it, Gemini transcribes and speaks ([ADR 0009](adr/0009-gemini-voice-without-sarvam.md)); with neither key, the browser does. Costs: [COSTS.md](COSTS.md) |

Env is read per request (`dynamic = "force-dynamic"`), so the same image works with or without a key.

## Known limits

- One utterance is at most 28 s (Sarvam's sync limit is 30 s). See [ADR 0005](adr/0005-sarvam-speech-to-text.md).
- The live preview and no-key fallback use browser recognition, which works only in Chromium browsers and is poor at Hinglish.
- One Problem, one Language Mix chip (fixed to Hinglish), no persistence. See [ADR 0003](adr/0003-no-persistence.md).
- Gemini free-tier rate limits cap concurrent demo users. See [ADR 0002](adr/0002-gemini-one-call-per-step.md).
