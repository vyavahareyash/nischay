---
status: superseded by ADR-0005
---

# Browser speech recognition, not Wispr Flow or a cloud STT

Voice input uses the browser's built-in speech recognition (`en-IN`) instead of sending audio to Wispr Flow, Gemini or an Indian STT provider. It needs no key, gives a live transcript while the Student speaks, and lets `docker compose up` work with no secrets, which the hackathon requires. Wispr Flow is used to build the product, not inside it.

## Consequences

- Works only in Chrome and Edge; audio is processed by Google's speech service.
- `en-IN` writes Hinglish as rough Roman-script English, so the Gemini prompt is told to expect misheard terms and interpret generously.
- If Hinglish accuracy proves too poor in testing, the fallback is recording audio and sending it to Gemini (which accepts audio), at the cost of losing the live transcript.
