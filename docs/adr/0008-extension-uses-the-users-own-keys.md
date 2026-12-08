# The extension calls Gemini and Sarvam directly with the user's own keys

> Superseded by [0011](0011-hosted-backend-with-our-keys.md): for the final round the extension calls our hosted backend, which holds our keys.

Supersedes the key decision in [0006](0006-extension-shares-session.md). Relaying every call to a server at `localhost:3000` meant a published extension only worked if the user also ran the Nischay server. Hosting that server with our keys would make us pay for everyone's usage and add abuse protection we don't want to build. So the extension brings its own keys, and there is no Nischay server in the path.

- **Prompts and API calls live in shared modules**, [web/lib/coach.ts](../../web/lib/coach.ts) and [web/lib/sarvam.ts](../../web/lib/sarvam.ts). The web app's API routes wrap them with the server's env keys; the extension's background worker ([extension/src/background.ts](../../extension/src/background.ts)) wraps them with the user's keys. There is one copy of the prompts.
- **Keys are entered on the options page** (also opened by clicking the toolbar icon, and on install). They are stored in `chrome.storage.local`, or in `chrome.storage.session` (memory only) when the user unticks "Remember on this computer". Only the options page and the background worker read them; LeetCode's page can't, and the content script never receives them.
- **Keys go only to Google and Sarvam.** `host_permissions` lists just those two APIs. No analytics or third-party scripts.
- **Gemini is required, Sarvam optional.** Without a Sarvam key the panel falls back to the browser's speech recognition and voice, as the web app does. (Since [ADR 0009](0009-gemini-voice-without-sarvam.md), Gemini transcribes and speaks instead.)

## Consequences

- The keys are not encrypted at rest: any encryption key would have to sit next to them, so it would be for show. Malware on the user's machine, or a compromised extension update, could read them. The options page suggests restricting the Gemini key and setting a spending limit.
- `background.js` is now built by esbuild and carries the `@google/genai` browser build (~1 MB).
