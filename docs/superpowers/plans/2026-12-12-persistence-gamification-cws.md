# Nischay v2: Private Self-Mirror, Internal Tagging & Chrome Web Store Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add privacy-first SQLite persistence, zero-extra-call internal tagging (DSA patterns + question/communication dimensions), a private "My Mirror" strong/weak points engine, and zero-friction Chrome Web Store onboarding to Nischay.

**Architecture:** A local SQLite database (Drizzle ORM on a persistent Lightsail Docker volume) stores pseudonymous user records, problem attempt funnel stages, dual-axis tags, 0–100 EMA mastery points, daily voice quotas, and 30-day-TTL opt-in text transcripts. Existing Gemini `understand`/`score` responses emit lightweight pattern and question tags at zero extra latency, feeding a private "My Mirror" view in the extension and web app.

**Tech Stack:** Next.js 15 (App Router), TypeScript, SQLite (`better-sqlite3`), Drizzle ORM (`drizzle-orm`, `drizzle-kit`), Playwright (`@playwright/test`), Chrome MV3 Extension (`esbuild`).

**Spec:** [`docs/superpowers/specs/2026-12-12-persistence-gamification-cws-design.md`](../specs/2026-12-12-persistence-gamification-cws-design.md)

## Global Constraints

- Strictly user-only data: no public profiles, no public streaks, no leaderboards, no social sharing.
- Never store raw student voice audio on the server.
- Never require Google/LinkedIn OAuth before problem #1.
- Store transcripts only when `users.transcript_opt_in === 1`, with automatic `30 days` TTL (`expires_at`).
- Session points formula: `clamp((final_score * 20) - (hints_used * 10) - (gap_questions_count * 5) - (student_questions_count * 5), 10, 100)`.
- Keep all existing `npm run typecheck`, `npm run lint`, and `npm run build:extension` checks passing.

## Review Focus

- **Idempotent Attempt Completion:** Calling `PATCH /api/attempts` twice for the same `attempt_id` with `status: "completed"` must not double-update the `0.4 / 0.6` EMA in `user_skill_points`.
- **Transcript Opt-In Revocation:** Toggling `transcript_opt_in` to `false` or calling `DELETE /api/user/data` must immediately purge existing rows in `transcripts`.
- **Cold-Start Mirror View:** A brand-new user with 0–1 completed problems must see an encouraging empty/early state in "My Mirror" rather than labeling 1 single low-score problem as a permanent weakness (`Strong` requires `attempts_count >= 2`).
- **Quota Rotation Guard:** Rotating `X-Nischay-Install` on the same IP must still hit the `ip_hash:YYYY-MM-DD` fallback quota in `daily_quotas` so free Sarvam TTS credits cannot be drained.
- **Malformed/Unknown Tags from LLM:** Any unexpected tag string emitted by Gemini must be normalized/capped (lowercase snake_case, max 32 chars, max 3 per axis) so `user_skill_points` stays clean.

---

### Task 1: SQLite + Drizzle Schema & Persistent Volume

**Files:**
- Modify: `web/package.json`
- Modify: `docker-compose.yml`
- Create: `web/lib/db/schema.ts`
- Create: `web/lib/db/index.ts`
- Test: `web/tests/db.spec.ts`

**Interfaces:**
- Produces: `db` (Drizzle instance), tables `users`, `problemAttempts`, `attemptTags`, `userSkillPoints`, `transcripts`, `dailyQuotas`, and `hashInstallId(rawId: string): string`.

- [ ] **Step 1: Install `drizzle-orm`, `better-sqlite3`, `@types/better-sqlite3`, and `drizzle-kit` in `web/`**
  Run `cd web && npm install drizzle-orm better-sqlite3 && npm install -D drizzle-kit @types/better-sqlite3`.

- [ ] **Step 2: Write the failing test in `web/tests/db.spec.ts`**
  Assert `hashInstallId("abc")` returns a deterministic 64-char hex SHA-256 string and `createDb(":memory:")` initializes all 6 tables (`users`, `problem_attempts`, `attempt_tags`, `user_skill_points`, `transcripts`, `daily_quotas`).

- [ ] **Step 3: Run test to verify it fails**
  Run: `cd web && npx playwright test tests/db.spec.ts`
  Expected: FAIL.

- [ ] **Step 4: Implement `web/lib/db/schema.ts` and `web/lib/db/index.ts` + mount `/data` in `docker-compose.yml`**
  Define all 6 tables matching Spec Section 3.1 and set `DATABASE_PATH=/data/nischay.db` in `docker-compose.yml`.

- [ ] **Step 5: Run test to verify it passes**
  Run: `cd web && npx playwright test tests/db.spec.ts`
  Expected: PASS.

---

### Task 2: Stage Tracking, Opt-In Transcripts & Data Deletion

**Files:**
- Create: `web/lib/tracking.ts`
- Create: `web/app/api/attempts/route.ts`
- Create: `web/app/api/user/data/route.ts`
- Test: `web/tests/tracking.spec.ts`

**Interfaces:**
- Consumes: `db`, `users`, `problemAttempts`, `transcripts`, `hashInstallId` from Task 1.
- Produces: `upsertAttempt`, `purgeExpiredTranscripts`, `POST /api/attempts`, `PATCH /api/attempts`, `GET /api/user/data`, `DELETE /api/user/data`.

