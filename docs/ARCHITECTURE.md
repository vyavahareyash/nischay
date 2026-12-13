# Architecture

Nischay has two front ends over one coaching session:

- **Chrome extension** (the product): a panel on LeetCode problem pages. Its background worker relays the panel's calls to the web app's routes, hosted on an AWS Lightsail container (Sydney), which hold our keys. Students bring no keys, only an Access Code ([ADR 0011](adr/0011-hosted-backend-with-our-keys.md), [ADR 0016](adr/0016-access-code-entered-once.md)).
- **Web app** (the `docker compose up` main screen, for development and tests): a landing page (`/`) that links to coding practice on a built-in Two Sum (`/coding`, the same flow as the extension) and the **Project interview** (`/interview`, web only; the extension panel and popup link to it), through the same Next.js routes (`/api/coach`, `/api/transcribe`, `/api/speak`, and optional `/api/session`). It's also served by the container, but it has no Access Code field, so there its API calls get `401`.

Both go through the same routes, which call the shared modules, so prompts and API calls exist once: Gemini coaches; Sarvam transcribes and speaks the Model Explanation, or Gemini does both when there is no Sarvam key or Sarvam fails ([ADR 0009](adr/0009-gemini-voice-without-sarvam.md)); when both fail, the browser does.

> **Final round: changes in progress.** The decisions below are made; those not marked **Landed** are not built yet, and until they land this document describes the code as it is. When each task of the [implementation plan](superpowers/plans/2026-12-08-final-round.md) lands, it updates the sections it changes. Research: [final-round-architecture.md](research/final-round-architecture.md).
>
> - **Landed:** the extension calls our hosted backend (AWS Lightsail since 12 Dec 2026, Vercel before), which holds our keys. No user keys. Rate limited per install, and an Access Code on every call. ([ADR 0011](adr/0011-hosted-backend-with-our-keys.md))
> - Hands-free voice: the end of a turn is detected by silence, replies are spoken automatically, and the next turn starts on its own. Hold-to-talk stays. Stage 2 streams speech to Sarvam through a WebSocket route. ([ADR 0012](adr/0012-hands-free-pipeline-not-gemini-live.md)) **Landed:** listening (silence ends the turn, listening resumes). Not yet: spoken replies, Stage 2.
> - **Landed:** the server prices and logs every call; the cost is read from the container logs, never shown to the Student. ([ADR 0013](adr/0013-session-cost-tracking.md))
> - The final targets LeetCode only.

Both front ends are thin UIs over [web/lib/session.ts](../web/lib/session.ts): phases, mic, transcription fallback and voice output live there once. See [ADR 0006](adr/0006-extension-shares-session.md). Terms in **bold** are defined in [GLOSSARY.md](../GLOSSARY.md).

```mermaid
flowchart LR
  subgraph LC["leetcode.com tab"]
    Panel["content.js\npanel + session.ts"] -- "postMessage" --> MW["main-world.js\nwindow.monaco"]
  end
  Panel -- "chrome.runtime message" --> BG["background.js\nrelay + install ID"]
  subgraph Web["Lightsail container (or localhost:3000)"]
    Page["page.tsx + session.ts"] --> API["/api/coach · /api/transcribe · /api/speak · /api/session\nour keys · rate limit · Access Code"]
  end
  BG -- "X-Nischay-Install\nX-Nischay-Code" --> API
  API --> Lib
  subgraph Lib["web/lib (shared)"]
    Coach["coach.ts"]
    Voice["voice.ts\nSarvam, then Gemini"] --> Sarvam["sarvam.ts\nsaaras:v4 · bulbul:v4-flash"]
    Voice --> GV["geminiVoice.ts"]
  end
  Coach --> Gemini["Gemini API"]
  GV --> Gemini
  Sarvam --> SarvamAPI["Sarvam API"]
```

