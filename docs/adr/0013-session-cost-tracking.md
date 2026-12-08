# Each reply carries its cost; the panel shows the session total

Refines [ADR 0003](0003-no-persistence.md). Now that we pay for every call ([ADR 0011](0011-hosted-backend-with-our-keys.md)), the mentors want to know what one session costs and what 10 LeetCode problems cost a student. The pitch needs a measured number, not an estimate.

- **The server prices every call** in [web/lib/cost.ts](../../web/lib/cost.ts), the one place prices live:
  - Gemini: the token counts in its response (`usageMetadata`) × the model's price.
  - Sarvam speech-to-text: the clip's seconds × ₹0.49/min. The client sends the clip length, because a webm clip has no cheap way to read its duration on the server.
  - Sarvam voice: characters × ₹2/1,000.
- **Each reply reports its cost in rupees.** `/api/coach` and `/api/transcribe` add a `cost` field to their JSON; `/api/speak` sets an `X-Cost-INR` header.
- **The session adds them up** in `state.cost`. The panel shows "₹x.xx this session".
- **The server logs one JSON line per call**: route, provider, units, cost and install ID. The Vercel logs then give the total across all students without a database, consistent with ADR 0003: nothing is kept in the browser beyond the tab.

## Consequences

- The cost per 10 problems is measured by solving real problems and reading the panel. [COSTS.md](../COSTS.md) records the result.
- Prices change. They live in one file, with the date they were checked.
- The client-reported clip length can be inflated. It only feeds the display and the log, never billing.
