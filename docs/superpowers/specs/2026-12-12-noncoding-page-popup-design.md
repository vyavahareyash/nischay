# Show quick-links popup on non-coding pages

Date: 2026-12-12. Status: approved.

## Why

Clicking the Nischay toolbar icon currently injects the voice coach panel on any `http:`/`https:` page (via `isInjectableUrl`), so the quick-links popup (`extension/popup.html` with links to LeetCode, HackerRank, and CodeChef) never appears on non-coding websites.

## Goals / Non-goals / Anti-goals

- **Goal:** Show `extension/popup.html` when clicking the extension icon on non-coding pages, while still launching/toggling the coach panel on supported problem pages and third-party coding pages.
- **Non-goal:** Adding new sites to `manifest.json` auto-injection or redesigning `popup.html`.
- **Anti-goal:** Injecting the coach panel onto regular web pages (search engines, problem list pages like `leetcode.com/problemset/`, docs/blogs with plain `<textarea>` comment boxes).

## Approaches

1. **Known problem URLs + DOM coding-page check (chosen):** Fast-path `isProblemUrl(tab.url)` for LeetCode/HackerRank/CodeChef problem pages; on other `isInjectableUrl(tab.url)` tabs, probe the page DOM via `chrome.scripting.executeScript` for a coding page signal before injecting, otherwise reveal `popup.html`. Keeps third-party coding sites working with minimal false positives.
2. **Strict `isProblemUrl` allowlist only:** Revert `extension/src/popup.ts` to `isProblemUrl(tab.url)`. Zero false positives, but drops support for clicking the icon on third-party coding platforms added in commit `88702cc`.

## Design

- In `extension/src/urls.ts`, extend `isProblemUrl(url)` to match problem pages across major coding platforms (LeetCode, HackerRank, CodeChef, GeeksforGeeks, Codeforces, AtCoder, NeetCode, InterviewBit) while keeping their homepages and problem-list pages `false`.
- In `extension/src/popup.ts`, if `tab` already has the panel mounted (`chrome.tabs.sendMessage(tab.id, { type: "toggle" })` succeeds), toggle and close the popup.
- Otherwise, if `isInjectableUrl(tab.url)`:
  - Launch (`main-world.js` + `content.js` + `{ type: "open" }` + `window.close()`) when `isProblemUrl(tab.url)` is `true` (primary domain/URL check), **or** when a lightweight DOM probe (`probeCodingPage` in `extension/src/site.ts`, executed via `chrome.scripting.executeScript`) returns `true` (secondary fallback).
  - `probeCodingPage(statementSelectors, doc?)` returns `true` when the page (or a same-origin `iframe`) has a visible, editable code editor (`.monaco-editor`, `.ace_editor`, `.CodeMirror`, `.cm-editor`) **or** has a visible problem-statement element (matching `PROBE_STATEMENT_SELECTORS` from `extension/src/site.ts`) alongside an editable large `<textarea>` / `[contenteditable]:not([contenteditable='false' i])` (matching `main-world.js`'s `150x80` minimum size).
- On non-coding pages (probe returns `false`) or non-injectable pages, leave `popup.html` open by setting `document.body.hidden = false`.
- Update `web/tests/extension.spec.ts` to verify `popup.html` stays visible on non-coding pages (e.g. `example.com`, `leetcode.com/problemset/`) and still injects on third-party coding pages.
