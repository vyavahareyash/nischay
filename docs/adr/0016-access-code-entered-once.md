# Each request carries an Access Code the Student typed in once; the server checks it against a list in its settings

Refines [ADR 0011](0011-hosted-backend-with-our-keys.md). The repository is public, and the built extension (with the backend URL in it) is committed, so anyone could call the API and spend our Gemini and Sarvam credit. The rate limit and the provider spending caps only bound that. The web app is being retired, which leaves the extension as the only front end, so every request can be required to carry an Access Code. Subscriptions come later, and the Access Code is what a subscription will attach to.

- **Server.** The setting `ACCESS_CODES` holds a comma-separated list of valid codes. For the demo it holds one. Every API route rejects a request whose `X-Nischay-Code` header doesn't match an entry, with `401 { "error": "access code" }`, after the rate limit (so wrong guesses count against it) and before any provider call. Codes are compared with `crypto.timingSafeEqual`. The codes live only in the Lightsail deployment's environment, like the API keys, never in git or GitHub.
- **Fails closed on the server.** With `RATE_LIMIT=on` (set only on the server), an empty or missing `ACCESS_CODES` rejects every request instead of letting everything through. Without `RATE_LIMIT=on`, nothing is checked, so local runs and Playwright work as before. The deploy smoke test calls an API route without the header and expects 401.
- **Codes are random.** Each code is generated, for example with `openssl rand -base64 16` (about 128 bits), never chosen by hand. The rate limit alone can't stop guessing, because a script can make up a new install ID for every request.
- **Never logged.** The server never logs the `X-Nischay-Code` header or a code.
- **Extension.** The first time the panel opens with no code saved, it asks the Student for one, checks it with the server on Save (a wrong code keeps the card open and says so), and saves it in `chrome.storage.local`. Later sessions and browser restarts reuse it without asking. The panel asks again when the server answers 401 (the code was changed or revoked), or when the Student picks "Change Access Code" in Settings (Cancel keeps the old one); the new code replaces the old one. To rotate without locking anyone out, deploy `new,old` while handing out the new code, then deploy `new` alone. The background worker sends the code with every request, next to `X-Nischay-Install`.
- **No database.** Adding or revoking a code means editing the setting and redeploying. That is fine for the demo and for a handful of Students.

## Considered options

- **A key built into the extension**: no typing for the Student, but the key ends up in the committed bundle of a public repository, so it protects nothing.
- **Accounts with sign-in**: real identity, but needs a database and sign-up flow the demo doesn't need yet.
- **A code the Student types once, checked against a list in the server's settings (chosen)**: no secret in the repository, no database, and revocable by redeploying.

## Consequences

- Everyone using the demo, judges included, has to be given the code and type it once.
- Codes are shared secrets, not identities: anyone with a Student's code can use it. Several people sharing one code is caught only by the rate limit. With one code for the demo, revoking it locks everyone out until a new one is handed out.
- The code is stored unencrypted in the Student's Chrome profile. Web pages can't read it, but anyone with access to that machine can.
- The spending caps in AI Studio and Sarvam (ADR 0011) stay the hard ceiling if a code leaks.
- When subscriptions arrive, only the server's check changes: it looks the code up in a database or a payment provider instead of the setting. The extension and the header stay the same.
- The code must stay in `chrome.storage.local`: the update handler in `background.ts` clears `chrome.storage.session`, so a code kept there would be asked for again after every update.

## Update, 13 Dec 2026: the web pages ask for the code too

The web app wasn't retired: the coding page and `/interview` are still served from the Lightsail container, and without a code every call got 401 and nothing showed. Both pages now behave like the extension's panel: they ask for the code when none is saved, check it with the server on Save, keep it in `localStorage` (`nischay.accessCode`), send it as `X-Nischay-Code`, ask again on a 401, and offer "Change Access Code" (Cancel keeps the old one). `GET /api/coach` returns `codeRequired` (true when `RATE_LIMIT=on`), so local runs and tests are never asked.
