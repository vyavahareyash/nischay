# The server prices and logs every call; Students never see the cost

Refines [ADR 0003](0003-no-persistence.md). Now that we pay for every call ([ADR 0011](0011-hosted-backend-with-our-keys.md)), the mentors want to know what one session costs and what 10 LeetCode problems cost a student. The pitch needs a measured number, not an estimate.

- **The server prices every call** in [web/lib/cost.ts](../../web/lib/cost.ts), the one place prices live:
  - Gemini: the token counts in its response (`usageMetadata`) × the model's price.
  - Sarvam speech-to-text: the clip's seconds × ₹0.49/min. The client sends the clip length, because a webm clip has no cheap way to read its duration on the server.
  - Sarvam voice: characters × ₹2/1,000.
- **The server logs one JSON line per call**: route, provider, units, cost and install ID.
- **The cost is not sent to the client or shown in the panel.** It is what the call costs us, not something the Student pays or needs to see. We read it in two places:
  - one session or one problem: the server logs, filtered by `"cost"`, the install ID and the time window of the run (an install ID covers every session on that install);
  - total spend: the AI Studio and Sarvam dashboards, which are what actually bill us.
- **No database.** The logs are enough to measure the pitch number, consistent with ADR 0003.

## Considered options

- **Show "₹x.xx this session" in the panel.** The first version of this ADR did that. Rejected: real Students shouldn't see our costs, and hiding it behind a demo-only switch is more code for no gain over reading the logs.
- **Keep a cost history in a free database** (Upstash Redis, Supabase, Neon). Not needed for the final. Revisit after it if we want history across Students; that would need a new ADR replacing the "no database" point.

## Consequences

- The cost per 10 problems is measured by solving real problems and adding up the logged cost for that install. [COSTS.md](../COSTS.md) records the result.
- The host keeps logs only for a limited time, so the numbers must be read soon after a measured run.
- Prices change. They live in one file, with the date they were checked.
- The client-reported clip length can be inflated. It only feeds the log, never billing. The server clamps it to 0–30 s.
