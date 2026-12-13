# Nischay v2: Private Self-Mirror, Internal Tagging & Chrome Web Store Design

> **Date:** 2026-12-12  
> **Status:** Approved  
> **Supersedes / Refines:** [ADR 0003 (No Persistence)](../../adr/0003-no-persistence.md), [ADR 0016 (Access Code Entered Once)](../../adr/0016-access-code-entered-once.md)

---

## 1. Intent & Goals

Transition Nischay from a stateless Round 2 prototype to a **Chrome Web Store-ready** product with a **100% private Self-Mirror & Skill Engine**:
1. **Privacy-first persistence** of stage-level learning metrics and opt-in text transcripts (never raw audio).
2. **Internal Dual-Axis Tagging** (DSA Pattern tags + Interview/Question-Type tags) piggybacked on existing Gemini calls at zero extra latency.
3. **Private "My Mirror" Mastery Engine** (`0–100` EMA points per tag) so each student sees their personal **Strong Points** and **Weak Points** to focus practice.
4. **Zero-friction Chrome Web Store onboarding** (2–3 free voice problems/day without an access code, plus optional Campus Access Code).

### Non-Goals / Anti-Goals
* **No public streaks, leaderboards, or social/LinkedIn sharing** — all skill and mistake data is strictly user-only.
* **Never store raw student voice audio** on the server.
* **Never gate problem #1 behind mandatory OAuth** (preserves zero-friction extension onboarding).

---

## 2. Approaches Considered

| Dimension | Considered Options | Selected Approach & Rationale |
| :--- | :--- | :--- |
| **Identity & Privacy** | (A) Pseudonymous ID + Stage Metrics + Opt-in Transcripts<br>(B) Local-only transcripts + Server counters<br>(C) Mandatory Google/GitHub Auth | **(A)** Preserves zero-friction onboarding while enabling cross-session mastery tracking and strict CWS privacy compliance. |
| **Database** | (A) SQLite + Drizzle ORM on Lightsail volume<br>(B) Managed Postgres (Supabase/Neon)<br>(C) Postgres container in Compose | **(A)** Zero extra cloud DB cost, sub-millisecond local reads/writes inside the existing Next.js Lightsail container. |
| **Mirror Engine** | (A) Dual-Axis (DSA Pattern + Communication/Question Dimensions)<br>(B) Topic-only mastery<br>(C) Mistake categories without points | **(A)** Captures both *what* algorithmic pattern the user struggles with and *why* (comprehension, edge cases, complexity, or English phrasing). |
| **Tagging Execution** | (A) Zero-extra-call piggyback on existing Gemini JSON + 0–100 EMA<br>(B) Separate post-session LLM job<br>(C) Keyword-only rules | **(A)** Zero extra latency and near-zero token cost while accurately classifying student questions and patterns. |
| **CWS Access** | (A) Free daily quota (2–3/day) + Optional Campus Code<br>(B) Mandatory Access Code<br>(C) Mandatory Google Auth | **(A)** Removes organic install drop-off while preserving campus quota and server-side abuse protection. |

---

## 3. Architecture & Data Model

### 3.1 Database Schema (SQLite + Drizzle ORM)

* **`users`** *(strictly private, no public handles)*
  * `id` (TEXT PK, UUID)
  * `install_id_hash` (TEXT UNIQUE, SHA-256 of `X-Nischay-Install`)
  * `campus_code` (TEXT NULLABLE)
  * `transcript_opt_in` (INTEGER/BOOLEAN default 0)
  * `auth_provider_id` (TEXT NULLABLE, optional Google sign-in for cross-device sync)
  * `created_at` (INTEGER timestamp)

