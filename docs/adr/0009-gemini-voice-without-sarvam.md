# Gemini transcribes and speaks when Sarvam can't

Refines [ADR 0005](0005-sarvam-speech-to-text.md) and [ADR 0008](0008-extension-uses-the-users-own-keys.md). Two keys are a lot to ask of a student installing the extension, and without Sarvam they got the browser's recognition, which mangles Hinglish. A Gemini key (free) can now do all three jobs: coach, transcribe, speak.

Provider rule, in one place ([web/lib/voice.ts](../../web/lib/voice.ts)) used by the web routes and the extension worker: **Sarvam first; Gemini when there is no Sarvam key or Sarvam fails (402 out of credit, outage, not bad input); the browser when both fail.** Both providers live side by side ([web/lib/sarvam.ts](../../web/lib/sarvam.ts), [web/lib/geminiVoice.ts](../../web/lib/geminiVoice.ts)) with the same signatures, so we can compare quality and keep whichever wins.

- **STT:** the recorded webm/opus clip goes to the coaching model (`GEMINI_MODEL`, default `gemini-3.5-flash-lite`) with a prompt asking for a word-for-word, Roman-script transcript and the DSA terms as hints. ~2 s per clip in a first test.
- **TTS:** `gemini-3.8-flash-lite-tts` on the `v1beta` API (TTS models aren't on `v1`, the SDK's default), voice `Kore`, plain text only: a style instruction in the prompt was sometimes read aloud. Returns WAV. ~4 s for a Model Explanation; `gemini-3.8-flash-tts` took ~8.5 s.
- **Quality, first run** ([STT_COMPARISON.md](../testing/STT_COMPARISON.md)): same error rate as Sarvam, but Gemini's errors change words (and swap Hindi into Marathi) where Sarvam's are only spelling. Sarvam stays the quality choice.

## Consequences

- One free key is enough for the full experience. Sarvam stays the better choice for code-mixed speech in Tamil, Telugu, Kannada, Marathi and Bengali until a side-by-side test says otherwise ([VOICE_TEST.md](../testing/VOICE_TEST.md)).
- Every utterance is now a Gemini request too: ~9 requests per session instead of ~3. The free tier allows 15 Flash-Lite requests a minute and only **10 TTS requests a day** per project; after that, voice falls back to the browser. Fine for one student's key; a shared server key will run out.
- Gemini returns no detected language, so `language` is `null` in its transcribe reply.
