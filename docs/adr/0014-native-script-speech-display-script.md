# Speech and transcripts are native script; Roman letters are a display choice made after the voice

Supersedes the Roman-script part of [ADR 0010](0010-coach-replies-in-the-language-mix.md): the coach no longer writes Roman script. Refines [ADR 0002](0002-gemini-one-call-per-step.md).

Roman-script replies were awkward to speak: text-to-speech and the speech recognizer both work best on a language's own script, and English words mixed into Roman text were ambiguous. Students still like to read Roman letters.

Decision:

- **Native script everywhere the machines read.** Gemini writes every Language Mix reply in the language's own script, English words (technical terms especially) in Latin letters. Text-to-speech receives that text. Speech-to-text returns native script too (Sarvam `codemix`), so the transcript Gemini reads is native. English is its own Language Mix and has no Script choice.
- **Script is a setting**: Native (default) or Roman, sent as `script` to `/api/coach` and `/api/transcribe`.
- **Roman is display only, and never on the voice path.** For Roman and a non-English language, `/api/transcribe` returns the native transcript at once. `/api/coach` converts the reply `message` and the Student's line (`heard`) in parallel after the last `{ speak }` line went out, and the final line carries `display` and `heard_display`. The Session shows the Student's line native first, swaps in `heard_display` when it arrives, shows `display` for the reply and speaks the native text. The fixed lines (`gapFallback`, `shareProblem`) take `display` from the committed Roman sets, with no conversion. Score replies are English and get none.
- **Gemini does the conversion, with validation.** The spec chose Sarvam's `/transliterate` first, Gemini as fallback. Sarvam's output was unusable in testing: Tamil drifted into other words, and Marathi looped. So Sarvam is not used for this. `voice.transliterate` asks Gemini, splits long text at sentence ends into pieces of at most 1000 characters, and accepts the result only if it is Latin letters, of a plausible length, with no runaway repeats (`validRoman`).
- **Failure is quiet.** Any failure, a wait over 2.5 s, or text over 2000 characters omits the display text; the card shows the native text, with no error.
- **Cost** of the conversion is logged server-side with route `transliterate` (ADR 0013), never sent to the client.

## Consequences

- Up to two extra Gemini calls per Roman turn (the Student's line and the reply), in parallel with the coach call and after the voice has started; none for the fixed lines. A conversion longer than 2.5 s holds the final line, and so the next Hands-free listen, for that long at most.
- Roman text is a machine rewrite and can be imperfect; the native text is what is spoken and what Gemini sees on later turns.
- A Roman student's own line shows native for a moment and turns Roman with the final line; the reply card appears with the final line, with native text if the conversion is slow or fails.
