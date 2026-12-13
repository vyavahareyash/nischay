# Nischay

A voice-first coach that lets Indian engineering students reason about a coding problem out loud in their own language mix, then rehearse explaining it in interview English.

## People

**Student**:
The person practising. Thinks in an Indian language mixed with English; usually knows the logic but struggles to explain it in English.
_Avoid_: User, candidate, learner

**Nischay**:
The coach the Student talks to. Speaks like a friendly college senior, never a teacher.
_Avoid_: Bot, assistant, AI, copilot

**Access Code**:
The code a Student is given to use Nischay, typed in once and remembered. Later, a subscription will attach to it.
_Avoid_: API key, password, licence key, token

## The practice session

**Problem**:
A single coding question the Student is practising (for example Two Sum).
_Avoid_: Question, challenge, exercise

**Language Mix**:
The blend of an Indian language and English the Student speaks in, such as Hinglish or Tamil + English. The Student picks it; Nischay replies in it; Pseudocode and the Model Explanation are always English.
_Avoid_: Vernacular, dialect, native language

**Script**:
Which letters the Student reads their Language Mix in: Native (the language's own script, the default) or Roman (Latin letters). A display choice only: speech and transcripts are always native script, and English has no Script choice.
_Avoid_: Alphabet, transliteration mode

**Approach**:
The Student's own spoken account of how they would solve the Problem, in their Language Mix, including any later Follow-ups and Corrections.
_Avoid_: Explanation, solution, logic, answer

**Restatement**:
Nischay's one-line summary of the Approach, in the Student's Language Mix, shown so the Student can confirm it was understood ("Maine yeh samjha").
_Avoid_: Summary, paraphrase

**Gap Question**:
A single question Nischay asks instead of a Restatement while a Core Step is unsaid. It points at the first unsaid Core Step without giving the answer, and never repeats an earlier question.
_Avoid_: Socratic question, correction

**Core Step**:
An idea the Approach gives a wrong answer without, such as checking the map for the complement before inserting. Each understand reply lists the Core Steps and marks each one said only when the Student stated it in their own words; a Core Step Nischay said in a Hint is not said until the Student says it back. Naming, and details that don't change the result, are not Core Steps.
_Avoid_: Gap, requirement, checkpoint

**Hint**:
A plain-words statement of the idea behind the first unsaid Core Step, given when the Student is stuck ("pata nahi", "hint do") or the Gap Questions run out. The Student then says the step back; nothing is restated in the same turn, and no Pseudocode is written. Never code.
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

## The project interview

**Project**:
Something the Student built, described by them in their Language Mix. Replaces the Problem in an interview session.
_Avoid_: Portfolio item

**Role**:
The job the Student is practising for (SDE, Frontend, Backend, Data/ML, or free text).

**Interviewer**:
The character asking Depth questions: Friendly HR, Technical lead, or Tough. Changes tone and how hard the questions push, never the Language Mix bridge.
_Avoid_: Persona (taken by the coach)

**Pitch**:
The Restatement of a Project, shaped as problem, what I built, my part, result.

**Interview Report**:
The end-of-session score report: the Pitch, each Depth question with its scores, and Story, Language and Depth scores with an Overall.

## Relationships

- A **Problem** has one **Approach** per session; **Follow-ups** and **Corrections** extend it.
- An **Approach** gets at most two **Gap Questions**; after that, or as soon as the Student is stuck, a **Hint**.
- A **Restatement** comes only once every **Core Step** is said, or after two **Hints** (then Nischay fills in the unsaid Core Steps, so a stuck Student is never looped).
- After a **Hint** or a **Gap Question**, Nischay waits for the Student to speak again; neither is followed by a **Restatement** in the same turn.
- A **Confirmation** of a **Restatement** produces the **Pseudocode** and the **Model Explanation**.
- Each **Attempt** is scored against the **Model Explanation** and gets one **Explanation Score**. Saying something that isn't an Attempt ("okay", "what next?") is not scored.
- A score of 4 or more, or a third scored **Attempt**, moves the session to the Code **Stage**.

## Business plan abbreviations

**TAM** (Total Addressable Market):
Everyone worldwide who could need Nischay: English-as-a-second-language engineers and students preparing for coding interviews.

**SAM** (Serviceable Available Market):
The part of the TAM Nischay can reach today: Indian engineering graduates, pre-final-year students and junior developers switching jobs.

**SOM** (Serviceable Obtainable Market):
The part of the SAM Nischay can realistically win in its first two years: placement-season students at Tier-2 and Tier-3 colleges and self-taught LeetCode/GFG learners.

**DSA** (Data Structures & Algorithms):
The kind of coding-interview Problem the Student practises.

**ESL** (English as a Second Language):
Describes an engineer whose first language isn't English; this is Nischay's audience outside India.

**AICTE** (All India Council for Technical Education):
India's regulator of technical education and the source of the yearly engineering-graduate counts.

**TPO** (Training & Placement Officer):
The college staff member who runs campus placements and buys Nischay Campus licences.
_Avoid_: Placement cell, college admin

**B2C / B2B2C**:
Selling to the Student directly (Nischay Pro), or selling to a college that gives access to its Students (Nischay Campus).

**PLG** (Product-Led Growth):
Growth that comes from the free product itself turning free Students into Pro subscribers, rather than from a sales team.

**GTM** (Go-To-Market):
The plan for reaching and winning customers: SEO guides, regional creators, campus ambassadors and TPO sales.

**SaaS** (Software as a Service):
Software sold as a subscription instead of a one-off purchase.

**MAU** (Monthly Active Users):
The number of distinct Students who practise at least once in a month.

**ARPU** (Average Revenue Per User):
Average revenue per paying Student per month.

**ARR** (Annual Recurring Revenue):
Yearly revenue from subscriptions and licences that renew.

**COGS** (Cost of Goods Sold):
The variable cost of serving practice sessions: speech-to-text, voice and coaching calls. It is the sum of Session Costs.
_Avoid_: Running cost, API bill

**PAYG** (Pay As You Go):
Paying providers per use rather than in committed volume.

**STT / TTS** (Speech-to-Text / Text-to-Speech):
Turning the Student's voice into text, and turning Nischay's replies into voice.
