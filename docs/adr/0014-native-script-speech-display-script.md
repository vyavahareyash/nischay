# Speech and transcripts are native script; Roman letters are a display choice made after the voice

Supersedes the Roman-script part of [ADR 0010](0010-coach-replies-in-the-language-mix.md): the coach no longer writes Roman script. Refines [ADR 0002](0002-gemini-one-call-per-step.md).

Roman-script replies were awkward to speak: text-to-speech and the speech recognizer both work best on a language's own script, and English words mixed into Roman text were ambiguous. Students still like to read Roman letters.

Decision:

- **Native script everywhere the machines read.** Gemini writes every Language Mix reply in the language's own script, English words (technical terms especially) in Latin letters. Text-to-speech receives that text. Speech-to-text returns native script too (Sarvam `codemix`), so the transcript Gemini reads is native. English is its own Language Mix and has no Script choice.
- **Script is a setting**: Native (default) or Roman, sent as `script` to `/api/coach` and `/api/transcribe`.
- **Roman is display only, and never on the voice path.** For Roman and a non-English language, the route converts `message` (coach) or `transcript` (transcribe) after the reply is known and, for the coach, after the last `{ speak }` line went out. The reply carries `display` beside the native text; the Session shows `display` and speaks the native text. Score replies are English and get none.
- **Gemini does the conversion, with validation.** The spec chose Sarvam's `/transliterate` first, Gemini as fallback. Sarvam's output was unusable in testing: Tamil drifted into other words, and Marathi looped. So Sarvam is not used for this. `voice.transliterate` asks Gemini, splits long text at sentence ends into pieces of at most 1000 characters, and accepts the result only if it is Latin letters, of a plausible length, with no runaway repeats (`validRoman`).
- **Failure is quiet.** Any failure, or text over 2000 characters, omits `display`; the card shows the native text, with no error and no delay to the voice.
- **Cost** of the conversion is logged server-side with route `transliterate` (ADR 0013), never sent to the client.

## Consequences

- At most one extra Gemini call per Roman turn, after the voice has started.
- Roman text is a machine rewrite and can be imperfect; the native text is what is spoken and what Gemini sees on later turns.
- A Roman student's reply card appears with native text first if the conversion is slow or fails.
