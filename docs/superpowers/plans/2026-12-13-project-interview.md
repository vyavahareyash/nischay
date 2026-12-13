# Project Interview Practice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `/interview` page where a Student tells one of their projects by voice, says the English Pitch back, then answers 4 Interviewer questions through the Language Mix bridge, ending in a saved Interview Report.

**Architecture:** Interview mode is a flag on the existing coach: `/api/coach` gets `mode: "interview"` plus two new steps (`ask`, `answer`) and an interview score prompt. `createSession` gets an optional `interview` setup on its `Host` and one new phase, `drill`. The coding flow takes none of the new branches. Projects and reports live in `localStorage`.

**Tech Stack:** Next.js 15 / React 19, TypeScript, Gemini or OpenAI-compatible provider through `web/lib/llm.ts`, Playwright for all tests (unit and browser).

**Spec:** `docs/superpowers/specs/2026-12-13-project-interview-design.md`

## Global Constraints

- Server stays stateless; per-Student data only in `localStorage` key `nischay.projects` (ADR 0003).
- One LLM call per step (ADR 0002). Never generate code (ADR 0004).
- Session Cost is never shown to the Student; it stays in server logs.
- Tests never spend money: every `/api/*` call is mocked or uses a stubbed provider; no real keys.
- Scores are integers 0–5. `PASS_SCORE = 4`, `MAX_ATTEMPTS = 3` for the Pitch say-back (existing constants).
- `MAX_DRILL_QUESTIONS = 4`, `MAX_FOLLOW_UPS = 1` (per Depth question), one say-back per Depth question.
- Roles: `SDE`, `Frontend`, `Backend`, `Data/ML`, or free text trimmed to 1–60 characters.
- Interviewers: `friendly` ("Friendly HR"), `lead` ("Technical lead"), `tough` ("Tough").
- New interview-only screen text is English strings in the page, not new `Ui` fields.
- The English version of a Depth answer is strengthened from the Student's own words only; never adds a reason, fact or number they didn't give.
- Interviewer questions are English and spoken with the English voice; Nischay's coaching (gap questions, hints, Pitch restatement, follow-ups) is in the Language Mix.
- The existing coding-flow tests in `web/tests/coach.spec.ts` and `web/tests/extension.spec.ts` must pass unchanged in behaviour.
- `main` is protected: work on `feat/project-interview`, open a PR with `gh pr create` at the end.

## Review Focus

1. **Reload after the Pitch is confirmed**: the Project must already be in the saved list with its English Pitch (Task 5 test `pitch is saved at confirmation and survives reload`).
2. **Corrupt or foreign `nischay.projects` value** (bad JSON, not an array, missing fields): the page loads with an empty or filtered list, never crashes (Task 4 test `loadProjects tolerates bad storage`).
3. **"okay" / "what next?" during a Depth say-back**: not scored, not counted, the same question stays open (Task 3 test `a non-attempt during drill is not scored`).
4. **Start over in the middle of the Depth stage**: drill state is cleared and a late `ask` reply is not shown (Task 3 test `start over mid-drill clears the drill`).
5. **Hostile or odd free-text Role** (empty, 500 characters, newlines): rejected when empty, clamped to 60 characters with newlines collapsed, never breaks the prompt (Task 1 test `role is validated and clamped`).

---

### Task 1: Interview constants, validation and the Story step on the server

**Files:**
- Create: `web/lib/interview.ts`
- Modify: `web/lib/prompts.ts` (pull the Language Mix rules out of `persona()`; add the Pitch prompts)
- Modify: `web/lib/coach.ts` (`coach()` reads and validates interview fields; understand step in interview mode)
- Create: `web/tests/interview.spec.ts`

