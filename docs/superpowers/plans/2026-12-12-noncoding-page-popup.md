# Non-coding Page Quick-Links Popup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show `extension/popup.html` (with quick links to LeetCode, HackerRank, CodeChef, and the Web Demo) whenever the user clicks the extension icon on a non-coding page, while preserving panel launch/toggle on supported and third-party coding pages.

**Architecture:** Keep `isProblemUrl` in `extension/src/urls.ts` as the fast path for supported problem URLs, and add a self-contained `probeCodingPage(statementSelectors, doc?)` helper in `extension/src/site.ts` that `extension/src/popup.ts` executes in the active tab via `chrome.scripting.executeScript`. If neither `isProblemUrl` nor `probeCodingPage` identifies a coding page (or the URL is not injectable), `popup.ts` leaves `popup.html` visible instead of injecting `content.js`.

**Tech Stack:** TypeScript, Chrome Extensions MV3 (`chrome.tabs`, `chrome.scripting`), esbuild (`npm run build:extension`), Playwright (`@playwright/test`).

**Spec:** [2026-12-12-noncoding-page-popup-design.md](file:///Users/prime/Documents/Projects/nischay/docs/superpowers/specs/2026-12-12-noncoding-page-popup-design.md)

## Global Constraints

- Show `extension/popup.html` when clicking the extension icon on non-coding pages; do not redesign `popup.html` or modify `manifest.json` auto-injection patterns.
- Do not inject `#nischay-root` onto regular web pages, problem list pages (`leetcode.com/problemset/`), or non-coding pages with plain `<textarea>`/`[contenteditable="true"]` fields.
- Keep `probeCodingPage` free of closure references to module-scope constants/helpers so `chrome.scripting.executeScript({ func, args })` serializes cleanly in MV3.
- Rebuild extension bundles (`extension/popup.js`, `extension/content.js`, `extension/background.js`) with `npm run build:extension` and verify `typecheck`, `lint`, and `tests/extension.spec.ts` pass.

## Review Focus

- Non-coding homepage or problem list URL (`https://example.com/`, `https://leetcode.com/problemset/`): running the popup script keeps `popup.html` visible (`document.body.hidden === false`) and does not inject `#nischay-root`.
- Non-coding page containing a regular `<textarea>` or `[contenteditable="true"]` (without a problem statement or code editor): `probeCodingPage` returns `false` and `popup.html` remains visible.
- Third-party coding page with a code editor in a same-origin `iframe` or a `.problem-statement` + large `<textarea>`: `probeCodingPage` returns `true` and clicking the popup injects and opens `#nischay-root`.
- `chrome.scripting.executeScript` failure or restricted URL (`chrome://...`, Chrome Web Store): `popup.ts` catches/skips safely and reveals `popup.html`.
- Supported problem page (`isProblemUrl` true) without an editor yet or already mounted: `popup.ts` either toggles an existing panel or injects/opens without waiting on `probeCodingPage`.

---

### Task 1: Extend `isProblemUrl` and add `probeCodingPage` DOM fallback

**Files:**
- Modify: `extension/src/urls.ts:1-16`
- Modify: `extension/src/site.ts:1-26`
- Test: `web/tests/extension.spec.ts`

**Interfaces:**
- Consumes: `GENERIC_STATEMENT_SELECTORS` in `extension/src/site.ts`
- Produces:
  - `export function isProblemUrl(url?: string): boolean` in `extension/src/urls.ts`
  - `export const GENERIC_STATEMENT_SELECTORS: readonly string[]` in `extension/src/site.ts`
  - `export function probeCodingPage(statementSelectors: readonly string[], doc?: Document): boolean` in `extension/src/site.ts`

- [ ] **Step 1: Write the failing tests in `web/tests/extension.spec.ts`**

Extend `isProblemUrl` assertions to include additional coding platform problem URLs (GeeksforGeeks, Codeforces, AtCoder, NeetCode, InterviewBit) and non-problem homepages/list pages (`https://leetcode.com/`, `https://www.hackerrank.com/domains/algorithms`, `https://www.geeksforgeeks.org/`, `https://codeforces.com/problemset`), and add a unit test covering `probeCodingPage` in `web/tests/extension.spec.ts` (running in `page.evaluate` so real DOM layout / `getBoundingClientRect()` runs):

```ts
test("probeCodingPage detects coding pages and rejects non-coding pages with plain textareas", async ({ page }) => {
  const probe = async (html: string) => {
    await page.setContent(html);
    return page.evaluate(
      ({ fnSrc, selectors }) => {
        const fn = eval(`(${fnSrc})`);
        return fn(selectors, document);
      },
      { fnSrc: probeCodingPage.toString(), selectors: [...GENERIC_STATEMENT_SELECTORS] },
    );
  };

  expect(await probe(`<p>Hello world</p><textarea style="width:400px;height:200px"></textarea>`)).toBe(false);
  expect(await probe(`<div class="problem-statement"></div><textarea style="width:400px;height:200px"></textarea>`)).toBe(false);
  expect(await probe(`<div class="problem-statement">Find the sum.</div><textarea style="width:400px;height:200px"></textarea>`)).toBe(true);
  expect(await probe(`<div class="monaco-editor" style="width:400px;height:300px"></div>`)).toBe(true);
  expect(await probe(`<iframe srcdoc="<div class='cm-editor' style='width:300px;height:200px'></div>"></iframe>`)).toBe(true);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run from `web/`:
`npx playwright test tests/extension.spec.ts -g "isProblemUrl|probeCodingPage"`
Expected: FAIL (new platform URLs return false and `probeCodingPage` / `GENERIC_STATEMENT_SELECTORS` are not exported from `../../extension/src/site`).

- [ ] **Step 3: Update `isProblemUrl` in `extension/src/urls.ts` and implement `probeCodingPage` in `extension/src/site.ts`**

In `extension/src/urls.ts`, extend `isProblemUrl` to also match problem URLs on GeeksforGeeks (`/problems/[^/]+`), Codeforces (`/(problemset/problem|contest/[^/]+/problem|gym/[^/]+/problem)/`), AtCoder (`/contests/[^/]+/tasks/[^/]+`), NeetCode (`/problems/[^/]+`), and InterviewBit (`/problems/[^/]+`), while keeping homepages and list pages `false`.

In `extension/src/site.ts`:
- Export `GENERIC_STATEMENT_SELECTORS` (`export const GENERIC_STATEMENT_SELECTORS = [...] as const;`).
- Export `probeCodingPage(statementSelectors: readonly string[], doc?: Document): boolean` with **zero** references to module-level helpers or constants (so `chrome.scripting.executeScript({ func: probeCodingPage, args: [GENERIC_STATEMENT_SELECTORS] })` can serialize it directly):
  - Collect `(doc ?? document)` plus any accessible same-origin `iframe.contentDocument`s.
  - Return `true` if any collected document has a visible dedicated code editor (`.monaco-editor, .ace_editor, .CodeMirror, .cm-editor` with `getBoundingClientRect()` `width > 0 && height > 0`).
  - Otherwise, check whether any collected document has both: (a) a problem-statement element matching one of `statementSelectors` with non-empty trimmed `textContent`, and (b) an editable visible `textarea, [contenteditable='true']` (excluding `#nischay-root` and editor widgets, not `readOnly`/`disabled`, `width >= 150 && height >= 80`).

- [ ] **Step 4: Run the tests to verify they pass**

Run from `web/`:
`npx playwright test tests/extension.spec.ts -g "isProblemUrl|probeCodingPage"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add extension/src/urls.ts extension/src/site.ts web/tests/extension.spec.ts
git commit -m "feat: extend coding problem URL check and add DOM probe"
```

---

### Task 2: Gate `extension/src/popup.ts` on coding pages and test real popup behavior

**Files:**
- Modify: `extension/src/popup.ts:1-27`
- Rebuild: `extension/popup.js` (via `npm run build:extension`)
- Test: `web/tests/extension.spec.ts`

**Interfaces:**
- Consumes:
  - `isInjectableUrl`, `isProblemUrl` from `./urls`
  - `GENERIC_STATEMENT_SELECTORS`, `probeCodingPage` from `./site`
- Produces: Updated `extension/src/popup.ts` and compiled `extension/popup.js`.

- [ ] **Step 1: Update `web/tests/extension.spec.ts` to test real `popup.html` execution on non-coding vs coding tabs**

Extend `web/tests/extension.spec.ts` (in or alongside `"clicking extension on a non-problem page opens the quick-links popup; problem pages clear it and toggle directly"`) to trigger the real popup against active tabs (via `chrome.action.openPopup()` from the service worker, capturing the opened popup page or checking the target tab) and verify:
- On non-coding pages (`https://example.com/`, `https://leetcode.com/problemset/`, and a page with only a plain `<textarea>`): `popup.html` becomes visible (`expect(popup.getByRole("heading", { name: "Nischay" })).toBeVisible()`, LeetCode and HackerRank links visible) and `#nischay-root` is not injected (`await expect(tabPage.locator("#nischay-root")).toHaveCount(0)`).
- On a third-party coding page (e.g. `https://www.geeksforgeeks.org/problems/two-sum/1` with `.problem-statement` and `<textarea style="width:400px;height:200px">`): triggering the popup injects and opens `#nischay-root` on that tab.
- On restricted URLs (`chrome://...`): `isInjectableUrl` is false and `popup.html` becomes visible without calling `chrome.scripting.executeScript`.

- [ ] **Step 2: Run the new test to verify it fails**

Run from `web/`:
`npx playwright test tests/extension.spec.ts -g "quick-links popup"`
Expected: FAIL because `popup.ts` currently injects `#nischay-root` on every `isInjectableUrl` page (`example.com`, `leetcode.com/problemset/`, plain `<textarea>` pages).

- [ ] **Step 3: Update `extension/src/popup.ts` and rebuild `extension/popup.js`**

In `extension/src/popup.ts`:
- Import `{ isInjectableUrl, isProblemUrl } from "./urls"` and `{ GENERIC_STATEMENT_SELECTORS, probeCodingPage } from "./site"`.
- If `tab?.id !== undefined && isInjectableUrl(tab.url)`:
  1. Try `chrome.tabs.sendMessage(tab.id, { type: "toggle" })`; if it succeeds, `window.close(); return;`.
  2. Otherwise, check `let coding = isProblemUrl(tab.url);`.
  3. If `!coding`, run `chrome.scripting.executeScript({ target: { tabId: tab.id }, func: probeCodingPage, args: [GENERIC_STATEMENT_SELECTORS] })` and set `coding = Boolean(results?.[0]?.result)`.
  4. Only if `coding`: inject `main-world.js` (`world: "MAIN"`), inject `content.js`, send `{ type: "open" }`, and `window.close(); return;`.
- Otherwise, fall through to `document.body.hidden = false;`.

Then run from `web/`:
`npm run build:extension`

- [ ] **Step 4: Run verification checks**

Run from `web/`:
- `npm run typecheck`
- `npm run lint`
- `npx playwright test tests/extension.spec.ts`
Expected: All typechecks, lint checks, and extension Playwright tests PASS.

- [ ] **Step 5: Commit**

```bash
git add extension/src/popup.ts extension/popup.js extension/content.js extension/background.js web/tests/extension.spec.ts docs/superpowers/specs/2026-12-12-noncoding-page-popup-design.md docs/superpowers/plans/2026-12-12-noncoding-page-popup.md
git commit -m "fix: show quick-links popup on non-coding pages"
```
