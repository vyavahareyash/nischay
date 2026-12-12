# Live voice is a hands-free pipeline, not Gemini Live

Refines [ADR 0005](0005-sarvam-speech-to-text.md) and [ADR 0002](0002-gemini-one-call-per-step.md). The mentors asked for a Gemini Live-style conversation: no holding the mic, no reading replies. We compared Gemini Live with keeping our pipeline (Sarvam speech-to-text → Gemini text → Sarvam voice) and making it hands-free ([research](../research/final-round-architecture.md)). Per minute, the two cost about the same, so cost did not decide it.

We keep the pipeline because:

- **Indian languages.** Sarvam is built for code-mixed speech; our own test showed Gemini replacing words and turning Marathi into Hindi ([STT_COMPARISON.md](../testing/STT_COMPARISON.md)). No source reports Gemini Live's quality on Hinglish.
- **The coaching flow stays exact.** The phase machine, the cap of two Gap Questions, Pseudocode written only after Confirmation, and scoring all depend on one structured JSON reply per step. In Gemini Live they would become tool calls inside a free-running audio conversation.
- **Control.** We choose the voice (200+ Bulbul voices), can swap any single provider, and the cost per session is predictable.
- **Time.** About 1 day to build, versus 3+ days for Live with the final on Dec 13.

We give up roughly 1 s of response time compared with Live.

We also ruled out **Sarvam Voice Agents**, Sarvam's hosted live product. It is the same three-step pipeline, run by Sarvam with its own fixed model. It costs ₹3.50 per connected minute, about ₹210 for 10 problems against about ₹45 for ours. Our coaching flow would have to be rebuilt on that model.

## How hands-free works

1. **Listening.** In hands-free mode the mic stays open. The existing loudness meter detects speech starting, and treats 1.2 s of quiet as the end of the turn. Students pause mid-thought, so the window is deliberately long.
2. **Acknowledgement.** When the turn ends, a short tone confirms the student was heard. The clip goes to `/api/transcribe` as today; silence is never sent.
3. **Reply.** The coach's reply goes on a card and is spoken automatically in the student's Language Mix. Each text is fetched once and cached for the session. Since #28 the first spoken text streams ahead of the rest of the reply, so the voice starts before the card appears. It is still one Gemini call per step (ADR 0002).
4. **Next turn.** When the voice finishes, listening resumes.

Hold-to-talk (Space or the mic button) stays as the alternative mode.

**Stage 2, only if the latency test passes:** stream the mic to Sarvam's real-time speech-to-text through a WebSocket route. Sarvam then decides when the turn ends and supplies live captions. The key stays on the server because Sarvam has no short-lived browser tokens.

## Consequences

- Every Nischay reply is now spoken, so voice becomes most of the cost ([ADR 0013](0013-session-cost-tracking.md), [COSTS.md](../COSTS.md)).
- Speaking Hinglish in Roman script is new. If Bulbul reads it badly, hands-free speaks only the English lines (Model Explanation, score feedback) and shows the rest on screen.
- Loudness-based turn detection is crude next to background noise. The demo uses earphones, and hold-to-talk is one click away.

- **Update, 10 Dec 2026:** the voice is now streamed (`/api/speak` with `{ stream: true }`) and Hands-free starts transcribing early at 0.6 s of quiet; see the [voice-first spec](../superpowers/specs/2026-12-10-voice-first-coach-design.md) §6 and [LATENCY.md](../testing/LATENCY.md).
- **Update, 12 Dec 2026:** the Student interrupts Nischay with one tap on the mic button, which stops the voice and listens at once; a separate Pause button stops the loop. Voice barge-in (talking over the voice) stays out: the mic is closed while Nischay speaks, because loudness detection can't tell the Student from the speakers, a fan or a roommate.
