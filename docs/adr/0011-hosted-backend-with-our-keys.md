# The extension calls our hosted backend, which holds our keys

Supersedes [ADR 0008](0008-extension-uses-the-users-own-keys.md). For the final round the mentors asked that students never bring API keys: install, open a LeetCode problem, talk. Asking for a Gemini key lost students at the first step, and it made the demo depend on whatever key a judge had. So the web app's existing routes, which already wrap the shared modules with the server's keys, now run on Vercel, and the extension's background worker calls them instead of Google and Sarvam ([research](../research/final-round-architecture.md)).

- **One path for both front ends.** The extension's background worker relays panel requests to `https://<our domain>/api/{coach,transcribe,speak}` using the same `fetchApi` the web app uses ([session.ts](../../web/lib/session.ts)). The domain is set when the extension is built (`API_BASE`). The background worker stays because content scripts on LeetCode are bound by LeetCode's CORS rules.
- **No user keys anywhere.** The options page, the key storage and the key check in the panel are removed. `host_permissions` lists only our domain.
- **Abuse protection lives in the routes.**
  - Each install generates a random ID once and keeps it in `chrome.storage.local`, sending it as the `X-Nischay-Install` header.
  - Each route calls `checkRateLimit` from `@vercel/firewall`, keyed on the install ID plus the client IP, and returns `429` when over the limit.
  - A spending limit is set in the Google AI Studio and Sarvam dashboards as a hard ceiling.
- **Provider fallback is unchanged** ([ADR 0009](0009-gemini-voice-without-sarvam.md)): Sarvam, then Gemini, then the browser.

## Consequences

- We pay for every student's usage, which is why the cost of each session is now tracked ([ADR 0013](0013-session-cost-tracking.md)).
- The extension only works while the backend is up. Vercel is the single point of failure for the demo. The web demo at the same domain is the backup.
- The rate limit is per install, and a determined abuser can mint new install IDs. The IP in the key and the dashboard spending limits bound the damage. Real accounts can come after the hackathon.

## Update, 12 Dec 2026: moved from Vercel to AWS Lightsail

The decision stands; only the host changed. The routes now run as one container on AWS Lightsail in Sydney, paid from AWS credits ([migration plan](../superpowers/plans/2026-12-12-vercel-to-aws-lightsail.md)). Two points above changed with it:

- The rate limit is no longer `@vercel/firewall`. Each route counts requests in process (30 per 60 s per install ID + IP), which is exact because there is one long-running container ([web/lib/rateLimit.ts](../../web/lib/rateLimit.ts)). Every call also needs an Access Code ([ADR 0016](0016-access-code-entered-once.md)), which bounds the minted-install-ID problem below.
- The single point of failure is now the Lightsail container, not Vercel. The web app at the same URL can't serve as a backup anymore, because it has no Access Code field.