While the mic is held, the audio is recorded and browser recognition runs in the background as a fallback transcript; the mic button turns "on" only once recording has actually started. The feed shows typing dots on the Student's side while they talk (hold-to-talk: while held; Hands-free: once speech is heard, not while the mic waits in silence), and on Nischay's side while the transcript or the coach reply is pending. Interim text is never shown, because it rewrites itself as the Student speaks (#40). The dots are hidden from screen readers. A hidden status line that is always on the page says "listening" or "thinking" instead. On release:

- **Silence and taps are never sent.** A hold under 300 ms, or a clip whose peak loudness stays under room-noise level, is not sent (Sarvam bills per second). The Student gets one friendly line ("hold the mic while speaking" or "speak a little closer"), not an error.
- Otherwise the transcript (Sarvam, else Gemini) becomes the Student's words. If there is no key, both fail, or nothing is heard, the browser's transcript is used instead; a failure shows one soft note per session and is logged to the console.

## Pieces

| File | Role |
|---|---|
| [web/lib/session.ts](../web/lib/session.ts) | The coaching session, framework-free: phase machine, mic + recording, transcription/browser fallbacks, cached voice output, Space-to-talk |
| [web/lib/coach.ts](../web/lib/coach.ts) | Validates coach input (incl. the client's Problem, length-capped), holds the prompts and JSON schemas, calls Gemini |
| [web/lib/sarvam.ts](../web/lib/sarvam.ts) | Sarvam speech-to-text (DSA terms as `keyterms`) and Model Explanation voice (MP3); refuses text over 800 chars to cap cost |
| [web/lib/geminiVoice.ts](../web/lib/geminiVoice.ts) | The same two calls on Gemini; voice is WAV |
| [web/lib/voice.ts](../web/lib/voice.ts) | Picks the provider: Sarvam, then Gemini when there's no Sarvam key or Sarvam fails |
| [web/lib/languages.ts](../web/lib/languages.ts) | The Language Mixes on offer (name, speech locales, tone) and every fixed UI string; see [ADR 0007](adr/0007-language-is-a-parameter.md) |
| [web/app/page.tsx](../web/app/page.tsx) | Landing page: links to coding practice and the Project interview |
| [web/app/coding/page.tsx](../web/app/coding/page.tsx) | Coding practice: Two Sum, Monaco editor (follows the OS theme), coach column ported from the panel's styles; renders session state |
| [web/app/interview/page.tsx](../web/app/interview/page.tsx) | Project interview: setup (saved Project or new, Role, Interviewer, Language Mix), the same coach feed, the Interview Report |
| [web/app/CoachFeed.tsx](../web/app/CoachFeed.tsx) | The coach feed (cards, mic, Hands-free) shared by both pages |
| [web/lib/interview.ts](../web/lib/interview.ts) | Interview constants (Roles, Interviewers, `MAX_DRILL_QUESTIONS` = 4, `MAX_FOLLOW_UPS` = 1), request validation and the report maths (`buildReport`) |
| [web/lib/projects.ts](../web/lib/projects.ts) | Saved Projects and their Interview Reports in `localStorage` (`nischay.projects`); a bad or blocked store never breaks the page |
| [web/app/api/](../web/app/api/) | `coach`, `transcribe`, `speak`, `session` routes: rate limit first, then wrap the shared modules / optional MongoDB session store with the server's env keys |
| [web/lib/cost.ts](../web/lib/cost.ts) | Prices (with the date checked) and `logCost`: each route logs one JSON cost line per provider call; never sent to the client ([ADR 0013](adr/0013-session-cost-tracking.md)) |
| [web/lib/rateLimit.ts](../web/lib/rateLimit.ts) | `limited(req)`: an in-process fixed window, 30 requests per 60 s per install ID + IP (`429` when over), then the Access Code check (`401`). Only on when `RATE_LIMIT=on`, which the server sets |
| [extension/src/content.ts](../extension/src/content.ts) → `content.js` | Extension UI: shadow-DOM panel on LeetCode, reads the Problem from the page, renders session state |
| [extension/main-world.js](../extension/main-world.js) | Runs in LeetCode's JS world; inserts Pseudocode comments above the student's code in the solution editor |
| [extension/src/background.ts](../extension/src/background.ts) → `background.js` | Relays panel messages to our API (`API_BASE`, set at build) through `fetchApi`, with the install ID from `chrome.storage.local` as `X-Nischay-Install`; audio passed as data URLs |
| [web/scripts/compare-stt.mts](../web/scripts/compare-stt.mts) | `npm run compare:stt`: Sarvam vs Gemini transcripts on the same clips ([STT_COMPARISON.md](testing/STT_COMPARISON.md)) |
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
  confirm --> explain: Rejection → Nischay asks which part
  confirm --> repeat: Confirmation → Pseudocode + Model Explanation
  repeat --> repeat: each Attempt → Explanation Score
```

Code phase names map to glossary terms: `explain` and `gap` build the **Approach**, `confirm` awaits **Confirmation**, `repeat` collects **Attempts**.

- **Confirmation by voice:** in `confirm`, every reply goes to the coach, which returns `confirmed` (a plain yes, any language), `rejected` (a plain no: Nischay asks which part and the phase returns to `explain`, so a later "haan" can't confirm the rejected Restatement; a yes or no to that question names no part, so Nischay asks again, while a named part goes to the model as a Correction, #101), or treats it as a **Correction**. The buttons do the same without a model call.
- **Language Mix:** picked in the panel header and remembered in the browser. It is sent with every coach and transcribe call. Fixed UI strings are Hinglish or English; other languages get the English UI. See [ADR 0007](adr/0007-language-is-a-parameter.md).
- **Conversation, not just answers:** every turn about the Approach is kept as `Student: …` / `Nischay (question|hint|restatement|clarify): …` lines and re-sent in full, so the model sees its own earlier questions and doesn't repeat them.
- **Stuck → Hint:** the model chooses `question`, `hint` or `restate`. "Pata nahi", "hint do" (also a button) or a wrong repeat gets a **Hint**, followed straight by the Restatement.
- **Hard cap:** the session allows at most `MAX_GAP_QUESTIONS` (2) Gap Questions per Approach. A third question from the model is shown and then the Restatement follows, so the loop can't continue whatever the model returns.

### Project interview

The same session in interview mode (`host.interview` = `{ role, interviewer }`; every coach call then carries `mode: "interview"`, `role` and `interviewer`). The **Project** takes the Problem's place and there is no editor. Three stages, shown at the top:

1. **Story** (`explain` / `gap` / `confirm`): the Student describes the Project. The understand step uses a fixed **Pitch** checklist (`problem`, `built`, `tech`, `my_part`, `result`); `gate()` applies unchanged, so there is no Pitch until every item is said (max 2 Gap Questions, 2 Hints). The reply also names the Project (`title`). A saved Project skips straight to its Pitch.
2. **Language** (`repeat`): the confirmed Pitch in interview English is the Model Explanation; Attempts are scored by the interview score prompt (same 0–5, pass mark 4, 3 Attempts).
3. **Depth** (`drill`): `MAX_DRILL_QUESTIONS` (4) rounds. `ask` returns one **Interviewer** question in English, aimed at weak spots. The Student answers in their Language Mix; `answer` returns either one Language Mix follow-up (max 1 per question, forced off by the server at the cap) or the English version of *their* answer, strengthened only from their own words, with a content score. The Student says it back once and gets a say-back score.

Then the **Interview Report**: Story (5 minus Gap Questions and Hints, min 1), Language (mean of the Pitch and say-back scores), Depth (mean content score), overall, and the lowest area to work on. Projects and reports are saved in the browser (`nischay.projects`), never on the server; interview sessions are not sent to `/api/session`.

**Hands-free** (default on; a toggle beside the mic button, remembered in the browser, switches to hold-to-talk). The first tap on the mic (or Space) starts listening; a page load never opens the mic, and minimising or closing the extension panel stops it (the toolbar button reopens a closed panel). The loudness meter that already guards against sending silence also ends the turn: once 250 ms of speech has been heard (so a keystroke doesn't count), `SILENCE_MS` (1.2 s) of quiet stops the recorder, and the clip goes through the same path as a released hold. Shorter pauses don't end the turn. If nothing is said within `MAX_UTTERANCE_MS`, listening restarts silently, with nothing sent. After each reply, listening resumes once the session isn't busy. While Nischay's voice plays, the mic is closed and its clip dropped, so Nischay never transcribes itself; listening resumes when the voice ends. The loop stops at the end of the session (`done`), after an error card (a coach error or mic denial, so there's no tight retry loop), and on Start over, a language change, a new Problem mid-session or the toggle turned off; a clip recorded before any of these is dropped. In Hands-free there are two buttons. The mic button (or Space) means "my turn": a tap while paused starts listening, and a tap while Nischay speaks (the button then reads "Tap to interrupt") stops the voice and listens at once. If that reply is still arriving, the rest of its voice is dropped, its card is shown unspoken, and listening starts once it lands. A tap while listening or thinking does nothing: silence still ends the turn. The Pause button, shown only while the loop runs, stops it from any state (an open clip is dropped; a reply already on its way is shown, not spoken). The mic stays closed while Nischay speaks, so talking over the voice does not interrupt it (no voice barge-in, ADR 0012). A clip Sarvam finds no words in (steady noise, #53) adds no card and listening resumes; after `MAX_EMPTY_ROUNDS` (3) in a row the loop pauses and shows the "couldn't hear" line once, unspoken. Hold-to-talk still shows that line for every empty clip.

## Server contract

Every `POST` may carry `X-Nischay-Install` (the extension's random install ID; the web demo keeps a persistent random ID in `localStorage` under `nischay.installId`, so its sessions and cost lines can be grouped per install across reloads, while the extension also persists one per install). On the server (`RATE_LIMIT=on`), each route first counts the request against 30 per 60 s, keyed on that ID (or `web`) plus the client IP, and answers `429 { error: "rate limited" }` when over the limit. Then it checks the `X-Nischay-Code` header against `ACCESS_CODES` and answers `401 { error: "access code" }` when it's missing or wrong. A `401` ends the turn, with no fallback to the browser transcript, and the extension asks for the code again ([ADR 0016](adr/0016-access-code-entered-once.md)). A `429` from `coach` shows one friendly `busy` card, not an error card; from `transcribe` or `speak` it falls back to the browser like any other failure.

`GET /api/coach` → `{ keySet: boolean }` (drives the "key not set" banner).

Each route logs one JSON line per provider call: `{"cost":{"route","provider","units","inr","install"}}`. `units` is tokens (Gemini), seconds (Sarvam speech-to-text) or characters (Sarvam voice). Prices live in [web/lib/cost.ts](../web/lib/cost.ts). The cost is never sent to the client ([ADR 0013](adr/0013-session-cost-tracking.md)).

`POST /api/transcribe`: multipart fields `audio` (≤ 5 MB), optional `language` (a Language Mix key, sent as a hint) and `seconds` (the clip length the session measured, clamped to 0–30; it only prices the call) → `{ transcript, language }` (`language` is `null` from Gemini). `503` no Sarvam or Gemini key, `400` bad input, `502` provider failure. The page treats any non-200 as "use the browser transcript".

`POST /api/speak`: `{ text }` (≤ 800 chars) → `audio/mpeg` (Sarvam) or `audio/wav` (Gemini). Same error codes. Voice plays only when the Student taps the listen button on a card; the page caches audio per text in memory, so replays are free, and uses the browser voice on any failure.

`POST /api/coach`

| step | request | response |
|---|---|---|
| `understand` | `{ transcript, questions_asked, hints_given, problem?, language?, script? }` (the conversation about the Approach; `problem` = `{ title, statement }` from LeetCode, else the demo) | `{ steps: [{ step, said }], move: question\|hint\|restate\|confirmed\|rejected\|share_problem, message, pseudocode[], interview }`: `message` is the one spoken reply; `pseudocode` and `interview` only on restate; a restate with an unsaid step is turned into a Gap Question or Hint by `gate()` ([ADR 0015](adr/0015-checklist-stage-gate.md)) |
| `score` | `{ transcript, reference }` (Attempt, Model Explanation) | `{ attempt, score 0–5, strength, improve }` (`attempt` false for "okay", "what next?": not scored) |
| `ask` (interview only) | `{ transcript, pitch, drill: [{ question, content }] }` (the English Pitch, earlier questions with their content scores) | `{ question }` in English |
| `answer` (interview only) | `{ transcript, question, follow_ups }` (the Student's answer(s) to the open question) | `{ move: answer\|follow_up, message, interview, content: { score 0–5, strength, improve } }`: `message` is the Language Mix follow-up; `interview` the strengthened English answer. A `follow_up` past the cap is a `502` |

Interview mode: every step also carries `mode: "interview"`, `interviewer` (`friendly`, `lead` or `tough`) and `role` (free text, whitespace collapsed, ≤ 60 chars); anything else is a `400`. `understand` then uses the Pitch checklist and also returns `title`; `score` uses the interview score prompt, which (unlike the coding one) does not cap answers that skip time and space complexity.

Errors: `503` key not set, `400` bad input, `502` Gemini failure (message passed through and shown as an error card).

Streaming (#28), only for requests sent with `Accept: application/x-ndjson` (extension builds from before #28 don't send it and keep getting one JSON body): the coach streams from Gemini. As each sentence of `message` is finished, the route sends it as a `{ speak }` line (`200 application/x-ndjson`), then the full reply as the last line. A restate that `gate()` will replace is not spoken early. In Hands-free the session starts speaking on the first line and doesn't repeat it when the card appears. A Gemini failure after the first line comes as `{ error }` on the second line, with status 200. When nothing is said early (Explanation Score, yes/no, errors) the response is one JSON body with its real status, as above. Inputs are length-capped (8000 / 2000 chars). The client's Problem is capped (200 / 6000 chars) and only used inside the prompt.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `GEMINI_API_KEY` | none | Without it the app runs; coaching returns 503 |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Free-tier model names change; set to what AI Studio lists |
| `SARVAM_API_KEY` | none | Without it, Gemini transcribes and speaks ([ADR 0009](adr/0009-gemini-voice-without-sarvam.md)); with neither key, the browser does. Costs: [COSTS.md](COSTS.md) |
| `MONGODB_URI` | none | Optional MongoDB connection string; when set, `/api/session` persists session state and per-session costs per `(installId, problemKey)` |

Env is read per request (`dynamic = "force-dynamic"`), so the same image works with or without a key.

## Known limits

- One utterance is at most 28 s (Sarvam's sync limit is 30 s). See [ADR 0005](adr/0005-sarvam-speech-to-text.md).
- Hands-free turn detection is by loudness only: a noisy room can keep a turn open until the 28 s limit, and a thinking pause over 1.2 s ends the turn early. Without earphones, the mic can pick up other voices.
- The fallback transcript (no key, or Sarvam and Gemini both failed) uses browser recognition, which works only in Chromium browsers and is poor at Hinglish.
- Optional persistence: without `MONGODB_URI` configured, a session lives in the page (`/api/session` returns `{ session: null, persisted: false }`). When `MONGODB_URI` is set, session cards, phase, turns, counters, language/script preferences, and per-session API costs are persisted per `(installId, problemKey)`. See [ADR 0003](adr/0003-no-persistence.md).
- The Project interview's own screen text (stage names, setup, report) is English only; coaching replies still follow the Language Mix. Saved Projects live in one browser and are lost if its storage is cleared.
- Gemini free-tier rate limits cap concurrent demo users. See [ADR 0002](adr/0002-gemini-one-call-per-step.md). Without a Sarvam key every utterance is a Gemini call too, and Gemini voice allows only 10 requests a day per project ([ADR 0009](adr/0009-gemini-voice-without-sarvam.md)).
