# Speech-to-text: Sarvam vs Gemini

Which provider should transcribe the Student when only one key is available? First run 28 Nov 2026, on **synthetic** voices. Re-run it with real recordings before deciding (see [How to re-run](#how-to-re-run)).

## Result

| | Sarvam `saaras:v4` | Gemini `gemini-3.5-flash-lite` |
|---|---|---|
| Average word error rate (18 clips) | 7% | 6% |
| Kind of error | Spelling and joined words (`numbersathi`, `map-la`, `doonga`) | Wrong words (`varna` → "Woh na", `ek hi loop` → "ek heal up") |
| Marathi | Faithful | Swapped in Hindi words (`banavto` → "banaunga", `Mi` → "Main") |
| Time per clip | ~0.5 s | ~1.6 s |
| Free limit | ₹100 credit (~150 sessions) | 15 requests a minute; daily limit shown in AI Studio |

**Reading:** the error rates are a tie, but Sarvam's errors are harmless to the coach and Gemini's change words, and in Marathi they change the language. Gemini is clearly better than the browser fallback, so it's a good default for a Gemini-only setup. Sarvam stays the quality choice, especially beyond Hinglish.

Gemini also tends to tidy rather than transcribe: when a clip contained extra spoken words, Gemini dropped them.

## Voice (TTS), not compared

Gemini's free tier allows only **10 TTS requests a day** per project (`gemini-3.8-flash-lite-tts`), so voice can't be tested at volume. Two findings from the few calls made:

- With a style instruction in the prompt ("Say in a warm Indian English accent: …"), Gemini sometimes **read the instruction aloud**. The app now sends the plain text, so the accent is whatever the default voice gives.
- 10 a day means about 10 sessions that use "Suno". After that the app falls back to the browser voice.

## Method

- 9 lines from [VOICE_TEST.md](VOICE_TEST.md) (Hinglish, English, plus one Marathi and one Tamil line), each spoken by Sarvam's Bulbul voice, converted to webm/opus as the browser records it, plus a copy with pink background noise.
- Caveat: a Sarvam voice may favour Sarvam's recogniser, and synthetic speech is cleaner than a student on a laptop mic. Real recordings are what count.

## How to re-run

1. Record each line from the expected list in the script ([web/scripts/compare-stt.mts](../../web/scripts/compare-stt.mts), `LINES`) into one folder, named by its id: `B1.m4a`, `B5.m4a`, `M1.m4a`… Voice Memos or QuickTime works. Extra takes can be named `B1.laptop-mic.m4a`.
2. `cd web && npm run compare:stt -- /path/to/folder` (needs both keys in `.env`). Add `--synth` to also generate the synthetic clips.
3. Read `/path/to/folder/results.md`: the error rate per provider, then each transcript side by side.
