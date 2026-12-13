# Project interview practice

Date: 2026-12-13. Status: approved.

## Why

Students freeze when an interviewer asks about their own projects ("walk me through it", "why MongoDB?"). They built the project, so the knowledge is there; the freeze has three causes, often together:

1. **Story**: they have never organised the project into a pitch, so they ramble or go blank.
2. **Language**: they know what to say but cannot say it in English.
3. **Depth**: they cannot defend *why* they made their choices when probed.

Success: the Student leaves a session confident answering questions about that project, and holding a score report that shows it (and, next time, shows progress).

## Goals / Non-goals / Anti-goals

- **Goal:** one web-app session that takes the Student through Story → Language → Depth for one of their projects, in their Language Mix, ending in a score report.
- **Goal:** the Student's projects and past reports survive a reload, so they don't retell a project every time and can see their score move.
- **Non-goal:** the Chrome extension. This is web-app only (`/interview`).
- **Non-goal:** resume upload, GitHub import, typed project input. Projects come in by voice.
- **Non-goal:** accounts or a server database (ADR 0003 stands).
- **Non-goal:** behavioural/HR questions unrelated to the project ("tell me about yourself", "a conflict you faced").
- **Anti-goal:** a straight English mock interview with no coaching. That recreates the freeze instead of fixing it.
- **Anti-goal:** showing Session Cost to the Student (cost stays in server logs only).
- **Anti-goal:** breaking the existing coding-Problem flow in the web demo or the extension.

## Constraints

- Server stays stateless; everything per-Student lives in the browser (`localStorage`, like the existing `nischay.*` keys).
- One LLM call per step (ADR 0002); no Gemini Live (ADR 0012).
- Nischay never generates code (ADR 0004); also applies here.
- Tests never spend money: Playwright mocks every API call, keys blanked.
- `persona()` in `web/lib/prompts.ts` already means Nischay's coach character. The interviewer character is a new term.

## Approaches

1. **Project as a Problem inside the existing session (chosen).** The project description takes the Problem's place; Story and Language reuse the existing understand → gate → restatement → Model Explanation → score phases; Depth is one new phase and one new `ask` step on `/api/coach`. A `mode: "interview"` flag selects project prompts and hides the editor. Gets hands-free mic, streaming voice, Language Mix, Script display, rate limit and cost logging for free; smallest diff; one place to fix voice bugs. Cost: `session.ts` (877 lines) grows by one phase, so a mistake could hit the coding flow; existing tests must stay green.
2. **Separate page with its own session and `/api/interview` route.** Zero risk to the coding flow, but the hands-free VAD, streaming and display logic live inside `createSession`: either duplicated or dropped for tap-to-talk. Roughly 2–3× the code.
3. **Interviewer-only, no stages.** Simplest, but drops Story, one of the three causes.

The Student picked 1: it covers all three causes with the least new code, and the coding-flow risk is contained behind the mode flag.

## Design

### New terms (add to GLOSSARY.md)

- **Project**: something the Student built, described by them in their Language Mix. Replaces the Problem in an interview session. _Avoid_: portfolio item.
- **Role**: the job the Student is practising for (SDE, Frontend, Backend, Data/ML, or free text).
- **Interviewer**: the character asking Depth questions: Friendly HR, Technical lead, or Tough. Changes tone and how hard the questions push, never the Language Mix bridge. _Avoid_: persona (taken by the coach).
- **Pitch**: the Restatement of a Project, shaped as problem → what I built → my part → result.
- **Interview Report**: the end-of-session score report.

### Session flow

