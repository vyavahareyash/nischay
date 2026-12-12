# Vercel → AWS Lightsail Migration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Tasks marked **(manual)** are done by a person in the AWS console or a terminal with AWS credentials; an agent prepares the commands and waits.

> **Status (12 Dec 2026):** Tasks 1–5 are done. The API runs on Lightsail (deployed from GitHub on merge to `main`, with `RATE_LIMIT=on` and `ACCESS_CODES` set), and the extension calls it (PRs #87, #89–#92, #95 and #96). Still open: teammates reload the extension, and Task 6 Steps 1, 2 and 4 (pause, then delete the Vercel project). The repo no longer depends on Vercel (#98).

**Goal:** Serve the Nischay web app and its API from AWS (Lightsail container service, Sydney) instead of Vercel, paid from the $100 new-account credits, with the same rate limit and the local extension build pointing at it.

**Architecture:** The existing `web/Dockerfile` (Next.js `output: "standalone"`) runs unchanged as one Lightsail container (Micro, 1 node) behind Lightsail's built-in HTTPS endpoint. The Vercel firewall rate limit is replaced by an in-process fixed-window counter, which is correct because there is exactly one long-running process. No database, no other AWS services.

**Tech Stack:** Next.js 15 standalone, Docker, AWS CLI v2 + `lightsailctl` plugin, Playwright tests, esbuild for the extension, GitHub Actions (optional deploy job).

**Spec:** this plan carries its own decisions (chat of 12 Dec 2026, no separate spec). Background: ADR 0003 (no persistence), ADR 0011 (hosted backend, rate limit), `docs/COSTS.md`.

## Global Constraints

- Region `ap-southeast-2` (Sydney): the AWS project is on the new AWS experience, which allows only its assigned Region (Mumbai, closer to Vercel's `bom1`, isn't possible). Expect ~100–150 ms more per request from India than today.
- Every `aws` command runs as the CLI profile `nischay` (`export AWS_PROFILE=nischay` once per terminal). The `default` profile is a different account (963627011076) and must never receive Nischay resources.
- Lightsail container service `nischay`, power `micro` (0.25 vCPU, 1 GB), scale `1`. ≈ $10/month, 500 GB transfer included, overage $0.09/GB.
- AWS project stays on the **Free plan** (decided 12 Dec 2026): $100 credits, plan expires **12 Jun 2027**. Lightsail is in the Free plan's service list. At ≈ $10/month about $60 of credit is used by then; before 12 Jun 2027 decide: upgrade to Paid (keeps the remaining credits) or move off AWS, or the project closes. AWS Budget alert at **$12/month** (just above the ≈ $10 run rate, so it fires only on surprises).
- Rate limit identical to the Vercel rule `nischay-api`: **30 requests per 60 s, fixed window, key `${install}:${ip}`**, `install` from header `x-nischay-install` (default `"web"`), 429 body `{ "error": "rate limited" }`.
- Rate limiting is on only when env `RATE_LIMIT=on` is set (set on Lightsail only), so local runs and Playwright are never limited, as today.
- API keys (`GEMINI_API_KEY`, `GEMINI_MODEL`, `LLM_*`, `SARVAM_API_KEY`) live only in the Lightsail deployment's environment, never in git or GitHub.
- Tests never spend money: no real keys in Playwright, every provider call mocked.
- Cost stays server-only: logged to container logs, never sent to the client.
- `main` is protected: each task with code lands through its own branch and PR (`gh pr create`).
- Every code task ends with `cd web && npm run typecheck && npm run lint && npx playwright test` green.
- Vercel stays deployed (not deleted) until Task 6's checkpoint passes.

## Review Focus

1. **Spoofed `x-forwarded-for`:** a client sending `x-forwarded-for: 1.2.3.4` must not get a fresh limit. Behind Lightsail's load balancer the real client IP is the **last** entry. Test in Task 1; confirmed against the live header in Task 3.
2. **Window rollover:** the 31st request in a window gets 429; the first request of the next window passes. Test in Task 1.
3. **Different installs behind one IP** (a classroom on one Wi-Fi) are counted separately, as on Vercel. Test in Task 1.
4. **Streams buffered or cut by the load balancer:** `/api/coach` (NDJSON) and `/api/speak` (audio) must arrive in pieces, not all at the end. Manual check in Task 3.
5. **Missing key on Lightsail:** the app must start and show the existing "key not set" card instead of crashing. Manual check in Task 3.

---

### Task 1: In-process rate limiter

**Files:**
- Modify: `web/lib/rateLimit.ts` (whole file)
- Modify: `web/package.json`, `web/package-lock.json` (remove `@vercel/firewall`)
- Create: `web/tests/rateLimit.spec.ts`

**Interfaces:**
- Produces: `limited(req: Request, now?: number): Promise<Response | null>`. Same name and callers as today (`app/api/{coach,speak,transcribe}/route.ts` call `await limited(req)`; no change there). `now` defaults to `Date.now()` and exists for tests.

- [x] **Step 1: Write the failing tests** in `web/tests/rateLimit.spec.ts`, pure Node like `cost.spec.ts`. Set `process.env.RATE_LIMIT = "on"` at the top. Helper `req(ip, install?)` builds `new Request("http://x/api/coach", { headers: { "x-forwarded-for": ip, ...(install && { "x-nischay-install": install }) } })`. Use a different IP per test so tests don't share counters.
  - `"30 requests pass, the 31st in the same minute is 429"`: 30 calls at `now = 60_000 * 1000` return `null`; the 31st returns status 429 with JSON `{ error: "rate limited" }`.
  - `"next window resets the count"`: after 31 calls at `now = 60_000 * 2000`, a call at `60_000 * 2001` returns `null`.
  - `"installs on one IP are counted separately"`: 30 calls with install `"a"`, then a call with install `"b"` on the same IP returns `null`.
  - `"client-sent forwarded-for prefix is ignored"`: 30 calls with `"1.1.1.1, 9.9.9.9"`, then a call with `"2.2.2.2, 9.9.9.9"` returns 429 (both are client `9.9.9.9`).
  - `"off unless RATE_LIMIT=on"`: with `RATE_LIMIT` deleted, 40 calls all return `null` (restore it after).

- [x] **Step 2: Run to see them fail**
  Run: `cd web && npx playwright test tests/rateLimit.spec.ts`
  Expected: FAIL (the current limiter returns `null` outside Vercel).

- [x] **Step 3: Implement `limited` in `web/lib/rateLimit.ts`.** Constants `LIMIT = 30`, `WINDOW_MS = 60_000`. Fixed window aligned to the clock: `window = Math.floor(now / WINDOW_MS)`; one module-level `Map<string, number>` of counts, cleared when `window` changes (so memory never grows past one window). IP = last comma-separated entry of `x-forwarded-for`, trimmed. Replace the header comment: why in-process is correct (one container, ADR 0011), and a `shortcut:` line — counts reset on restart or deploy and don't work with scale > 1; move to a shared store (or WAF) if the service ever runs more than one node.

- [x] **Step 4: Remove the dependency**
  Run: `cd web && npm uninstall @vercel/firewall && grep -rn "@vercel/firewall" app lib || echo clean`
  Expected: `clean`.

- [x] **Step 5: Run everything**
  Run: `cd web && npm run typecheck && npm run lint && npx playwright test`
  Expected: all pass, including the existing `"rate limited: one friendly card, no crash"` in `coach.spec.ts`.

- [x] **Step 6: Commit and PR**
  ```bash
  git checkout -b chore/in-process-rate-limit main
  git add web/lib/rateLimit.ts web/tests/rateLimit.spec.ts web/package.json web/package-lock.json
  git commit -m "Rate limit in process (30/60 s per install and IP) so it works off Vercel"
  git push -u origin HEAD && gh pr create --fill
  ```
  Note for the PR: on Vercel today, `RATE_LIMIT` is unset, so merging this **turns rate limiting off on Vercel** until cutover. Either merge just before Task 3, or set `RATE_LIMIT=on` on the Vercel project at merge (one instance per region makes it approximate there, acceptable for days).

**✅ Checkpoint 1:** PR merged, CI green, `@vercel/firewall` gone from `package.json`.

---

### Task 2: AWS project and Lightsail service (manual)

The project uses the new AWS experience: people are **team members** invited by email in [AWS Settings](https://settings.aws.com/), not IAM users (IAM Identity Center isn't available). Billing, plan and spend limit live in AWS Settings; budgets in the Billing and Cost Management console.

- [x] **Step 1:** Region `ap-southeast-2` (profile `nischay`, account 437843574759). Staying on the **Free plan**: `aws freetier get-account-plan-state` shows `"accountPlanType": "FREE"`, $100 credits, expires 2027-06-12.
- [x] **Step 2:** Invite teammates who deploy as team members in AWS Settings. Locally: `aws login --region ap-southeast-2 --profile nischay`, then `aws sts get-caller-identity --profile nischay` shows the **new** account ID (not 963627011076). *The owner has done this. Inviting teammates isn't needed: deploys run from GitHub on merge (Task 4). Invite someone only if they need the console or the logs.*
- [x] **Step 3:** Billing and Cost Management → Budgets → cost budget **$12/month**, email alerts at 100% actual and 100% forecast (unblended cost, before credits, so you see real burn). Optionally an AWS Settings spend limit of **$20/month** as a hard cap: going over **pauses the project (site down)**, so set it well above the ≈ $10 run rate. *The $12 budget exists. There's no spend limit, because spend limits are a Paid plan setting.*
- [x] **Step 4:** Install tools: `brew install aws/tap/lightsailctl` (AWS CLI is already installed), Docker running. *`lightsailctl` can't read `aws login` sessions. Before `push-container-image`, run `unset AWS_PROFILE; eval "$(aws configure export-credentials --profile nischay --format env)"`, then check that `aws sts get-caller-identity` prints 437843574759.*
- [x] **Step 5:** Create the service:
  ```bash
  aws lightsail create-container-service --service-name nischay --power micro --scale 1 --region ap-southeast-2
  aws lightsail get-container-services --service-name nischay --region ap-southeast-2 --query 'containerServices[0].state'
  ```
  Expected: state goes `PENDING` → `READY` (a few minutes). Note the `url` field (`https://nischay.<id>.ap-southeast-2.cs.amazonlightsail.com/`).

**✅ Checkpoint 2:** `get-caller-identity` works, budget exists, service is `READY`, credit expiry recorded below.

> Credits expire: 2027-06-12 (Free plan end)  Service URL: in the Lightsail console (Containers → nischay); kept out of this public repo until the Access Code (ADR 0016) ships

---

### Task 3: First deploy and smoke checks (manual)

**Interfaces:**
- Consumes: Task 1's `RATE_LIMIT=on` switch; Task 2's service.
- Produces: a live URL serving `main`, used by Task 5.

- [x] **Step 1: Build and push the image** from `main` (Lightsail runs x86, so build for amd64 on an Apple Silicon Mac):
  ```bash
  git checkout main && git pull
  docker build --platform linux/amd64 -t nischay-web web/
  aws lightsail push-container-image --region ap-southeast-2 --service-name nischay --label web --image nischay-web:latest
  ```
  Expected: output ends with `Refer to this image as ":nischay.web.N" in deployments.` Note `N`.

- [x] **Step 2: Write the deployment files outside the repo** (they hold keys), e.g. `~/nischay-deploy/containers.json`:
  ```json
  { "web": { "image": ":nischay.web.N", "ports": { "3000": "HTTP" },
    "environment": { "RATE_LIMIT": "on", "GEMINI_API_KEY": "…", "GEMINI_MODEL": "…", "SARVAM_API_KEY": "…",
                     "LLM_PROVIDER": "…", "LLM_BASE_URL": "…", "LLM_API_KEY": "…", "LLM_MODEL": "…",
                     "LLM_IN_USD_PER_M": "…", "LLM_OUT_USD_PER_M": "…", "ACCESS_CODES": "…" } } }
  ```
  Copy values from the Vercel project's production env (Vercel dashboard → Settings → Environment Variables), not from the local `.env`, so production keeps its own keys. And `~/nischay-deploy/endpoint.json`:
  ```json
  { "containerName": "web", "containerPort": 3000, "healthCheck": { "path": "/" } }
  ```

- [x] **Step 3: Deploy**
  ```bash
  aws lightsail create-container-service-deployment --region ap-southeast-2 --service-name nischay \
    --containers file://$HOME/nischay-deploy/containers.json --public-endpoint file://$HOME/nischay-deploy/endpoint.json
  ```
  Expected: `get-container-services ... --query 'containerServices[0].state'` returns `DEPLOYING` → `RUNNING`. If it fails, read `aws lightsail get-container-log --region ap-southeast-2 --service-name nischay --container-name web`.

- [x] **Step 4: Smoke checks** against the service URL, each one ticked:
  - [x] Home page loads over HTTPS in a browser.
  - [x] One full coaching turn on the web app (this spends a few paise of real API money, by intent): text appears **progressively** and voice starts before the reply ends (streaming not buffered — Review Focus 4). *Since `web.2` the web app gets 401s by design (ADR 0016), so do this check in the extension.*
  - [x] `curl -N` the coach endpoint and watch NDJSON lines arrive one by one, not all at once. *Since `web.2` this needs `-H 'X-Nischay-Code: <code>'`.*
  - [x] Container log shows the per-turn cost line, and the browser never shows a cost.
  - [x] Rate limit: 31 quick `curl -s -o /dev/null -w '%{http_code}\n' -X POST <url>/api/transcribe -H 'x-nischay-install: smoke'` calls → the 31st prints `429`. (Calls 1–30 return 400: no audio is rejected in `web/lib/voice.ts:26` before any provider call, so this spends nothing.)
  - [x] Forwarded-for: temporarily log `x-forwarded-for` once (or read the 429 behaviour with a spoofed `-H 'x-forwarded-for: 1.2.3.4'`, which must still hit 429) to confirm the **last** entry is the real client IP (Review Focus 1).
  - [x] Missing key: deploy once with `SARVAM_API_KEY` removed → the app still starts and falls back as designed, then redeploy with it (Review Focus 5). Optional if time is short. *Seen live instead: Sarvam returned 402 (no credits), and the app fell back to Gemini.*
  - [x] Access Code (ADR 0016, deployment `web.2`): with no code or a wrong code, transcribe and coach return `401`. With the right code, transcribe returns `400` (no audio was sent).

**✅ Checkpoint 3:** all smoke boxes ticked; the AWS URL works for a full session.

---

### Task 4: Deploy from GitHub on merge to `main` (optional, do after the manual deploy works)

**Files:**
- Create: `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: the live deployment from Task 3. The job **copies the current deployment and swaps only the image**, so keys never go to GitHub.

*Done in PRs #95 and #96. The deploy uses an access key instead of OIDC: the new AWS experience denies `iam:*Provider*` on both the Free and Paid plans, so a GitHub identity provider needs advanced features activated.*

- [x] **Step 1 (manual):** ~~IAM → Identity providers → OIDC role~~ (blocked, see above). Instead, IAM user `nischay-deploy` (no console login) with the customer-managed policy `lightsail-deploy`, which allows `lightsail:GetContainerServices`, `lightsail:CreateContainerServiceRegistryLogin`, `lightsail:RegisterContainerImage` and `lightsail:CreateContainerServiceDeployment` on `*` (the only Lightsail service in the project). Its access key is stored as `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` in the GitHub environment `production`, which only protected branches (`main`) can use. **The key can read the deployment env (API keys, Access Codes).** If it may have leaked, deactivate it in IAM, then rotate the provider keys.
- [x] **Step 2:** `deploy.yml`: runs on `push` to `main` touching `web/**` or the workflow, and on `workflow_dispatch`. Uses the access key, `allowed-account-ids` 437843574759 and `ap-southeast-2`. Then: install `lightsailctl`, build, `push-container-image` (label `web`), copy `currentDeployment.containers` and `publicEndpoint` with `.web.image` swapped, deploy, and wait until the new image is live (fails after 10 min; on FAILED the old image keeps serving). Env values of 8+ characters are masked in the log.
- [x] **Step 3:** Merging #95 deployed `:nischay.web.3` in 3m47s. Only the image changed (same 11 env keys); afterward the home page returned 200 and a request without a code returned 401.

**✅ Checkpoint 4:** a merge to `main` reaches the AWS URL with no manual step, and GitHub holds no API keys. *(GitHub does hold the deploy key; see Step 1.)*

---

### Task 5: Point the extension at AWS

*Done in PR #91. PRs #90 and #92 added the Access Code card: the code is checked when Save is pressed and can be changed from Settings.*

**Files:**
- Modify: `web/package.json` (`build:extension` → `API_BASE` = the Task 2 service URL, no trailing slash)
- Modify: `extension/manifest.json:7` (`host_permissions` → `["<service URL>/*"]`)
- Modify: `extension/*.js` bundles (regenerated)

- [x] **Step 1:** Update both URLs; `grep -rn "vercel.app" web/package.json extension/manifest.json extension/src` → no matches.
- [x] **Step 2:** `cd web && npm run build:extension && npx playwright test tests/extension.spec.ts` → pass.
- [ ] **Step 3:** Each teammate: `chrome://extensions` → Reload Nischay → on a LeetCode problem, one coaching turn works (request goes to the AWS URL in DevTools → Network of the service worker). *The owner has confirmed this. Other teammates still need to reload and enter the Access Code.*
- [x] **Step 4:** Branch `chore/extension-aws-url`, commit bundle + manifest + package.json, PR. CI's "Extension bundle matches its source" must pass.

**✅ Checkpoint 5:** the extension works end to end against AWS for everyone on the team.

---

### Task 6: Cutover and cleanup

- [ ] **Step 1:** Run on AWS only for 2–3 days of normal use. Check container logs and the Billing console once a day.
- [ ] **Step 2:** Vercel dashboard → project `nischay` → pause the project (keep it for rollback; rollback = unpause + revert Task 5's PR).
*Steps 1 and 2 are still open, but the repo cleanup (Step 3) was done early, on 12 Dec, by the owner's choice. The web app stays: it's harmless without an Access Code and is still the local development and test bench. Its "Try Web Demo" link was removed from the extension popup.*

- [x] **Step 3:** After a week with no rollback: PR `chore/remove-vercel` deleting `web/vercel.json` and updating Vercel mentions in `README.md`, `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT.md`, `docs/COSTS.md` (hosting ≈ $10/month on Lightsail from credits) and ADR 0011's rate-limit wording (`grep -rn -i vercel --exclude-dir=node_modules .` to find them). *Done in #98. ADR 0011 keeps its original text and gets an update section. Historical plans, research, meetings and the presentation still say Vercel, on purpose.*
- [ ] **Step 4:** Delete the Vercel project once nobody needs the rollback.

**✅ Checkpoint 6:** Vercel paused then removed; docs describe AWS; nothing references `vercel.app`.

---

### Later: custom domain before publishing the extension

Before the extension goes to the Chrome Web Store, put a domain in front of Lightsail (Route 53 zone ≈ $0.50/month + domain ≈ $10–15/year; Lightsail → Custom domains attaches it with a free certificate) and repeat Task 5 with that domain, so the store build never depends on the `cs.amazonlightsail.com` URL.

## Cost and credit tracking

| Item | Monthly | Notes |
|---|---|---|
| Lightsail container, Micro × 1 | $10.00 | may be free for the first 3 months (Lightsail offer, check eligibility) |
| Data transfer | $0 | under 500 GB included |
| Route 53 (only after "Later") | ~$0.50 + domain | |
| **AWS total** | **≈ $10** | Credits: **$120** (12 Dec 2026). Free plan ends 12 Jun 2027 (≈ $60 used by then); credits last ≈ 12 months only if upgraded to Paid |
| Gemini / Sarvam / LLM gateway | unchanged | billed by those providers, not covered by AWS credits |

- [ ] Monthly: Billing → Credits, record remaining balance here. When under $20, decide: pay ≈ $10/month or move.
  - 12 Dec 2026: $120 (more than the $100 at sign-up, probably from AWS's onboarding activities), Free plan, expires 2027-06-12.