**Interfaces:**
- Produces, in `web/lib/interview.ts` (no imports from `session.ts`, to avoid a cycle with `prompts.ts`):
  - `export const ROLES = ["SDE", "Frontend", "Backend", "Data/ML"] as const`
  - `export const INTERVIEWERS = { friendly: "Friendly HR", lead: "Technical lead", tough: "Tough" } as const; export type Interviewer = keyof typeof INTERVIEWERS`
  - `export const MAX_DRILL_QUESTIONS = 4; export const MAX_FOLLOW_UPS = 1`
  - `export function readInterview(body: any): { role: string; interviewer: Interviewer } | null`: null when `interviewer` isn't a key of `INTERVIEWERS` or `role` is not a non-empty string after trimming; role has whitespace runs collapsed to one space and is cut to 60 characters.
- Produces, in `web/lib/prompts.ts`:
  - `languageRules(lang: Language): string`: the reply-language, script, respectful-"you", no-endearments and `SPOKEN_STYLE` lines now inside `persona()`. `persona()` keeps its exact output by using it.
  - `pitchPersona(role: string, lang: Language): string`: Nischay as the warm senior helping the Student shape a project story for a `role` interview; uses `languageRules`; no Problem section, no `DSA_TERMS`.
  - `prompts.pitch(t: string, asked: number, hints: number): string`: same move rules as `prompts.understand`, minus `share_problem`, with the checklist fixed to five items: `problem`, `built`, `tech`, `my_part`, `result`. `interview` is the English Pitch (3–4 spoken sentences, problem → what I built → my part → result); `pseudocode` is always `[]`; `title` is a 2–5 word project name.
  - `pitchSchema(asked: number, hints: number)`: `understandSchema(asked, hints)` with `share_problem` removed from `move` and a required `title: string` (ordered after `interview`).
- Produces, in `web/lib/coach.ts`: `coach()` accepts `mode: "interview"`, `role`, `interviewer`. `Understanding` gets optional `title?: string`.

- [ ] **Step 1: Write the failing tests** in `web/tests/interview.spec.ts`

Add a helper `cannedLlm(reply: object)`: start a local HTTP server that answers like `web/tests/llm.spec.ts:25-40` (OpenAI-style SSE carrying `JSON.stringify(reply)`), records the request body, and returns `{ llm, seen, close }` with `llm = { provider: "openai", apiKey: "k", model: "m", baseUrl }`.

