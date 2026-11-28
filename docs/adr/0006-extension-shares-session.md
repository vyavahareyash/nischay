# Chrome extension shares the web app's session; server stays the only place with keys

> The key decision is superseded by [0008](0008-extension-uses-the-users-own-keys.md): the extension now calls Gemini and Sarvam directly with the user's own keys.

The product is a Chrome extension on LeetCode ([research](../research/vernacular-dsa-copilot.md)); the web app remains as the `docker compose up` main screen and fallback demo. Both are thin UIs over one framework-free module, [web/lib/session.ts](../../web/lib/session.ts), so the coaching flow is written and tested once.

- **Keys never ship in the extension.** Its background service worker relays every call to the Nischay server, which holds the Gemini and Sarvam keys. The worker also sidesteps LeetCode's CORS and CSP. Audio crosses the extension message channel as data URLs.
- **The editor is reached from LeetCode's own JS world** (`"world": "MAIN"` content script), because an extension's isolated world can't see `window.monaco`. Pseudocode is inserted above the student's code with `executeEdits`, so it can be undone and never overwrites their work.
- **The Problem now comes from the client** (the LeetCode page), so the coach route treats it as untrusted text: length-capped, used only inside the prompt, with the demo Problem as fallback.

## Consequences

- The extension points at `http://localhost:3000`; a deployed server means changing `SERVER` in `background.js` and `host_permissions`.
- LeetCode markup or editor changes can break reading the Problem or inserting Pseudocode; both fail visibly (empty statement, or an error card), not silently.
- Space-to-talk is ignored while the editor is focused, so on LeetCode the mic button is the main control.
