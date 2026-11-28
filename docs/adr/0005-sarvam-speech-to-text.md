# Sarvam for speech-to-text, browser recognition only as preview

Supersedes [ADR 0001](0001-browser-speech-recognition.md). Real Hinglish testing showed the browser's `en-IN` recognition mangles code-mixed speech, and Gemini only ever saw that broken text. Audio is now recorded in the browser and sent through our server to Sarvam `saaras:v4` in `translit` mode, which returns Roman-script Hinglish and accepts the Problem's terms as `keyterms`. We chose Sarvam over sending audio to Gemini because it is built for Indian code-mixed speech, supports 22 Indian languages, and keeps Gemini's free-tier quota for coaching.

## Consequences

- Browser recognition still runs during speech as a live preview, and is the fallback transcript when `SARVAM_API_KEY` is unset or Sarvam fails, so the app still starts with no keys.
- Sarvam's sync API takes at most 30 s of audio, so recording stops at 28 s.
- Sarvam rejects MIME parameters (`audio/webm;codecs=opus`), so the route sends the bare type.
- Paid dependency: ₹30 per audio hour, billed per second (≈ ₹0.13 per 15 s Approach).
