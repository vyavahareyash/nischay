# Nischay

A voice-first coach that lets Indian engineering students reason about a coding problem out loud in their own language mix, then rehearse explaining it in interview English.

## People

**Student**:
The person practising. Thinks in an Indian language mixed with English; usually knows the logic but struggles to explain it in English.
_Avoid_: User, candidate, learner

**Nischay**:
The coach the Student talks to. Speaks like a friendly college senior, never a teacher.
_Avoid_: Bot, assistant, AI, copilot

## The practice session

**Problem**:
A single coding question the Student is practising (for example Two Sum).
_Avoid_: Question, challenge, exercise

**Language Mix**:
The blend of an Indian language and English the Student speaks in, such as Hinglish or Tamil + English. The Student picks it; Nischay replies in it; Pseudocode and the Model Explanation are always English.
_Avoid_: Vernacular, dialect, native language

**Approach**:
The Student's own spoken account of how they would solve the Problem, in their Language Mix, including any later Follow-ups and Corrections.
_Avoid_: Explanation, solution, logic, answer

**Restatement**:
Nischay's one-line summary of the Approach, in the Student's Language Mix, shown so the Student can confirm it was understood ("Maine yeh samjha").
_Avoid_: Summary, paraphrase

**Gap Question**:
A single question Nischay asks instead of a Restatement when the Approach would give a wrong answer or lacks a core step. It points at the gap without giving the answer, and never repeats an earlier question. Small unstated details are not gaps.
_Avoid_: Socratic question, correction

**Hint**:
A plain-words statement of the missing idea, given when the Student is stuck ("pata nahi", "hint do") or the Gap Questions run out. Followed straight by a Restatement. Never code.
_Avoid_: Solution, answer, clue

**Follow-up**:
The Student's spoken reply to a Gap Question. It becomes part of the Approach.

**Correction**:
What the Student says after rejecting a Restatement, naming the part Nischay got wrong. It becomes part of the Approach.
_Avoid_: Fix, edit

**Confirmation**:
The Student accepting a Restatement ("haan"). Nothing is written to the editor before it.

**Pseudocode**:
Numbered English steps of the confirmed Approach, placed in the editor as comments. Never runnable code.
_Avoid_: Code, solution, outline

**Model Explanation**:
Two to three sentences of interview English describing the confirmed Approach, including time and space complexity ("Interview mein aise bolo").
_Avoid_: Interview answer, reference, script

**Attempt**:
The Student saying the Approach back in English after hearing the Model Explanation. A Student can make several Attempts.
_Avoid_: Repeat, retry, rehearsal

**Explanation Score**:
A 0–5 rating of one Attempt: covers every step, names complexity, uses connecting words. Accent and small grammar slips never count against it.
_Avoid_: Score, grade, rating

**Stage**:
One of the three steps shown at the top: Approach (explain, Gap Questions, Restatement), Interview English (Attempts), Code (the Student writes code from the Pseudocode).

**Hands-free**:
The voice mode where the Student just talks: Nischay notices when they stop, replies aloud, then listens again. The alternative is hold-to-talk.
_Avoid_: Live mode, conversation mode

**Session Cost**:
What one practice session has cost us in rupees (speech-to-text, voice and coaching calls). The server logs it; it is never shown to the Student.
_Avoid_: Bill, usage, spend

## Relationships

- A **Problem** has one **Approach** per session; **Follow-ups** and **Corrections** extend it.
- An **Approach** gets at most two **Gap Questions**; after that, or as soon as the Student is stuck, a **Hint**.
- A **Hint** is always followed by a **Restatement**; a **Gap Question** never is (it waits for a **Follow-up**).
- A **Confirmation** of a **Restatement** produces the **Pseudocode** and the **Model Explanation**.
- Each **Attempt** is scored against the **Model Explanation** and gets one **Explanation Score**. Saying something that isn't an Attempt ("okay", "what next?") is not scored.
- A score of 4 or more, or a third scored **Attempt**, moves the session to the Code **Stage**.
