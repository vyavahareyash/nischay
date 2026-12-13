# Development

## Run

```bash
cp .env.example .env   # optional: add Gemini + Sarvam keys
docker compose up --build
```

This starts a standalone demo at http://localhost:3000: a landing page linking to coding practice on Two Sum (`/coding`, the same coaching flow as the extension) and the Project interview (`/interview`). Use **Chrome or Edge** and allow the microphone. Without keys the app still starts and shows its main screen; coaching shows "GEMINI_API_KEY not set".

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

The extension takes no keys: its background worker relays the panel's calls to our hosted API at `https://nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com`, sending a random install ID as `X-Nischay-Install` ([ADR 0011](adr/0011-hosted-backend-with-our-keys.md)). The domain is set in three places: `--define:API_BASE` in the `build:extension` script in [web/package.json](../web/package.json), `host_permissions` in [extension/manifest.json](../extension/manifest.json), and `API` in [web/tests/extension.spec.ts](../web/tests/extension.spec.ts), which mocks it so the tests need neither the deployment nor keys. After editing [extension/src/](../extension/src/) or the shared code in [web/lib/](../web/lib/), run `cd web && npm run build:extension` and reload the extension in `chrome://extensions`.

## Deploy

The API runs as one container (the [web/Dockerfile](../web/Dockerfile) image) on the AWS Lightsail container service `nischay` in `ap-southeast-2` (Micro, 1 node, ≈ $10/month from AWS credits). How it was set up, and why, is in the [migration plan](superpowers/plans/2026-12-12-vercel-to-aws-lightsail.md).

- **Deploys are automatic.** Every merge to `main` that changes `web/**` runs [.github/workflows/deploy.yml](../.github/workflows/deploy.yml): it builds the image, pushes it, and deploys a copy of the live deployment with only the image swapped. It can also be started by hand from the Actions tab. If a deployment fails, the previous image keeps serving.
- **Env vars and keys live only in the Lightsail deployment**, never in git or GitHub: `GEMINI_API_KEY`, `GEMINI_MODEL`, `SARVAM_API_KEY`, the `LLM_*` settings, `RATE_LIMIT=on` and `ACCESS_CODES`. To change one, create a new deployment in the Lightsail console (Containers → nischay → Deployments → Modify) with everything else unchanged. Later deploys from GitHub copy it.
- **Rate limit and Access Code:** with `RATE_LIMIT=on`, every route counts requests in process (30 per 60 s per `<install ID>:<IP>`, `429` over it), then checks the Access Code (`401`) ([web/lib/rateLimit.ts](../web/lib/rateLimit.ts), [ADR 0016](adr/0016-access-code-entered-once.md)). Counts are per process, which is exact while the service runs one node. To rotate codes, deploy `ACCESS_CODES=new,old`, hand out the new one, then deploy `new` alone.
- **Spending limits** are set in Google AI Studio and the Sarvam dashboard. The AWS budget alert is $12/month.
- **Check:** `curl https://nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com/api/coach` returns `{"keySet":true}`. The deployed web app, including the Project interview at `/interview`, is served from the same URL.

**Reading the cost** ([ADR 0013](adr/0013-session-cost-tracking.md)): in the Lightsail console (Containers → nischay → Logs), or with `aws lightsail get-container-log --region ap-southeast-2 --service-name nischay --container-name web --filter-pattern cost`, filter `"cost"`, then the install ID **and** the time window of the measured run (the extension's ID covers every session on that install; the web demo keeps one per browser in `localStorage`), and add up `inr`. A Project interview round is one install ID over about 7 minutes and about 65 lines (`coach` also carries the `ask` and `answer` steps). Measured runs are in [COSTS.md](COSTS.md). Total spend is in the AI Studio and Sarvam dashboards.

If the service URL ever changes (for example, a custom domain), change it in the three places listed under [Extension](#extension), run `npm run build:extension` and commit.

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

End-to-end tests in [web/tests/](../web/tests/) run in Chromium with a fake microphone and mocked APIs, so they need no keys and no real voice. They cover the web app (no-key screen, full flow, Gap Question, Correction, Sarvam transcript, voice caching, Hands-free: silence ending the turn, every reply spoken in the right language, and the mic closed while Nischay speaks) and the extension on stand-in LeetCode and CodeChef pages (real sites block automated browsers). `interview.spec.ts` covers the Project interview: the server's interview steps and validation, the report maths, saved Projects in a plain-object `Storage` stand-in, and the `/interview` page end to end with every coach step mocked. `landing.spec.ts` checks the landing page links. `cost.spec.ts` is a plain unit test of the prices, with no page. Real speech, real LeetCode, and Gemini output need a manual run: [testing/VOICE_TEST.md](testing/VOICE_TEST.md).

Static checks, which CI also runs:

```bash
npm run typecheck   # web app, shared code and extension sources
npm run lint        # ESLint, Next.js recommended config
```

## CI

[.github/workflows/ci.yml](../.github/workflows/ci.yml) runs on every pull request and every push to `main`: typecheck, lint, a check that the committed extension bundle matches a fresh `npm run build:extension`, and `npm test` (no API keys). In CI the tests run against a production build (`next build` + `next start`, not `next dev`), a failed test gets up to 2 retries, and the Hands-free audio tests tagged `@timing` are skipped: they depend on millisecond timing that a busy shared runner breaks at random. Run them locally with `npm test` (all tests) or `npx playwright test --grep @timing` before merging a change to Hands-free or the mic. The browser download is cached per Playwright version. Any red step blocks the merge. When tests fail, the Playwright report is uploaded as the `playwright-report` artifact. If the bundle check fails, run `cd web && npm run build:extension` and commit the result.

## Pre-commit hook

[.githooks/pre-commit](../.githooks/pre-commit) runs the fast CI checks before each commit: typecheck and lint, and, when the commit touches [extension/src/](../extension/src/) or [web/lib/](../web/lib/), `npm run build:extension` with the fresh bundle staged into the same commit. It does not run `npm test` (about 3 minutes and a browser): that stays in CI, except the `@timing` tests, which run only locally. A commit that touches only docs skips every check.

`npm install` in `web/` turns it on (the `prepare` script sets `core.hooksPath` to `.githooks`). In a real emergency, skip it once with `git commit --no-verify`; CI still runs the same checks.

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md): how the pieces fit, session flow, API contract
- [GLOSSARY.md](../GLOSSARY.md): the domain language (Approach, Restatement, Model Explanation…)
- [COSTS.md](COSTS.md): what a coding Problem and a Project interview round cost, estimated and measured
- [Project interview design](superpowers/specs/2026-12-13-project-interview-design.md): why the interview reuses the coaching session
- [adr/](adr/): why it's built this way
- [testing/VOICE_TEST.md](testing/VOICE_TEST.md): lines to read aloud to test with your real voice
- [testing/STT_COMPARISON.md](testing/STT_COMPARISON.md): Sarvam vs Gemini speech-to-text, and how to re-run it (`npm run compare:stt`)
- [research/](research/): background research on the problem