* **`problem_attempts`**
  * `id` (TEXT PK, UUID)
  * `user_id` (TEXT FK → `users.id`)
  * `problem_slug` (TEXT)
  * `platform` (TEXT: `leetcode` | `codechef` | `hackerrank` | `web`)
  * `language` (TEXT)
  * `status` (TEXT: `started` | `confirmed` | `completed`)
  * `gap_questions_count` (INTEGER default 0)
  * `hints_used` (INTEGER default 0)
  * `student_questions_count` (INTEGER default 0)
  * `steps_confirmed_count` (INTEGER default 0)
  * `repeat_attempts` (INTEGER default 0)
  * `final_score` (INTEGER NULLABLE, `0–5`)
  * `session_points` (INTEGER NULLABLE, `10–100`)
  * `started_at` (INTEGER)
  * `completed_at` (INTEGER NULLABLE)

* **`attempt_tags`**
  * `id` (TEXT PK, UUID)
  * `attempt_id` (TEXT FK → `problem_attempts.id` ON DELETE CASCADE)
  * `axis` (TEXT: `pattern` | `skill`)
  * `tag` (TEXT, e.g., `hash_map`, `sliding_window`, `edge_case_miss`, `complexity_doubt`, `english_phrasing`, `comprehension_gap`)

* **`user_skill_points`** *(powers the private "My Mirror" view)*
  * `user_id` (TEXT FK → `users.id`)
  * `axis` (TEXT: `pattern` | `skill`)
  * `tag` (TEXT)
  * `mastery_points` (REAL, `0–100` EMA)
  * `attempts_count` (INTEGER default 1)
  * `last_practiced_at` (INTEGER)
  * Composite PK `(user_id, axis, tag)`

* **`transcripts`** *(written only when `users.transcript_opt_in === 1`)*
  * `attempt_id` (TEXT PK FK → `problem_attempts.id` ON DELETE CASCADE)
  * `turns_json` (TEXT, sanitized text-only restatements & coaching replies)
  * `expires_at` (INTEGER, `created_at + 30 days`)

* **`daily_quotas`** *(server-side abuse protection)*
  * `key` (TEXT PK: `install_hash:YYYY-MM-DD` or `ip_hash:YYYY-MM-DD`)
  * `voice_problems_used` (INTEGER default 0)

---

## 4. Points & Private "My Mirror" Engine

### 4.1 Session Points Formula (`10–100`)
When an attempt reaches `status = "completed"`:
* `base = final_score * 20` (`0–100`)
* `deductions = (hints_used * 10) + (gap_questions_count * 5) + (student_questions_count * 5)`
* `session_points = clamp(base - deductions, 10, 100)`

### 4.2 Rolling Mastery Update (EMA)
For every tag in `attempt_tags` for that attempt:
* If new tag: `mastery_points = session_points`
* If existing tag: `mastery_points = 0.4 * session_points + 0.6 * previous_mastery_points`

### 4.3 "My Mirror" Classification
* **Strong Points:** Tags with `mastery_points >= 75` (and `attempts_count >= 2`).
* **Needs Focus (Weak Points):** Tags with `mastery_points < 55` (sorted lowest first), paired with an actionable recommendation (e.g., *"Practice 2 Sliding Window problems and state time complexity before confirming"*).

---

## 5. Chrome Web Store Readiness

1. **Public Onboarding ([ADR 0016](file:///Users/prime/Documents/Projects/nischay/docs/adr/0016-access-code-entered-once.md) update):** Default new `X-Nischay-Install` users to `2–3` free Sarvam-voice problems/day (falling back to browser speech thereafter), with an optional **Campus Access Code** input in the panel/popup.
2. **Privacy Policy (`/privacy`) & Deletion (`/api/user/data` `DELETE`):** Disclose pseudonymous install IDs, private skill tags, opt-in 30-day text transcripts, and zero raw audio storage.
3. **Extension Streaming TTS:** Upgrade `extension/src/content.ts` and `extension/src/background.ts` to stream TTS chunks so LeetCode voice latency matches the web demo.
4. **CWS Listing Assets:** Update `extension/manifest.json` metadata, capture 1280×800 screenshots, and submit single-purpose permission justifications (`storage`, `activeTab`, `scripting`).
