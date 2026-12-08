# Development

## Run

```bash
cp .env.example .env   # optional: add Gemini + Sarvam keys
docker compose up --build
```

This starts a standalone demo at http://localhost:3000 (Two Sum, same coaching flow). Use **Chrome or Edge** and allow the microphone. Without keys the app still starts and shows its main screen; coaching shows "GEMINI_API_KEY not set".

Without Docker:

```bash
cp .env.example .env   # once, then add your key
cd web && npm install
npm run dev            # reads the repo-root .env
```

## Environment

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Gemini API key (free tier works) |
| `GEMINI_MODEL` | Model name, default `gemini-3.5-flash-lite` |
| `SARVAM_API_KEY` | Sarvam key: speech-to-text and voice built for Indian languages (optional; without it Gemini does both, [ADR 0009](adr/0009-gemini-voice-without-sarvam.md)) |

## Extension

The extension needs no server: it calls Gemini and Sarvam directly with the user's own keys ([ADR 0008](adr/0008-extension-uses-the-users-own-keys.md)). After editing [extension/src/](../extension/src/) or the shared code in [web/lib/](../web/lib/), run `cd web && npm run build:extension` and reload the extension in `chrome://extensions`.

## Brand assets

The extension icons, the web favicon, and the README's banner, buttons, step cards and section dividers all come from one script, built around the language dial:

```bash
cd web && npm run brand
```

It fetches font subsets from Google Fonts and embeds them in the SVGs, since GitHub shows README images without web fonts. The social preview it writes to `.github/social-preview.png` is uploaded by hand under the repo's **Settings › General › Social preview**.

## Test

```bash
cd web && npx playwright install chromium   # once
npm test
```

End-to-end tests in [web/tests/](../web/tests/) run in Chromium with a fake microphone and mocked APIs, so they need no keys and no real voice. They cover the web app (no-key screen, full flow, Gap Question, Correction, Sarvam transcript, voice caching) and the extension on stand-in LeetCode and CodeChef pages (real sites block automated browsers). Real speech, real LeetCode, and Gemini output need a manual run: [testing/VOICE_TEST.md](testing/VOICE_TEST.md).

Static checks, which CI also runs:

```bash
npm run typecheck   # web app, shared code and extension sources
npm run lint        # ESLint, Next.js recommended config
```

## CI

[.github/workflows/ci.yml](../.github/workflows/ci.yml) runs on every pull request and every push to `main`: typecheck, lint, a check that the committed extension bundle matches a fresh `npm run build:extension`, and `npm test` (no API keys). Any red step blocks the merge. When tests fail, the Playwright report is uploaded as the `playwright-report` artifact. If the bundle check fails, run `cd web && npm run build:extension` and commit the result.

## Pre-commit hook

[.githooks/pre-commit](../.githooks/pre-commit) runs the fast CI checks before each commit: typecheck and lint, and, when the commit touches [extension/src/](../extension/src/) or [web/lib/](../web/lib/), `npm run build:extension` with the fresh bundle staged into the same commit. It does not run `npm test` (about 2 minutes and a browser): that stays in CI. A commit that touches only docs skips every check.

`npm install` in `web/` turns it on (the `prepare` script sets `core.hooksPath` to `.githooks`). In a real emergency, skip it once with `git commit --no-verify`; CI still runs the same checks.

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md): how the pieces fit, session flow, API contract
- [GLOSSARY.md](../GLOSSARY.md): the domain language (Approach, Restatement, Model Explanation…)
- [COSTS.md](COSTS.md): what each session costs in speech-to-text and text-to-speech
- [adr/](adr/): why it's built this way
- [testing/VOICE_TEST.md](testing/VOICE_TEST.md): lines to read aloud to test with your real voice
- [testing/STT_COMPARISON.md](testing/STT_COMPARISON.md): Sarvam vs Gemini speech-to-text, and how to re-run it (`npm run compare:stt`)
- [research/](research/): background research on the problem