```ts
test("role is validated and clamped", () => {
  expect(readInterview({ role: "  ", interviewer: "tough" })).toBeNull();
  expect(readInterview({ role: "SDE", interviewer: "boss" })).toBeNull();
  expect(readInterview({ role: "a\n\nb" + "x".repeat(500), interviewer: "lead" })!.role).toBe(("a b" + "x".repeat(500)).slice(0, 60));
  expect(readInterview({ role: "Backend", interviewer: "friendly" })).toEqual({ role: "Backend", interviewer: "friendly" });
});

test("coach rejects a bad interview request", async () => {
  const noKey = { provider: "gemini", apiKey: "no-key", model: "m" } as const;
  const t = "Student: I built a food app";
  expect((await coach({ step: "understand", mode: "exam", transcript: t }, noKey)).status).toBe(400);
  expect((await coach({ step: "understand", mode: "interview", role: "SDE", interviewer: "boss", transcript: t }, noKey)).status).toBe(400);
  expect((await coach({ step: "ask", transcript: t }, noKey)).status).toBe(400); // ask only in interview mode
});

test("interview understand: Pitch persona and checklist, no share_problem, title kept", async () => {
  const reply = { steps: [{ step: "problem", said: true }], move: "restate", message: "Tumne campus ke liye food app banaya. Sahi hai?", pseudocode: [], interview: "So, I built a food ordering app for our campus.", title: "Campus Food App" };
  const { llm, seen, close } = await cannedLlm(reply);
  try {
    const r = await coach({ step: "understand", mode: "interview", role: "Backend", interviewer: "tough", language: "hinglish", transcript: "Student: maine ek app banaya" }, llm);
    expect(r.status).toBe(200);
    expect(r.data.title).toBe("Campus Food App");
    const sent = JSON.stringify(seen.body);
    expect(sent).toContain("my_part");
    expect(sent).toContain("Backend");
    expect(sent).not.toContain("NONE FOUND IN WINDOW");
    expect(sent).not.toContain("share_problem");
  } finally { close(); }
});

test("persona output unchanged after extracting languageRules", () => {
  const p = { title: "Two Sum", statement: "Given nums…" };
  expect(persona(p, "hinglish")).toContain(languageRules("hinglish"));
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `cd web && npx playwright test tests/interview.spec.ts`
Expected: FAIL (missing exports `readInterview`, `languageRules`).

- [ ] **Step 3: Implement** `web/lib/interview.ts`, the `prompts.ts` additions, and in `coach()`:
  - Reject with 400 when `mode` is set and isn't `"interview"`, when interview mode fails `readInterview`, or when `step` is `ask`/`answer` outside interview mode.
  - In interview mode the understand step skips the `share_problem` check and `readProblem`, uses `pitchPersona(role, language)`, `prompts.pitch`, `pitchSchema`, then `gate()` unchanged. The `classifyRestatementReply` shortcut stays.

- [ ] **Step 4: Run the new tests and the existing coach tests**

Run: `cd web && npx playwright test tests/interview.spec.ts tests/coach.spec.ts && npm run typecheck`
Expected: all PASS, no type errors.

- [ ] **Step 5: Commit**

```bash
git add web/lib/interview.ts web/lib/prompts.ts web/lib/coach.ts web/tests/interview.spec.ts
git commit -m "feat(interview): interview mode and Pitch step on the coach"
```

### Task 2: `ask`, `answer` and the interview score on the server

**Files:**
- Modify: `web/lib/prompts.ts`, `web/lib/coach.ts`
- Test: `web/tests/interview.spec.ts`

**Interfaces:**
- Consumes: `readInterview`, `INTERVIEWERS`, `MAX_FOLLOW_UPS`, `languageRules`, `pitchPersona` (Task 1).
- Produces, in `web/lib/prompts.ts`:
  - `interviewerSystem(role: string, interviewer: Interviewer): string`: an English-speaking interviewer for `role`. `friendly` is warm and asks about role and teamwork; `lead` asks about technical choices; `tough` pushes on weak spots and trade-offs. One question per turn, spoken style, never code.
  - `prompts.ask(pitch: string, drill: { question: string; content: number }[]): string`: asks one new question aimed at what the Pitch and earlier answers left weakest (lowest `content` first); never repeats a question.
  - `prompts.answer(question: string, t: string, followUps: number): string`: rule order: (1) the answer has nothing usable ("pata nahi", off-topic) and `followUps < MAX_FOLLOW_UPS` → `follow_up` with one short Language Mix question as `message`; (2) otherwise `answer`, `message: ""`, `interview` = 2–4 spoken English sentences strengthened **only from the Student's own words** (never adding a reason, fact or number they didn't give), `content` judges how well the original answer answered the question.
  - `INTERVIEW_SCORE_SYSTEM` and `prompts.interviewScore(t: string, ref: string)`: score 0–5 on covering every point of the model answer, clarity and connecting words. No complexity rule.
  - `SCHEMAS.ask = { question: string }`. `answerSchema(followUps: number)`: `{ move: "answer" | "follow_up", message, interview, content: { score: integer 0–5, strength, improve } }`, all required, and `move` enum is only `["answer"]` once `followUps >= MAX_FOLLOW_UPS`.
- Produces, in `web/lib/coach.ts`:
  - `step: "ask"` body `{ pitch: string (≤2000), drill: {question, content}[] (≤MAX_DRILL_QUESTIONS, question ≤300) }` → 200 `{ question: string }`. System `interviewerSystem`.
  - `step: "answer"` body `{ question: string (≤300), transcript, follow_ups: number }` → 200 `{ move, message, interview, content }`. System `pitchPersona`. A `follow_up` returned when `follow_ups >= MAX_FOLLOW_UPS` → 502 `{ error: "follow-up cap" }`.
  - `step: "score"` in interview mode uses `INTERVIEW_SCORE_SYSTEM` / `prompts.interviewScore`; coding mode keeps `SCORE_SYSTEM`.

- [ ] **Step 1: Write the failing tests**

```ts
test("ask: interviewer system with role and tone, earlier questions sent", async () => {
  const { llm, seen, close } = await cannedLlm({ question: "Why MongoDB over Postgres?" });
  try {
    const r = await coach({ step: "ask", mode: "interview", role: "Backend", interviewer: "tough", transcript: "-", pitch: "So, I built…", drill: [{ question: "What was your part?", content: 2 }] }, llm);
    expect(r).toMatchObject({ status: 200, data: { question: "Why MongoDB over Postgres?" } });
    expect(JSON.stringify(seen.body)).toContain("What was your part?");
  } finally { close(); }
});

