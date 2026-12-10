# The code decides when the Student leaves the Approach stage, from a checklist of Core Steps

Refines [ADR 0002](0002-gemini-one-call-per-step.md) and [ADR 0004](0004-never-generate-code.md). The understand prompt used to tell Gemini to fill small unstated details in itself, so a half-explained Approach was often completed by the model and restated on the first turn. The Student never had to close their own gaps, which is the point of the practice.

- **Every understand reply carries a checklist**: `steps: [{ step, said }]`, the Core Steps of a working Approach to this Problem. A Core Step is an idea the Approach gives a wrong answer without; `said` is true only when the Student stated it in their own words (a Hint they have not repeated does not count). The line telling the model to fill gaps in itself is gone.
- **The code decides, not the model.** `gate()` in [web/lib/coach.ts](../../web/lib/coach.ts) accepts a `restate` only when every step is said. Otherwise it replaces the reply with the fixed `gapFallback` line, as a Gap Question, or as a Hint once the two Gap Questions are spent. The model is asked for the right move too, so the fallback is rare; the gate is what makes the rule hold.
- **One spoken `message` per turn.** For a question or a Hint it is that question or Hint; for a restate it is the Restatement ending with the confirmation question. After a Hint the Student stays in the stage and says the step back; nothing is restated in that turn.
- **Loop guard.** The Session counts Hints for the whole Approach and sends `hints_given`. At two (`MAX_HINTS`), the prompt must restate on the Student's next turn whatever they say, filling in every unsaid step so the Restatement still gives correct output, and the gate lets that `restate` through. A stuck Student reaches the Restatement after at most two Gap Questions and two Hints.
- **Pseudocode only after Confirmation.** `pseudocode` and `interview` are filled only on a restate; Hints no longer write Pseudocode, since it would show the steps the gate wants the Student to say. The editor gets it only once the Student confirms.
- **Early voice respects the gate.** While the reply streams, each finished sentence of `message` is spoken before Gemini finishes. A `restate` whose checklist already shows an unsaid step (and fewer than two Hints) is not spoken early, because the gate will replace it.
- Still one Gemini call per turn: the checklist is part of the same reply, ordered `steps`, `move`, `message` so the code knows the move before the first sentence arrives.

## Considered options

- **Prompt only**: tell the model not to restate until the Approach is complete. Least work, but "done" stays a judgment hidden in the reply, and the old prompt showed the model completes Approaches on its own.
- **A second call to judge completeness**: more reliable in principle, but doubles cost and delays the voice (ADR 0002).
- **Checklist checked by code (chosen)**: visible in the reply, testable without a model, and the code owns the decision to move on.

## Consequences

- The checklist adds output tokens before `message`, so the first spoken word comes slightly later; `npm run latency` measures it. `gemini-3.5-flash-lite` reports no thinking tokens by default, so no thinking budget is set.
- If the model marks a step said when it wasn't, the gate cannot know. The prompt's definition of `said` carries that risk.
- The Session (web page and extension) must count Hints and send `hints_given`, and must recognise `move: "share_problem"` instead of the old English text.