```mermaid
flowchart TD
    S(["/interview"]) --> SET[Pick Project · Role · Interviewer · Language Mix]
    SET --> P{Saved Pitch?}
    P -- No, new Project --> TELL
    P -- Yes --> PITCH

    subgraph STORY [1 · Story]
        TELL[Student describes Project by voice<br/>in Language Mix] --> U[understand step<br/>Pitch checklist:<br/>problem · built · my_part · result]
        U --> G{Every item said?}
        G -- "No, asked under 2" --> GQ[Gap question] --> TELL
        G -- "No, 2 asked" --> H[Hint, max 2] --> TELL
        G -- Yes, or hints used up --> PITCH[Pitch restated<br/>in Language Mix]
        PITCH --> C{Student confirms?}
        C -- Correction --> TELL
    end

    subgraph LANG [2 · Language]
        C -- Haan --> ME[Pitch in interview English<br/>Model Explanation]
        ME --> SAY[Student says it back] --> SC[score step]
        SC --> PASS{Pass, or 3 attempts?}
        PASS -- No --> SAY
    end

    subgraph DEPTH [3 · Depth · phase drill]
        PASS -- Yes --> ASK[ask step:<br/>Interviewer question in English,<br/>aimed at weak spots]
        ASK --> ANS[Student answers in Language Mix]
        ANS --> UA{Anything usable?}
        UA -- "No, first time" --> FU[One follow-up<br/>in Language Mix] --> ANS
        UA -- "Yes, or follow-up used" --> EN[answer step: English version<br/>strengthened from their words<br/>+ content score 0-5]
        EN --> SAY2[Student says it back, once] --> SC2[interview score step]
        SC2 --> N{4 questions asked?}
        N -- No --> ASK
    end

    N -- Yes --> R[Interview Report<br/>Pitch · per-question scores · overall · progress]
    R --> LS[(localStorage<br/>nischay.projects)]
```

Setup on `/interview`: pick a saved Project or "New project", pick Role, pick Interviewer, pick Language Mix (existing picker).

1. **Story.** Student describes the Project by voice. The understand step runs with a Pitch checklist instead of algorithm steps: `problem`, `built`, `my_part`, `result` (plus `tech` if the Role is technical). The existing gate applies unchanged: no Pitch until every checklist item is said; gap questions (max 2), then hints (max 2), then restate anyway. The Restatement is the Pitch in the Language Mix; the Student confirms ("Haan") or corrects, as today.
2. **Language.** The confirmed Pitch's interview-English version is the Model Explanation. Student says it back, gets an Explanation Score (new interview score prompt, existing 0–5 scale, existing pass mark of 4 and 3-attempt cap).
3. **Depth.** New phase `drill`. Each Depth question takes three calls, in this order:
   1. `ask` sends the Project, the English Pitch, Role, Interviewer and the previous questions with their content scores. It returns one Interviewer question aimed at what the Student said (weak spots first).
   2. The Student answers in their Language Mix. The `answer` step returns the interview-English version of *their* answer, plus a **content score** (0–5, with one strength and one fix) judging how well the answer actually answered the question.
      The English version is **strengthened from the Student's own words**: polished into a solid interview answer, but never adding a reason, fact or number they didn't give. If the answer has nothing usable ("pata nahi", off-topic), `answer` instead returns one follow-up question in the Language Mix (move `follow_up`, max 1 per Depth question). The Student answers that, and `answer` runs again on both answers together. After the cap it builds the English version from whatever they said, and the content score reflects the gap.
   3. The Student says the English version back **once** and gets a **say-back score** from the interview score prompt.

   Repeat for `MAX_DRILL_QUESTIONS = 4`, then the report. The Story Pitch is not one of the 4: the mockup's "Walk me through it" row is the Language stage's Pitch score.

Interviewer questions are spoken in English (it is the interview); Nischay's coaching around them stays in the Language Mix.

### Server

- `web/lib/coach.ts`: accept `mode: "interview"`, `role`, `interviewer`, and a new `step: "ask"`. Validate all three against fixed lists (role free text clamped to ~60 chars) at the trust boundary. In interview mode the understand step uses an interview persona and Pitch checklist prompt; `ask` uses a new prompt and schema returning `{ question, interview }` where `interview` is the English version of the Student's last answer (empty on the first question).
- `web/lib/prompts.ts`: add the interview persona, Pitch understand prompt, `ask` prompt and schema. The Project text replaces the Problem section; no `DSA_TERMS` hint in interview mode.
- `/api/coach` route: unchanged apart from passing the new fields through; streaming and cost logging work as-is.
- **New interview score prompt.** `SCORE_SYSTEM` can't be reused: it caps a score at 3 when time and space complexity are missing, so no Pitch could ever reach the pass mark of 4. The new prompt judges how completely and clearly the Student says the English model answer back, on the same 0–5 schema `{ attempt, score, strength, improve }`. Coding mode keeps `SCORE_SYSTEM` unchanged.
- **New `answer` step**: prompt and schema returning `{ move: "answer" | "follow_up", message, interview, content: { score, strength, improve } }`. `message` is the Language Mix follow-up when the move is `follow_up`. The server forces `answer` once the follow-up cap is reached, the same belt-and-braces approach `gate()` uses for gap questions.
- **Fixed screen text in English only for now.** New interview-only labels (stage names, setup pickers, report) are English strings, not new `Ui` fields in all 7 language sets. Translating them is a separate follow-up ticket.
- The understand reply in interview mode also returns a short `title` for the Project, used as its saved name.