test("answer: follow_up allowed once, then the schema only allows answer", async () => {
  const fu = { move: "follow_up", message: "Kaunsa data store kiya?", interview: "", content: { score: 0, strength: "", improve: "" } };
  const one = await cannedLlm(fu);
  try {
    const body = { step: "answer", mode: "interview", role: "SDE", interviewer: "lead", question: "Why MongoDB?", transcript: "Student: pata nahi" };
    expect((await coach({ ...body, follow_ups: 0 }, one.llm)).data.move).toBe("follow_up");
    expect(JSON.stringify(one.seen.body)).toContain("follow_up");
    const capped = await coach({ ...body, follow_ups: 1 }, one.llm);
    expect(capped.status).toBe(502); // the canned model ignored the restricted schema
    expect(JSON.stringify(one.seen.body)).not.toMatch(/"enum":\[[^\]]*follow_up/);
  } finally { one.close(); }
});

test("interview score uses its own prompt; coding score unchanged", async () => {
  const { llm, seen, close } = await cannedLlm({ attempt: true, score: 4, strength: "Clear.", improve: "Say your part first." });
  try {
    await coach({ step: "score", mode: "interview", role: "SDE", interviewer: "lead", transcript: "So I built…", reference: "So, I built…" }, llm);
    expect(JSON.stringify(seen.body)).not.toContain("time complexity");
  } finally { close(); }
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `cd web && npx playwright test tests/interview.spec.ts -g "ask:|answer:|interview score"`
Expected: FAIL (400 for unknown steps).

- [ ] **Step 3: Implement** the prompts, schemas and the three step branches in `coach()` per the Interfaces block. `ask` replies have no `move`, so `spokenSentences` never speaks them early (they need the English voice).

- [ ] **Step 4: Run all server tests**

Run: `cd web && npx playwright test tests/interview.spec.ts tests/coach.spec.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/lib/prompts.ts web/lib/coach.ts web/tests/interview.spec.ts
git commit -m "feat(interview): ask, answer and interview score steps"
```

### Task 3: Interview mode in the session (Story → Language → Depth) and the report maths

**Files:**
- Modify: `web/lib/interview.ts` (report types and `buildReport`)
- Modify: `web/lib/session.ts`
- Create: `web/tests/helpers.ts` (move `fakeMic`, `speak`, `VOICE_WAV` and the `beforeEach` init out of `coach.spec.ts`; `coach.spec.ts` imports them back)
- Test: `web/tests/interview.spec.ts`

**Interfaces:**
- Consumes: Task 1 and 2 request/response shapes.
- Produces, in `web/lib/interview.ts`:
  - `type DrillResult = { question: string; content: number; strength: string; improve: string; sayBack: number }`
  - `type InterviewReport = { date: string; role: string; interviewer: Interviewer; pitch: string; pitchScore: number; questions: DrillResult[]; story: number; language: number; depth: number; overall: number; workOn: "Story" | "Language" | "Depth" }`
  - `buildReport(i: { role; interviewer; pitch; pitchScore: number; questions: DrillResult[]; storyScore: number; date?: string }): InterviewReport`. `story = storyScore`; `language` = mean of `[pitchScore, ...sayBack]`; `depth` = mean of `content` (0 if no questions); `overall` = mean of the three; all rounded to 1 decimal; `workOn` = the lowest, first of Story, Language, Depth on a tie.
  - `storyScore(gaps: number, hints: number): number` = `Math.max(1, 5 - gaps - hints)`.
- Produces, in `web/lib/session.ts`:
  - `Phase` adds `"drill"`; `stageOf("drill") === 2`.
  - `Host` adds optional `interview?: { role: string; interviewer: Interviewer; saved?: { pitch: string; storyScore: number } }`, `onPitch?(p: { title: string; description: string; pitch: string; storyScore: number }): void`, `onReport?(r: InterviewReport): void`.
  - `State` adds `report: InterviewReport | null` (null in `freshState`).
  - Every coach call adds `mode: "interview", role, interviewer` when `host.interview` is set.
  - Card titles (English): Interviewer question → `INTERVIEWERS[interviewer]`; English answer → `"Say it like this"` with `extra`/English voice as the Model Explanation card does; drill score → `` `Score: ${n}/5` ``.

Behaviour in interview mode:
- `accept()`: no `writePseudocode`; calls `onPitch({ title: understood.title ?? "My project", description: <Student lines of turns joined by "\n">, pitch: understood.interview, storyScore: storyScore(questionsAsked, hintsGiven) })`, then the Model Explanation card as today.
- `host.interview.saved`: the session starts in `repeat` with the Model Explanation card for `saved.pitch` (no understand call); Story score comes from `saved.storyScore`.
- `repeat` + score: when `over` (pass or `MAX_ATTEMPTS`), keep that score as `pitchScore` and call `ask` instead of going to `done`.
- `drill`, two sub-steps (a session variable, not a new phase): `answer` → `coach({ step: "answer", question, transcript: answers so far, follow_ups })`; `follow_up` → card in the Language Mix, `followUps++`, stay; `answer` → the "Say it like this" card, then `sayback`. `sayback` → interview score; `attempt: false` → `nowYou` line, nothing counted; otherwise record the `DrillResult` and show the score card, then `ask` again, or after `MAX_DRILL_QUESTIONS` build the report, `set({ phase: "done", report })` and call `onReport`.
- `reset()` clears all drill variables, and bumps `epoch` (it already does via `stopLoop`) so a late `ask`/`answer` reply after Start over is dropped: check `epoch` after each drill `await`.

- [ ] **Step 1: Write the failing tests**

Unit tests:

```ts
test("buildReport: area scores, overall and workOn", () => {
  const q = (content: number, sayBack: number) => ({ question: "q", content, strength: "", improve: "", sayBack });
  const r = buildReport({ role: "SDE", interviewer: "tough", pitch: "So…", pitchScore: 4, storyScore: 4, questions: [q(2, 4), q(3, 4)], date: "2026-12-13" });
  expect(r).toMatchObject({ story: 4, language: 4, depth: 2.5, overall: 3.5, workOn: "Depth" });
  expect(storyScore(2, 2)).toBe(1);
  expect(storyScore(0, 1)).toBe(4);
});
```

The session's interview behaviour needs a page to drive it, so its browser tests (`full interview…`, `a non-attempt during drill is not scored`, `start over mid-drill clears the drill`) are written in Task 5 Step 1. A reviewer of this task checks the session code against the behaviour list above. The unchanged `coach.spec.ts` suite checks that the coding flow still works.

- [ ] **Step 2: Run the unit test to see it fail**

Run: `cd web && npx playwright test tests/interview.spec.ts -g "buildReport"`
Expected: FAIL (no `buildReport`).

- [ ] **Step 3: Implement** `buildReport`, `storyScore`, the helpers move to `tests/helpers.ts`, and the session changes above.

- [ ] **Step 4: Run all tests**

Run: `cd web && npx playwright test tests/interview.spec.ts tests/coach.spec.ts && npm run typecheck && npm run lint`
Expected: PASS. The coding flow is unchanged.

- [ ] **Step 5: Commit**

```bash
git add web/lib/interview.ts web/lib/session.ts web/tests/helpers.ts web/tests/coach.spec.ts web/tests/interview.spec.ts
git commit -m "feat(interview): Depth phase and Interview Report in the session"
```

### Task 4: Saved Projects in the browser

**Files:**
- Create: `web/lib/projects.ts`
- Test: `web/tests/interview.spec.ts`

**Interfaces:**
- Consumes: `InterviewReport` (Task 3).
- Produces:
  - `type SavedProject = { id: string; title: string; description: string; pitch: string; storyScore: number; reports: InterviewReport[] }`
  - `PROJECTS_KEY = "nischay.projects"`
  - `loadProjects(store: Storage = localStorage): SavedProject[]`: bad JSON or a non-array → `[]`; entries missing a string `id`, `title` or `pitch` are dropped; a missing `reports` becomes `[]`.
  - `savePitch(p: { id?: string; title: string; description: string; pitch: string; storyScore: number }, store?: Storage): string`: updates the entry with `id` (keeping its reports) or adds one with `crypto.randomUUID()`; returns the id.
  - `addReport(id: string, r: InterviewReport, store?: Storage): void`.
  - Every write is in `try/catch` (a full or blocked storage never breaks the session).

- [ ] **Step 1: Write the failing tests** (a plain-object `Storage` stand-in, no browser needed)

```ts
test("loadProjects tolerates bad storage", () => {
  for (const v of ["{", "42", '{"a":1}', '[{"id":1}]'])
    expect(loadProjects(memStore({ "nischay.projects": v }))).toEqual([]);
  expect(loadProjects(memStore({ "nischay.projects": '[{"id":"a","title":"T","pitch":"P"}]' }))[0].reports).toEqual([]);
});

test("savePitch updates in place and keeps reports; addReport appends", () => {
  const s = memStore({});
  const id = savePitch({ title: "T", description: "d", pitch: "P1", storyScore: 3 }, s);
  addReport(id, { overall: 3 } as InterviewReport, s);
  savePitch({ id, title: "T", description: "d", pitch: "P2", storyScore: 4 }, s);
  expect(loadProjects(s)).toMatchObject([{ id, pitch: "P2", storyScore: 4, reports: [{ overall: 3 }] }]);
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `cd web && npx playwright test tests/interview.spec.ts -g "loadProjects|savePitch"`
Expected: FAIL.

- [ ] **Step 3: Implement** `web/lib/projects.ts`.

- [ ] **Step 4: Run the tests**

Run: `cd web && npx playwright test tests/interview.spec.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/lib/projects.ts web/tests/interview.spec.ts
git commit -m "feat(interview): save Projects and reports in the browser"
```

### Task 5: The `/interview` page, the report view, glossary and home link

**Files:**
- Create: `web/app/CoachFeed.tsx` (the cards feed, action buttons and mic bar, moved out of `web/app/page.tsx` so both pages share it; props `{ s: State; session: Session | null }`)
- Modify: `web/app/page.tsx` (render `<CoachFeed>`; add one link to `/interview`)
- Create: `web/app/interview/page.tsx`
- Modify: `GLOSSARY.md` (Project, Role, Interviewer, Pitch, Interview Report, as worded in the spec)
- Test: `web/tests/interview.spec.ts`

**Interfaces:**
- Consumes: `createSession` + `Host.interview/onPitch/onReport` (Task 3), `loadProjects/savePitch/addReport` (Task 4), `ROLES`, `INTERVIEWERS` (Task 1).
- Page behaviour:
  - **Setup** (before a session exists): Project select (saved titles + "New project"), Role select (`ROLES` + "Other" revealing a text input, max 60), Interviewer select, Language Mix select (same `LANGUAGES` list and `nischay.language` key the home page uses), Start button.
  - **Start** creates the session with `problem: () => undefined`, `writePseudocode: () => {}`, `interview: { role, interviewer, saved }` (`saved` from the chosen Project), `onPitch` → `savePitch` (keep the returned id), `onReport` → `addReport`.
  - Stepper labels: `Story`, `Language`, `Depth` via `stageOf`.
  - **Report view** when `s.report` is set: Pitch, per-question rows (question, `content n/5 · say-back n/5`, strength, improve), `Story · Language · Depth → Overall`, `last time` from the Project's previous report when there is one, `Work on: <workOn>`. No cost.
  - "New session" returns to setup.

- [ ] **Step 1: Write the failing browser tests** (helpers from `tests/helpers.ts`; mock `/api/coach` by `step`, recording bodies)

- `full interview: Story → Pitch say-back → 4 Depth questions → report`: choose New project / Backend / Tough / Start; speak a description → Pitch restatement card; "haan" → Model Explanation; say-back scored 4 → Interviewer card; for each of 4 questions: answer → "Say it like this" card → say-back → `Score: 4/5`; then the report shows `Work on:` and 4 question rows. Assert every coach body carried `mode: "interview", role: "Backend", interviewer: "tough"`, and that the `ask` bodies' `drill` grew 0→3.
- `follow-up once on a non-answer`: first `answer` reply is `follow_up` → its Language Mix card shows; the next `answer` body has `follow_ups: 1`.
- `a non-attempt during drill is not scored`: say-back reply `attempt: false` → no score card, next utterance is still scored for the same question, `ask` not called again.
- `start over mid-drill clears the drill`: Start over while an `ask` reply is delayed; the late question never appears and the next session's first coach call is `understand`.
- `pitch is saved at confirmation and survives reload`: confirm the Pitch, reload, the Project title is in the Project select; choosing it starts at the Model Explanation with no `understand` call.
- `coding page unchanged`: the existing `coach.spec.ts` suite (run in Step 4) covers this.

- [ ] **Step 2: Run them to see them fail**

Run: `cd web && npx playwright test tests/interview.spec.ts -g "interview|follow-up|drill|reload"`
Expected: FAIL (404 on `/interview`).

- [ ] **Step 3: Implement** `CoachFeed.tsx` (move the JSX, no behaviour change), the interview page and the glossary entries.

- [ ] **Step 4: Run the whole suite, typecheck, lint and a production build**

Run: `cd web && npx playwright test && npm run typecheck && npm run lint && npx next build`
Expected: all PASS (the `@timing` tests too, locally), build succeeds.

- [ ] **Step 5: Commit**

```bash
git add web/app/CoachFeed.tsx web/app/page.tsx web/app/interview/page.tsx GLOSSARY.md web/tests/interview.spec.ts
git commit -m "feat(interview): /interview page with setup and Interview Report"
```

### Task 6: Pull request

- [ ] **Step 1: Push and open the PR**

```bash
git push -u origin feat/project-interview
gh pr create --base main --title "Project interview practice" --body-file <(printf '%s\n' "Adds /interview: Story → Language → Depth for a Student's own project, with a saved Interview Report. Spec: docs/superpowers/specs/2026-12-13-project-interview-design.md" "" "Follow-up ticket: translate the new interview labels into the 7 Language Mix sets." "" "🤖 Generated with [Claude Code](https://claude.com/claude-code)")
```

Expected: a PR URL. No live LLM run without the user's OK.
