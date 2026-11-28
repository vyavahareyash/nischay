# Nischay

Voice-first coding coach for Indian engineering students, as a **Chrome extension on LeetCode**. Explain your approach to a problem out loud in Hinglish or another Indian language mixed with English (Tamil, Telugu, Kannada, Marathi, Bengali); Nischay restates it, writes your logic as pseudocode in LeetCode's editor, shows how to say it in interview English, then scores you when you say it back in English.

Built for Build for Bharat (Wispr Flow × Scaler), theme: **Inclusive education**.

## Run

```bash
cp .env.example .env   # optional: add Gemini + Sarvam keys
docker compose up --build
```

This starts a standalone demo at http://localhost:3000 (Two Sum, same coaching flow). Use **Chrome or Edge** and allow the microphone.
Without keys the app still starts and shows its main screen; coaching shows "GEMINI_API_KEY not set".

### Chrome extension

The extension needs no server: it calls Gemini and Sarvam directly with your own keys ([why](docs/adr/0008-extension-uses-the-users-own-keys.md)).

1. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, pick the [extension/](extension/) folder.
2. The settings page opens. Paste your Gemini API key (required; enough on its own) and Sarvam key (optional, for Indian-language speech). To reopen it, click the Nischay icon in the toolbar.
3. Open any problem on https://leetcode.com/problems/, e.g. Two Sum. The **Nischay** panel appears bottom-right.

After editing [extension/src/](extension/src/) or the shared code in [web/lib/](web/lib/), run `cd web && npm run build:extension` and reload the extension.

## Use

1. Hold the mic button (or Space) and explain how you'd solve Two Sum, in any Hindi/English mix.
2. Nischay restates it ("Maine yeh samjha"). Say or tap **Haan** to confirm, or say what to fix. If your logic has a gap, it asks one question instead.
3. Your approach appears as pseudocode comments in the editor, and the interview-English version is read aloud.
4. Say it back in English and get a score out of 5 with one strength and one thing to improve.

## Environment

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Gemini API key (free tier works) |
| `GEMINI_MODEL` | Model name, default `gemini-3.5-flash-lite` |
| `SARVAM_API_KEY` | Sarvam key: speech-to-text and voice built for Indian languages (optional; without it Gemini does both, [ADR 0009](docs/adr/0009-gemini-voice-without-sarvam.md)) |

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the pieces fit, session flow, API contract
- [GLOSSARY.md](GLOSSARY.md): the domain language (Approach, Restatement, Model Explanation…)
- [docs/COSTS.md](docs/COSTS.md): what each session costs in speech-to-text and text-to-speech
- [docs/adr/](docs/adr/): why it's built this way
- [docs/testing/VOICE_TEST.md](docs/testing/VOICE_TEST.md): lines to read aloud to test with your real voice
- [docs/testing/STT_COMPARISON.md](docs/testing/STT_COMPARISON.md): Sarvam vs Gemini speech-to-text, and how to re-run it (`npm run compare:stt`)
- [docs/round-1/](docs/round-1/): Round 1 submissions (idea, builder prompt, impact)
- [docs/research/](docs/research/): background research on the problem

## Dev

```bash
cp .env.example .env   # once, then add your key
cd web && npm install
npm run dev            # reads the repo-root .env
```

## Test

```bash
cd web && npx playwright install chromium   # once
npm test
```

End-to-end tests in [web/tests/](web/tests/) run in Chromium with a fake microphone and mocked APIs, so they need no keys and no real voice. They cover the web app (no-key screen, full flow, Gap Question, Correction, Sarvam transcript, voice caching) and the extension on a stand-in LeetCode page (real LeetCode blocks automated browsers). Real Hinglish speech, real LeetCode, and Gemini output need a manual run: [docs/testing/VOICE_TEST.md](docs/testing/VOICE_TEST.md).