### Client

- `web/lib/session.ts`: add `mode` and phase `drill`; after the Language stage passes (or hits its attempt cap) in interview mode, go to `drill` instead of `done`. Track drill questions, answers and scores in `State`. Coding mode paths unchanged.
- `web/app/interview/page.tsx`: setup pickers, the session cards (same rendering as the demo page, no editor), and the Interview Report at the end.
- Storage: `nischay.projects` in `localStorage`: `[{ id, title, description, pitch, reports: [{ date, role, interviewer, story, language, depth, questions, overall }] }]`. `pitch` is the **English** Pitch only, because the Language Mix Restatement depends on whichever Language Mix is chosen. The Project is saved as soon as the Pitch is confirmed, so an abandoned session still keeps it; the report is appended at the end.
- A returning Project skips Story, with no understand call. It starts at the Language stage, using the saved English Pitch as the Model Explanation, and offers "retell" to go back through Story.

### Interview Report

- **Your Pitch**: the final interview-English Pitch, for rereading before a real interview.
- **Per question**: question, content score and say-back score (0–5 each), one strength, one fix.
- **Three area scores, 0–5**:
  - **Story** = 5 − gap questions − hints used (minimum 1). A returning Project reuses its last Story score.
  - **Language** = average of all say-back scores (the Pitch and Depth).
  - **Depth** = average content score.
- **Overall**: average of the three area scores. "Work on" names the lowest.
- **Progress**: last session's overall for this Project, if any.
- No cost anywhere.

```
Project: Campus Food Ordering App · Backend intern · Tough
Your Pitch  ▸ "I built a food ordering system for our campus…"
Pitch  Walk me through it   say-back 4/5               ✓ clear structure  ✗ say your part first
Q1     Why MongoDB?         content 2/5 · say-back 4/5 ✓ honest           ✗ give one concrete reason
Story 4 · Language 4 · Depth 2.5 → Overall 3.5 (last time 2.9) · Work on: Depth
```

### Tests

- Playwright, all APIs mocked: one full interview session (Story → Language → 4 Depth questions → report); a returning Project loads its saved Pitch; the existing coding-flow specs still pass unchanged.
- Unit-level: `gate()` with the Pitch checklist; `coach()` rejects unknown role/interviewer/mode.

## Left to the builder

- Exact prompt wording for the interview persona, Pitch checklist and `ask` (follow the existing `SPOKEN_STYLE` and Language Mix rules).
- Whether the Pitch checklist adds `tech` by Role or always.
- Page layout and visual styling, matching the existing demo page.
- Whether to link `/interview` from the home page.

## Decided by the Student after the builder check

- A weak Depth answer gets an English version **strengthened from their own words**, never with invented reasons. A non-answer gets one follow-up in the Language Mix first.
- New screen text is **English only** at first. Translations come in a follow-up ticket.

## Builder calls (made by Claude after the builder check; review these)

- Interview mode gets its own score prompt; `SCORE_SYSTEM` stays for coding.
- Scores stay on the existing 0–5 scale (the earlier /10 mockup was wrong).
- A Depth turn runs `ask` → the Student answers → the `answer` step → one say-back → score. That's 3 calls per question and 12 for the Depth stage. One say-back attempt per Depth question keeps sessions short.
- The Story score is derived from the gap questions and hints used, with no extra LLM call.
- Only the English Pitch is saved. A returning Project skips Story. The Project is saved when the Pitch is confirmed. Its title comes from the understand reply.