- [ ] **Step 1: Write the failing tests in `web/tests/tracking.spec.ts`**
  Verify attempt creation/updates (`started` → `confirmed` → `completed`), opt-in-only transcript storage with 30-day `expires_at`, `purgeExpiredTranscripts`, and `DELETE /api/user/data`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `cd web && npx playwright test tests/tracking.spec.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `web/lib/tracking.ts`, `web/app/api/attempts/route.ts`, and `web/app/api/user/data/route.ts`**
  Strip any non-text keys before saving `turns_json`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `cd web && npx playwright test tests/tracking.spec.ts`
  Expected: PASS.

---

### Task 3: Zero-Extra-Call Internal Tagging & Points Engine

**Files:**
- Modify: `web/lib/prompts.ts` (add optional `pattern_tags` & `question_tags` to `understandSchema` / `SCORE_SYSTEM` schema)
- Modify: `web/lib/coach.ts` (normalize & return tags)
- Create: `web/lib/mirror.ts`
- Create: `web/app/api/mirror/route.ts`
- Modify: `web/app/api/attempts/route.ts` (call `recordMirrorPoints` on `completed`)
- Test: `web/tests/mirror.spec.ts`

**Interfaces:**
- Consumes: `db`, `attemptTags`, `userSkillPoints`, `problemAttempts`.
- Produces:
  - `computeSessionPoints(finalScore: number, hintsUsed: number, gapQuestions: number, studentQuestions: number): number`
  - `recordMirrorPoints(userId: string, attemptId: string, points: number, tags: { axis: "pattern" | "skill"; tag: string }[]): Promise<void>`
  - `getMirrorSummary(userId: string): Promise<{ strong: SkillPoint[]; weak: SkillPoint[]; improving: SkillPoint[] }>`
  - `GET /api/mirror`

- [ ] **Step 1: Write the failing tests in `web/tests/mirror.spec.ts`**
  Test:
  1. `computeSessionPoints(4, 1, 2, 1)` returns `80 - 10 - 10 - 5 = 55`, and `computeSessionPoints(0, 2, 2, 2)` clamps to `10`.
  2. `recordMirrorPoints` updates `user_skill_points` via `0.4 * session + 0.6 * prev` and is idempotent if called twice for the same `attemptId`.
  3. `getMirrorSummary` classifies `mastery_points >= 75 && attempts_count >= 2` as `strong`, and `< 55` as `weak`.
  4. Tag normalization strips invalid characters and caps to max 3 tags per axis.

- [ ] **Step 2: Run test to verify it fails**
  Run: `cd web && npx playwright test tests/mirror.spec.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `web/lib/mirror.ts`, `web/app/api/mirror/route.ts`, and tag emission in `prompts.ts` / `coach.ts`**

- [ ] **Step 4: Run test to verify it passes**
  Run: `cd web && npx playwright test tests/mirror.spec.ts`
  Expected: PASS.

---

### Task 4: Free Daily Quota, Optional Campus Access Code & Privacy Page

**Files:**
- Create: `web/lib/quota.ts`
- Create: `web/app/privacy/page.tsx`
- Modify: `web/lib/rateLimit.ts`
- Modify: `web/lib/session.ts` (emit stage events to `/api/attempts`)
- Test: `web/tests/quota.spec.ts`

**Interfaces:**
- Produces: `checkAndIncrementVoiceQuota(installHash: string, ipHash: string, campusCode?: string): Promise<{ allowed: boolean; remaining: number }>`.

- [ ] **Step 1: Write the failing test in `web/tests/quota.spec.ts`**
  Verify 3 free Sarvam-voice problems/day per `installHash`, 6/day IP fallback when `installHash` rotates, and `campusCode` bypass.

- [ ] **Step 2: Run test to verify it fails**
  Run: `cd web && npx playwright test tests/quota.spec.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `web/lib/quota.ts`, `web/app/privacy/page.tsx`, and wire `web/lib/session.ts`**

- [ ] **Step 4: Run test to verify it passes**
  Run: `cd web && npx playwright test tests/quota.spec.ts`
  Expected: PASS.

---

### Task 5: Private "My Mirror" UI, Extension Streamed TTS & CWS Packaging

**Files:**
- Create: `web/app/mirror/page.tsx` (private "My Mirror" view for web demo)
- Modify: `extension/src/content.ts` (streamed TTS + "My Mirror" tab/drawer)
- Modify: `extension/src/background.ts` (port-based streamed TTS)
- Modify: `extension/src/popup.ts` (optional Campus Access Code + Transcript Opt-In toggle + link to "My Mirror")
- Modify: `extension/manifest.json`

- [ ] **Step 1: Implement port-based streamed TTS in `extension/src/background.ts` and `extension/src/content.ts`**

- [ ] **Step 2: Build the private "My Mirror" UI (`web/app/mirror/page.tsx` + extension drawer) showing Strong Points, Needs Focus, and actionable next steps**

- [ ] **Step 3: Update `extension/src/popup.ts` with Transcript Opt-In toggle, Delete My Data action, and optional Campus Access Code**

- [ ] **Step 4: Build extension & run full verification**
  Run: `cd web && npm run build:extension && npm run typecheck && npm run lint`
  Expected: All 3 commands exit `0` with no errors.
