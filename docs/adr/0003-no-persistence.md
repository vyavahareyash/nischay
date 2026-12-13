# No accounts, no database, session lives in the page

The server is stateless and the whole session exists only in the open browser tab; a reload starts over. This keeps the Round 2 prototype to one container with no secrets. It means the impact measures promised in [Activity 3](../round-1/activity-3-impact.md) (Explanation Score trend over 20 Problems, retry behaviour) are not recorded yet; when added, they go in browser storage first, as the [Activity 2 spec](../round-1/activity-2-prompt.md) planned, not a server database.

> Refined by [0013](0013-session-cost-tracking.md): the server now logs one line per call with its cost, so usage can be totalled from the logs without a database.
>
> Superseded for session state: coaching sessions (`cards`, `phase`, `turns`, `understood`, counters) are now persisted in MongoDB Atlas M0 via `/api/session` when `MONGODB_URI` is configured, keyed by `(X-Nischay-Install, problemKey)`. When `MONGODB_URI` is unset, the app still runs statelessly in browser memory.
