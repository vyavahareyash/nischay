import { type BrowserContext, chromium, expect, type Page, test } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { uiFor } from "../lib/languages";
import { readerFor } from "../../extension/src/site";
import { isInjectableUrl, isProblemUrl } from "../../extension/src/urls";

// A steady 440 Hz tone as a 16-bit mono WAV, so the fake mic is reliably "speaking" (Chromium's own
// fake device only beeps now and then, which the silence check rightly skips).
function toneWav(file: string, seconds = 2, rate = 16000) {
  const n = seconds * rate;
  const pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 12000), i * 2);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  writeFileSync(file, Buffer.concat([h, pcm]));
  return file;
}

// Loads the real extension. Real LeetCode blocks automated browsers, so the LeetCode URL is served a
// stand-in page with a fake Monaco, and the server API the background worker calls is mocked.
const EXT = path.resolve(__dirname, "../../extension");

const FAKE_LEETCODE = `<!doctype html><title>1. Two Sum - LeetCode</title>
<div data-track-load="description_content">Given an array of integers nums and an integer target, return indices of the two numbers.</div>
<script>
  window.__edits = [];
  window.monaco = {
    Range: class { constructor(...a) { this.a = a; } },
    editor: { getEditors: () => [
      { getLayoutInfo: () => ({ height: 40 }), getModel: () => ({ getLanguageId: () => "plaintext" }), pushUndoStop() {}, executeEdits() { window.__edits.push("WRONG EDITOR"); } },
      { getLayoutInfo: () => ({ height: 600 }), getModel: () => ({ getLanguageId: () => "cpp" }), pushUndoStop() {}, executeEdits(_, e) { window.__edits.push(e[0].text); } },
    ] },
  };
</script>`;

const launch = async () => {
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    args: [
      `--disable-extensions-except=${EXT}`,
      `--load-extension=${EXT}`,
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      // per worker: parallel tests must not rewrite a file another Chrome is reading
      `--use-file-for-fake-audio-capture=${toneWav(path.join(tmpdir(), `nischay-tone-${process.pid}.wav`))}`,
    ],
  });
  // Choose the Language Mix explicitly (the panel reads it from the page's localStorage), never the default.
  // Hold-to-talk: these tests hold Space (Hands-free is covered in coach.spec.ts).
  await ctx.addInitScript(() => {
    localStorage.getItem("nischay.language") ?? localStorage.setItem("nischay.language", "hinglish");
    localStorage.getItem("nischay.handsFree") ?? localStorage.setItem("nischay.handsFree", "false");
    localStorage.getItem("nischay.script") ?? localStorage.setItem("nischay.script", "roman");
  });
  return ctx;
};

const API = "https://nischay-sage.vercel.app";

// A Restatement: message is the spoken Restatement, already ending with the confirmation question
const RESTATE = {
  steps: [{ step: "complement", said: true }],
  move: "restate",
  message: "Hash map mein complement dhundoge. Sahi hai?",
  pseudocode: ["Create an empty hash map", "Loop through nums"],
  interview: "I use a hash map, which is O(n) time.",
};

// Mocks our API (the only place the extension may call) and records anything sent to Google or Sarvam
// directly, which must stay empty: the extension holds no keys. Coach replies are used in order; the last repeats.
async function mockApi(ctx: BrowserContext, coachReplies: object | object[]) {
  const replies = [coachReplies].flat();

  const calls = { requests: [] as { path: string; install?: string }[], coach: [] as any[], spoken: [] as string[], direct: [] as string[] };
  await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: FAKE_LEETCODE }));
  for (const provider of ["https://generativelanguage.googleapis.com/**", "https://api.sarvam.ai/**"])
    await ctx.route(provider, (r) => (calls.direct.push(r.request().url()), r.abort()));
  await ctx.route(`${API}/api/**`, (r) => {
    const req = r.request();
    const path = new URL(req.url()).pathname;
    calls.requests.push({ path, install: req.headers()["x-nischay-install"] });
    if (path === "/api/transcribe") return r.fulfill({ json: { transcript: "main ek hash map banaunga" } });
    if (path === "/api/speak") {
      calls.spoken.push(req.postDataJSON().text);
      return r.fulfill({ body: "fake mp3", contentType: "audio/mpeg" });
    }
    calls.coach.push(req.postDataJSON());
    return r.fulfill({ json: replies.length > 1 ? replies.shift() : replies[0] });
  });
  return calls;
}

async function holdSpace(page: Page) {
  const panel = page.locator("#nischay-root");
  await expect(panel.getByText("Problem samajh aaya?")).toBeVisible();
  await page.keyboard.down("Space");
  await expect(panel.locator(".mic.on")).toBeVisible(); // mic actually recording
  await expect(panel.locator(".card.you.typing")).toBeVisible(); // typing dots, not live text (#40)
  await expect(panel.getByRole("status")).toHaveText("Sun raha hoon…"); // what a screen reader hears
  await page.waitForTimeout(800);
  await page.keyboard.up("Space");
}

test("extension on a LeetCode page: relays to our API with the install header, no keys", async () => {
  const ctx = await launch();
  try {
    const api = await mockApi(ctx, RESTATE);

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");
    const greeting = panel.locator(".card.nischay").first();
    await expect(greeting.locator("h3")).toHaveText("Problem: 1. Two Sum");
    await expect(greeting.locator("p")).toHaveText(uiFor("hinglish", "roman").greeting);
    await holdSpace(page);

    await expect(panel.locator(".card.you")).toHaveText("main ek hash map banaunga");
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    await expect(panel.locator(".steps li")).toHaveText(["Create an empty hash map", "Loop through nums"]); // checked before it reaches the editor
    expect(api.coach[0].problem.title).toBe("1. Two Sum");
    expect(api.coach[0].problem.statement).toContain("Given an array");
    expect(api.coach[0].transcript).toContain("Student: main ek hash map banaunga");
    expect(api.coach[0]).toMatchObject({ script: "roman", hints_given: 0 });

    await panel.getByRole("button", { name: "Haan, sahi hai" }).click();
    await expect(panel.getByText("Interview mein aise bolo")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __edits: string[] }).__edits))
      .toEqual(["// Problem: 1. Two Sum\n// 1. Create an empty hash map\n// 2. Loop through nums\n\n"]);
    expect(api.spoken).toEqual([]); // voice only on request
    await panel.getByRole("button", { name: /Suno/ }).click();
    await expect.poll(() => api.spoken).toEqual(["I use a hash map, which is O(n) time."]);

    expect(api.requests.map((r) => r.path)).toEqual(["/api/transcribe", "/api/coach", "/api/speak"]);
    const ids = new Set(api.requests.map((r) => r.install));
    expect(ids.size).toBe(1);
    expect([...ids][0]).toBeTruthy();
    expect(api.direct).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test("extension shows the panel only on CodeChef Problem pages", async () => {
  const ctx = await launch();
  try {
    await ctx.route("https://www.codechef.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>CodeChef</title><h1>Page</h1>" }));
    const page = await ctx.newPage();
    for (const url of ["https://www.codechef.com/problems/TWOSUM", "https://www.codechef.com/START100/problems/TWOSUM"]) {
      await page.goto(url);
      await expect(page.locator("#nischay-root")).toHaveCount(1);
    }
    for (const url of ["https://www.codechef.com/", "https://www.codechef.com/blogs/arrays", "https://www.codechef.com/users/someone"]) {
      await page.goto(url);
      await page.waitForTimeout(500); // content scripts inject at document_idle; give a wrong match time to show
      await expect(page.locator("#nischay-root")).toHaveCount(0);
    }
  } finally {
    await ctx.close();
  }
});

test("extension: a Hint writes no Pseudocode; confirming writes one block of one-line comments", async () => {
  const ctx = await launch();
  try {
    const hint = { steps: [{ step: "check first", said: false }], move: "hint", message: "Pehle complement check karo.", pseudocode: ["Hint step"], interview: "" };
    await mockApi(ctx, [hint, { ...RESTATE, pseudocode: ["Create an empty hash map", "Loop through\nnums"] }]);

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");
    const greeting = panel.locator(".card.nischay").first();
    await expect(greeting.locator("h3")).toHaveText("Problem: 1. Two Sum");
    await expect(greeting.locator("p")).toHaveText(uiFor("hinglish", "roman").greeting);
    await holdSpace(page);

    await expect(panel.locator(".card.nischay", { hasText: hint.message })).toContainText("Hint");
    const edits = () => page.evaluate(() => (window as unknown as { __edits: string[] }).__edits);
    expect(await edits()).toEqual([]); // a Hint writes nothing: only Confirmation does
    await expect(panel.getByText("Maine yeh samjha")).toHaveCount(0); // one reply per turn

    await holdSpace(page);
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    expect(await edits()).toEqual([]);
    await panel.getByRole("button", { name: "Haan, sahi hai" }).click();
    await expect.poll(edits).toEqual(["// Problem: 1. Two Sum\n// 1. Create an empty hash map\n// 2. Loop through nums\n\n"]);
  } finally {
    await ctx.close();
  }
});

test("extension panel closes with no pill, gives the page its width back, stays closed, and the toolbar button reopens it as it was", async () => {
  const ctx = await launch();
  try {
    await mockApi(ctx, RESTATE);
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("https://leetcode.com/problems/two-sum/");
    const root = page.locator("#nischay-root");
    const panel = root.locator(".panel");
    const pill = root.getByRole("button", { name: "Open Nischay" });
    const htmlWidth = () => page.evaluate(() => document.documentElement.getBoundingClientRect().width);
    // What the toolbar button's handler sends: Playwright can't click the toolbar itself
    const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
    const toolbar = () =>
      worker.evaluate(async () => {
        const c = (globalThis as any).chrome;
        for (const t of await c.tabs.query({})) await c.tabs.sendMessage(t.id, { type: "toggle" }).catch(() => {});
      });

    // Opens docked by default as a non-overlapping side partition
    expect(await htmlWidth()).toBe(1040);
    await root.getByRole("button", { name: "Close" }).click();
    await expect(panel).toBeHidden();
    await expect(pill).toBeHidden();
    expect(await htmlWidth()).toBe(1440);

    await page.reload();
    await expect(root.locator(".mic")).toBeAttached();
    await expect(panel).toBeHidden();
    await expect(pill).toBeHidden();

    await toolbar();
    await expect(panel).toBeVisible();
    expect(await htmlWidth()).toBe(1040); // back as it was: docked
    await toolbar();
    await expect(panel).toBeHidden();
  } finally {
    await ctx.close();
  }
});

test("extension panel docks to the right, narrows the page, resizes 320–720px and remembers it", async () => {
  const ctx = await launch();
  try {
    await mockApi(ctx, RESTATE);
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("https://leetcode.com/problems/two-sum/");
    const root = page.locator("#nischay-root");
    const panel = root.locator(".panel");
    const htmlWidth = () => page.evaluate(() => document.documentElement.getBoundingClientRect().width);

    await expect.poll(async () => (await panel.boundingBox())!).toEqual({ x: 1040, y: 0, width: 400, height: 900 });
    expect(await htmlWidth()).toBe(1040);

    const grip = root.getByRole("separator", { name: "Resize panel" });
    const g = (await grip.boundingBox())!;
    await page.mouse.move(g.x + 2, g.y + g.height / 2);
    await page.mouse.down();
    await page.mouse.move(100, 400); // past the 720px limit
    await page.mouse.up();
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(720);
    expect(await htmlWidth()).toBe(720);
    const g2 = (await grip.boundingBox())!;
    await page.mouse.move(g2.x + 2, g2.y + g2.height / 2);
    await page.mouse.down();
    await page.mouse.move(1400, 400); // past the 320px limit
    await page.mouse.up();
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(320);
    await grip.focus();
    for (let i = 0; i < 25; i++) await page.keyboard.press("ArrowLeft"); // wider from the keyboard too, up to the limit
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(704);

    await page.reload();
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(704);
    expect(await htmlWidth()).toBe(736);

    await root.getByRole("button", { name: "Float as card" }).click();
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(360);
    expect(await htmlWidth()).toBe(1440);
  } finally {
    await ctx.close();
  }
});

test("extension card drags by its header, stays on screen, and minimises to a pill that restores it", async () => {
  const ctx = await launch();
  try {
    await mockApi(ctx, RESTATE);
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("https://leetcode.com/problems/two-sum/");
    const root = page.locator("#nischay-root");
    const panel = root.locator(".panel");
    await expect(root.getByText("Problem samajh aaya?")).toBeVisible();
    await root.getByRole("button", { name: "Float as card" }).click();

    const box = (await panel.boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + 24); // the header's title, not a button
    await page.mouse.down();
    await page.mouse.move(box.x - 480, box.y - 200);
    await page.mouse.up();
    await expect.poll(async () => (await panel.boundingBox())!.x).toBe(box.x - 500);
    expect((await panel.boundingBox())!.y).toBe(box.y - 224);

    await page.mouse.move(box.x - 480, box.y - 200);
    await page.mouse.down();
    await page.mouse.move(-500, -500); // off the top-left: held at the edge
    await page.mouse.up();
    await expect.poll(async () => (await panel.boundingBox())!).toMatchObject({ x: 0, y: 0 });

    await page.reload();
    await expect.poll(async () => (await panel.boundingBox())!).toMatchObject({ x: 0, y: 0 });

    await root.getByRole("button", { name: "Minimise" }).click();
    await expect(panel).toBeHidden();
    await root.getByRole("button", { name: "Open Nischay" }).click();
    await expect(root.getByRole("button", { name: "Open Nischay" })).toBeHidden();
    await expect.poll(async () => (await panel.boundingBox())!).toMatchObject({ x: 0, y: 0, width: 360 });
  } finally {
    await ctx.close();
  }
});

test("isProblemUrl matches only supported problem pages", () => {
  expect(isProblemUrl("https://leetcode.com/problems/two-sum/")).toBe(true);
  expect(isProblemUrl("https://www.hackerrank.com/challenges/solve-me-first/problem")).toBe(true);
  expect(isProblemUrl("https://www.hackerrank.com/contests/w1/challenges/a")).toBe(true);
  expect(isProblemUrl("https://www.codechef.com/problems/TWOSUM")).toBe(true);
  expect(isProblemUrl("https://www.codechef.com/START100/problems/TWOSUM")).toBe(true);

  expect(isProblemUrl("https://leetcode.com/problemset/")).toBe(false);
  expect(isProblemUrl("https://www.codechef.com/blogs/arrays")).toBe(false);
  expect(isProblemUrl("https://example.com/")).toBe(false);
  expect(isProblemUrl("chrome://extensions/")).toBe(false);
  expect(isProblemUrl(undefined)).toBe(false);
});

test("clicking extension on a non-problem page opens the quick-links popup; problem pages clear it and toggle directly", async () => {
  const ctx = await launch();
  try {
    await ctx.route("https://example.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>Example</title>" }));
    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: FAKE_LEETCODE }));
    const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
    const extOrigin = worker.url().replace(/\/[^/]+$/, "");

    const nonProblem = await ctx.newPage();
    await nonProblem.goto("https://example.com/");
    const nonProblemPopup = await worker.evaluate(async () => {
      const c = (globalThis as any).chrome;
      const [tab] = await c.tabs.query({ active: true, currentWindow: true });
      return c.action.getPopup({ tabId: tab.id });
    });
    expect(nonProblemPopup).toBe(`${extOrigin}/popup.html`);

    const popup = await ctx.newPage();
    await popup.goto(`${extOrigin}/popup.html`);
    await expect(popup.getByRole("heading", { name: "Nischay" })).toBeVisible();
    await expect(popup.getByRole("link", { name: /Two Sum/i })).toHaveCount(0);
    await expect(popup.getByRole("link", { name: /LeetCode/i }).first()).toHaveAttribute("href", "https://leetcode.com/problemset/");
    await popup.close();

    const leetcode = await ctx.newPage();
    await leetcode.goto("https://leetcode.com/problems/two-sum/");
    const root = leetcode.locator("#nischay-root");
    await expect(root.locator(".panel")).toBeVisible();
    await expect
      .poll(() =>
        worker.evaluate(async () => {
          const c = (globalThis as any).chrome;
          const [tab] = await c.tabs.query({ active: true, currentWindow: true });
          return c.action.getPopup({ tabId: tab.id });
        }),
      )
      .toBe("");

    await root.getByRole("button", { name: "Close" }).click();
    await expect(root.locator(".panel")).toBeHidden();
    await worker.evaluate(async () => {
      const c = (globalThis as any).chrome;
      const [tab] = await c.tabs.query({ active: true, currentWindow: true });
      await c.tabs.sendMessage(tab.id, { type: "open" });
    });
    await expect(root.locator(".panel")).toBeVisible();
  } finally {
    await ctx.close();
  }
});

test("isInjectableUrl allows http/https sites and rejects browser pages", () => {
  expect(isInjectableUrl("https://www.geeksforgeeks.org/problems/two-sum/1")).toBe(true);
  expect(isInjectableUrl("http://localhost:3000")).toBe(true);
  expect(isInjectableUrl("chrome://extensions/")).toBe(false);
  expect(isInjectableUrl("https://chromewebstore.google.com/")).toBe(false);
  expect(isInjectableUrl("about:blank")).toBe(false);
  expect(isInjectableUrl(undefined)).toBe(false);
});

test("main-world inserts into bundled Monaco (no window.monaco), Ace (no window.ace), CodeMirror 6, and generic textarea", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");

  // 1. Bundled Monaco (like HackerRank: window.monaco absent, editor ref on React fiber)
  await page.setContent(`
    <div id="wrap"><div class="monaco-editor" data-mode-id="python" style="height:400px"></div></div>
    <script>
      window.__monacoEdits = [];
      const editor = {
        getModel: () => ({ getLanguageId: () => "python" }),
        pushUndoStop() {},
        executeEdits(_, edits) { window.__monacoEdits.push(edits[0].text); },
      };
      document.getElementById("wrap").__reactFiber$test = { memoizedState: { memoizedState: { current: editor } } };
    </script>
  `);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Simple Array Sum", steps: ["Sum all elements"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__monacoEdits)).toEqual(["# Problem: Simple Array Sum\n# 1. Sum all elements\n\n"]);

  // 2. Bundled Ace (window.ace absent, el.env.editor present)
  await page.goto("about:blank");
  await page.setContent(`
    <div class="ace_editor" style="height:400px"></div>
    <script>
      window.__aceInserts = [];
      document.querySelector(".ace_editor").env = {
        editor: { session: { getMode: () => ({ $id: "ace/mode/python3" }), insert: (pos, text) => window.__aceInserts.push({ pos, text }) } },
      };
    </script>
  `);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Sum", steps: ["Loop"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__aceInserts)).toEqual([{ pos: { row: 0, column: 0 }, text: "# Problem: Sum\n# 1. Loop\n\n" }]);

  // 3. CodeMirror 6 (.cm-editor with .cm-content cmView.view)
  await page.goto("about:blank");
  await page.setContent(`
    <div class="cm-editor" style="height:400px"><div class="cm-content" data-language="cpp"></div></div>
    <script>
      window.__cm6 = [];
      document.querySelector(".cm-content").cmView = { view: { dispatch: (tr) => window.__cm6.push(tr.changes) } };
    </script>
  `);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Sum", steps: ["Loop"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__cm6)).toEqual([{ from: 0, insert: "// Problem: Sum\n// 1. Loop\n\n" }]);

  // 4. Generic textarea fallback on other coding websites
  await page.goto("about:blank");
  await page.setContent(`<textarea id="code" style="width:400px;height:300px">def solve():\n    pass</textarea>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Sum", steps: ["Loop"] }, "*"));
  await expect(page.locator("#code")).toHaveValue("# Problem: Sum\n# 1. Loop\n\ndef solve():\n    pass");
});

test("generic site: reads problem title & statement and inserts pseudocode into page editor", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");
  await page.setContent(`<!doctype html><title>Array Sum - CustomJudge</title>
    <main>
      <h1>Array Sum</h1>
      <div class="problem-statement">Given an array of integers, find the sum of its elements.</div>
      <textarea id="editor" style="width:500px;height:300px">def solve():\n    pass</textarea>
    </main>`);

  const title = await page.evaluate(() => {
    const h1 = document.querySelector("h1")?.textContent?.trim();
    return h1;
  });
  expect(title).toBe("Array Sum");

  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Array Sum", steps: ["Create total", "Loop"] }, "*"));
  await expect(page.locator("#editor")).toHaveValue("# Problem: Array Sum\n# 1. Create total\n# 2. Loop\n\ndef solve():\n    pass");
});

test("readerFor: reads HackerRank and third-party coding sites without hardcoding LeetCode", async ({ page }) => {
  await page.setContent(`<!doctype html><title>Solve Simple Array Sum | HackerRank</title>
    <h1 class="ui-icon-label">Simple Array Sum</h1>
    <div class="challenge-body-html">Given an array of integers, find the sum of its elements.</div>`);
  const hr = await page.evaluate(() => {
    const title = document.querySelector(".challenge-page-label, h1.ui-icon-label, h1")?.textContent?.trim();
    const statement = document.querySelector(".challenge-body-html")?.textContent?.trim();
    return { title, statement };
  });
  expect(hr).toEqual({ title: "Simple Array Sum", statement: "Given an array of integers, find the sum of its elements." });
  expect(typeof readerFor).toBe("function");
});

test("main-world inserts into real Monaco even when window.monaco is hidden (HackerRank-style bundled Monaco)", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");
  await page.goto("/");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await page.evaluate(() => {
    delete (window as any).monaco;
  });
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Two Sum", steps: ["Create hash map"] }, "*"));
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("# Problem: Two Sum");
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("# 1. Create hash map");
});

test("main-world uses language-specific comments (#, --, //) across HackerRank-style selectors and code (#70)", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");

  // 1. HackerRank-style bundled Monaco without data-mode-id, using Python 3 dropdown & Python code
  await page.setContent(`
    <label>Language <select aria-label="Language"><option selected>Python 3</option><option>Java 15</option></select></label>
    <div id="wrap"><div class="monaco-editor" style="height:400px"><textarea class="inputarea"></textarea></div></div>
    <script>
      window.__pasted = [];
      document.querySelector("textarea.inputarea").addEventListener("paste", (e) => {
        e.preventDefault();
        window.__pasted.push(e.clipboardData.getData("text/plain"));
      });
    </script>
  `);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Compare the Triplets", steps: ["Compare each element"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__pasted)).toEqual(["# Problem: Compare the Triplets\n# 1. Compare each element\n\n"]);

  // 2. Python detected from starter code inside textarea when no selector/attribute exists
  await page.goto("about:blank");
  await page.setContent(`<textarea id="code" style="width:400px;height:300px">def simpleArraySum(ar):\n    # Write your code here\n    pass</textarea>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Simple Array Sum", steps: ["Sum elements"] }, "*"));
  await expect(page.locator("#code")).toHaveValue("# Problem: Simple Array Sum\n# 1. Sum elements\n\ndef simpleArraySum(ar):\n    # Write your code here\n    pass");

  // 3. SQL (MySQL / PostgreSQL) uses -- comments
  await page.goto("about:blank");
  await page.setContent(`
    <select name="language"><option selected>MySQL 8.0</option></select>
    <textarea id="code" style="width:400px;height:300px">SELECT * FROM users;</textarea>
  `);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Query", steps: ["Filter rows"] }, "*"));
  await expect(page.locator("#code")).toHaveValue("-- Problem: Query\n-- 1. Filter rows\n\nSELECT * FROM users;");

  // 4. Rust / C++17 / Java use // comments (Rust must not match R's #)
  await page.goto("about:blank");
  await page.setContent(`
    <div class="cm-editor" style="height:400px"><div class="cm-content" data-language="rust"></div></div>
    <script>
      window.__cm6 = [];
      document.querySelector(".cm-content").cmView = { view: { dispatch: (tr) => window.__cm6.push(tr.changes.insert) } };
    </script>
  `);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Sum", steps: ["Iterate"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__cm6)).toEqual(["// Problem: Sum\n// 1. Iterate\n\n"]);
});

test("main-world language detection edge cases from review (#70)", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");
  const cases: { name: string; html: string; expected: string }[] = [
    { name: "Shell Script label", html: `<select name="language"><option selected>Shell Script</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "#" },
    { name: "unrelated select is ignored", html: `<select name="page"><option selected>Ex 1</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "//" },
    { name: "statement snippet is ignored", html: `<p><code class="language-python">python</code></p><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "//" },
    { name: "Scala def is not Python", html: `<textarea id="code" style="width:400px;height:300px">def solve(n: Int): Int = n</textarea>`, expected: "//" },
    { name: "Go select is not SQL", html: `<textarea id="code" style="width:400px;height:300px">select {\n}</textarea>`, expected: "//" },
    { name: "inherited key is not a language", html: `<select name="language"><option selected>constructor</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "//" },
    { name: "Ex 1 in a language-looking element", html: `<div class="language-tabs">Ex 1</div><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "//" },
    { name: "Python with-statement is not SQL", html: `<textarea id="code" style="width:400px;height:300px">with lock as l:\n    pass</textarea>`, expected: "//" },
    { name: "open menu: picks the selected language", html: `<ul><li class="language-option">C++</li><li class="language-option selected">Python3</li></ul><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "#" },
    { name: "generic aria-label does not block the language select", html: `<select name="language"><option selected>Python 3</option></select><textarea id="code" aria-label="Code editor" style="width:400px;height:300px">x</textarea>`, expected: "#" },
  ];
  for (const c of cases) {
    await page.goto("about:blank");
    await page.setContent(c.html);
    await page.addScriptTag({ content: mainWorld });
    await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
    await expect(page.locator("#code"), c.name).toHaveValue(new RegExp(`^${c.expected} Problem: T\\n${c.expected} 1\\. S`));
  }

  // CodeMirror 5 whose mode is only a MIME string
  await page.goto("about:blank");
  await page.setContent(`<div class="CodeMirror" style="height:200px"></div>`);
  await page.evaluate(() => {
    (window as any).__cm5 = [];
    (document.querySelector(".CodeMirror") as any).CodeMirror = {
      getMode: () => ({}),
      getOption: () => "text/x-python",
      getValue: () => "",
      replaceRange: (t: string) => (window as any).__cm5.push(t),
    };
  });
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__cm5)).toEqual(["# Problem: T\n# 1. S\n\n"]);
});

test("partition layout: 100vw and position:fixed page shells stay on the left without overlapping the side panel (#68)", async () => {
  const ctx = await launch();
  try {
    await ctx.route("https://leetcode.com/problems/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: `<!doctype html><title>1. Two Sum - LeetCode</title>
          <style>
            .ide-fixed { position: fixed; inset: 0; display: flex; }
            .ide-vw { width: 100vw; display: flex; }
            .pane { flex: 1; min-width: 0; }
          </style>
          <div class="ide-fixed"><div class="ide-vw"><div class="pane" data-track-load="description_content">Given an array.</div><div class="pane" id="ed">Editor</div></div></div>
          <div id="own" style="position:absolute;top:0;left:0;width:1300px;max-width:1350px">own</div>
          <div id="drawer" style="position:absolute;top:0;left:1200px;width:200px">drawer</div>`,
      }),
    );

    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("https://leetcode.com/problems/two-sum/");
    const root = page.locator("#nischay-root");
    const panel = root.locator(".panel");
    await expect(panel).toBeVisible();

    // Starts docked as a right-hand partition and constrains 100vw / position:fixed wrappers to <= 1040px
    await expect.poll(async () => (await panel.boundingBox())!).toEqual({ x: 1040, y: 0, width: 400, height: 900 });
    await expect.poll(() => page.locator(".ide-fixed").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBeLessThanOrEqual(1040);
    await expect.poll(() => page.locator(".ide-vw").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBeLessThanOrEqual(1040);
    await expect.poll(() => page.locator("#ed").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBeLessThanOrEqual(1040);

    // A drawer parked off-screen is left alone; content added later is clamped too
    expect(await page.locator("#drawer").evaluate((el) => (el as HTMLElement).style.maxWidth)).toBe("");
    await page.evaluate(() => {
      const d = document.createElement("div");
      d.id = "late";
      d.textContent = "late";
      d.style.cssText = "position:absolute;top:50px;left:0;width:1400px";
      document.body.append(d);
    });
    await expect.poll(() => page.locator("#late").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBeLessThanOrEqual(1040);

    // Floating or closing restores the full 1440px width, and the page's own inline max-width comes back
    await root.getByRole("button", { name: "Float as card" }).click();
    await expect.poll(() => page.locator("#own").evaluate((el) => (el as HTMLElement).style.maxWidth)).toBe("1350px");
    await expect.poll(() => page.locator(".ide-fixed").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1440);
    await expect.poll(() => page.locator(".ide-vw").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1440);

    await root.getByRole("button", { name: "Dock as side panel" }).click();
    await expect.poll(() => page.locator(".ide-fixed").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBeLessThanOrEqual(1040);
  } finally {
    await ctx.close();
  }
});

test("main-world: Rust gets // comments, and an editor in an iframe beats a stray textarea in the page", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");
  await page.setContent(`
    <textarea id="comment" style="width:300px;height:120px"></textarea>
    <iframe id="f" srcdoc="<div id='wrap'><div class='monaco-editor' data-mode-id='rust' style='height:400px'></div></div><script>
      window.__edits = [];
      document.getElementById('wrap').__reactFiber$t = { memoizedState: { memoizedState: { current: {
        getModel: () => ({ getLanguageId: () => 'rust' }), pushUndoStop() {}, executeEdits(_, e) { window.__edits.push(e[0].text); } } } } };
    </script>"></iframe>`);
  await page.locator("#f").evaluate((f: HTMLIFrameElement) => new Promise((ok) => (f.contentDocument?.readyState === "complete" ? ok(0) : f.addEventListener("load", () => ok(0)))));
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "Sum", steps: ["Loop"] }, "*"));
  await expect.poll(() => page.locator("#f").evaluate((f: HTMLIFrameElement) => (f.contentWindow as any).__edits[0])).toBe("// Problem: Sum\n// 1. Loop\n\n");
  await expect(page.locator("#comment")).toHaveValue("");
});

test("main-world: page selectors handle nested labels, class-matched <select>, and iframe host selects (#79)", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");
  const cases: { name: string; html: string; expected: string }[] = [
    {
      name: "nested .language-selector > .language-value",
      html: `<div class="language-selector"><span class="language-value">Python 3</span></div><textarea id="code" style="width:400px;height:300px">x</textarea>`,
      expected: "#",
    },
    {
      name: "open menu with multiple unselected languages still does not guess",
      html: `<ul class="language-menu"><li class="language-option">C++</li><li class="language-option">Python 3</li></ul><textarea id="code" style="width:400px;height:300px">x</textarea>`,
      expected: "//",
    },
    {
      name: "<select class='language-select'> with multiple options",
      html: `<select class="language-select"><option selected>Python 3</option><option>C++</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`,
      expected: "#",
    },
  ];
  for (const c of cases) {
    await page.goto("about:blank");
    await page.setContent(c.html);
    await page.addScriptTag({ content: mainWorld });
    await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
    await expect(page.locator("#code"), c.name).toHaveValue(`${c.expected} Problem: T\n${c.expected} 1. S\n\nx`);
  }

  // Editor inside <iframe> inherits top-level <select name="language">
  await page.goto("about:blank");
  await page.setContent(`
    <select name="language"><option selected>Python 3</option><option>C++</option></select>
    <iframe id="f" srcdoc="<textarea id='code' style='width:400px;height:300px'>x</textarea>"></iframe>`);
  await page.locator("#f").evaluate((f: HTMLIFrameElement) => new Promise((ok) => (f.contentDocument?.readyState === "complete" ? ok(0) : f.addEventListener("load", () => ok(0)))));
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
  await expect.poll(() => page.locator("#f").evaluate((f: HTMLIFrameElement) => (f.contentDocument!.getElementById("code") as HTMLTextAreaElement).value)).toBe("# Problem: T\n# 1. S\n\nx");

  // Iframe's own selector still takes precedence over top-level selector
  await page.goto("about:blank");
  await page.setContent(`
    <select name="language"><option selected>Python 3</option></select>
    <iframe id="f" srcdoc="<select name='language'><option selected>Lua</option></select><textarea id='code' style='width:400px;height:300px'>x</textarea>"></iframe>`);
  await page.locator("#f").evaluate((f: HTMLIFrameElement) => new Promise((ok) => (f.contentDocument?.readyState === "complete" ? ok(0) : f.addEventListener("load", () => ok(0)))));
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
  await expect.poll(() => page.locator("#f").evaluate((f: HTMLIFrameElement) => (f.contentDocument!.getElementById("code") as HTMLTextAreaElement).value)).toBe("-- Problem: T\n-- 1. S\n\nx");
});

test("main-world: Monaco skips hidden editors and lets data-mode-id override plaintext (#79)", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");

  // 1. win.monaco.editor.getEditors() skips hidden editors (display: none and visibility: hidden)
  await page.setContent(`
    <div id="hidden-disp" style="display:none;height:800px"></div>
    <div id="hidden-vis" style="visibility:hidden;width:600px;height:700px"></div>
    <div id="visible" data-mode-id="python" style="width:600px;height:400px"></div>
    <script>
      window.__edits = [];
      window.monaco = {
        editor: {
          getEditors: () => [
            { getDomNode: () => document.getElementById("hidden-disp"), getLayoutInfo: () => ({ height: 800 }), getModel: () => ({ getLanguageId: () => "cpp" }), pushUndoStop() {}, executeEdits() { window.__edits.push("HIDDEN"); } },
            { getDomNode: () => document.getElementById("hidden-vis"), getLayoutInfo: () => ({ height: 700 }), getModel: () => ({ getLanguageId: () => "cpp" }), pushUndoStop() {}, executeEdits() { window.__edits.push("HIDDEN"); } },
            { getDomNode: () => document.getElementById("visible"), getLayoutInfo: () => ({ height: 400 }), getModel: () => ({ getLanguageId: () => "python" }), pushUndoStop() {}, executeEdits(_, e) { window.__edits.push(e[0].text); } },
          ],
        },
      };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__edits)).toEqual(["# Problem: T\n# 1. S\n\n"]);

  // 2. model.getLanguageId() === "plaintext" does not block data-mode-id (direct or nested)
  await page.goto("about:blank");
  await page.setContent(`
    <div id="ed-root" style="width:600px;height:400px"><div data-mode-id="python"></div></div>
    <script>
      window.__edits = [];
      window.monaco = {
        editor: {
          getEditors: () => [
            { getDomNode: () => document.getElementById("ed-root"), getLayoutInfo: () => ({ height: 400 }), getModel: () => ({ getLanguageId: () => "plaintext" }), pushUndoStop() {}, executeEdits(_, e) { window.__edits.push(e[0].text); } },
          ],
        },
      };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__edits)).toEqual(["# Problem: T\n# 1. S\n\n"]);
});

test("main-world: heuristics handle Python shebang, Bash local, sorted .view-line, and aliases (#79)", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");
  const cases: { name: string; html: string; expected: string; code?: string }[] = [
    { name: "Python shebang #!/usr/bin/env python3", html: `<textarea id="code" style="width:400px;height:300px">#!/usr/bin/env python3\nprint("hi")</textarea>`, expected: "#", code: `#!/usr/bin/env python3\nprint("hi")` },
    { name: "single-line Bash fn() { local x=1; }", html: `<textarea id="code" style="width:400px;height:300px">fn() { local x=1; }</textarea>`, expected: "#", code: `fn() { local x=1; }` },
    { name: "multiline Bash fn() { local x=1; }", html: `<textarea id="code" style="width:400px;height:300px">fn() {\n  local x=1;\n}</textarea>`, expected: "#", code: `fn() {\n  local x=1;\n}` },
    { name: "JavaScript function is not misclassified as Bash", html: `<textarea id="code" style="width:400px;height:300px">function solve() {\n  return 1;\n}</textarea>`, expected: "//", code: `function solve() {\n  return 1;\n}` },
    { name: "Lua local assignment still uses --", html: `<textarea id="code" style="width:400px;height:300px">local x = 1\nreturn x</textarea>`, expected: "--", code: `local x = 1\nreturn x` },
    { name: "alias Oracle", html: `<select name="language"><option selected>Oracle</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "--" },
    { name: "alias VB", html: `<select name="language"><option selected>VB</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "'" },
    { name: "alias VB.NET", html: `<select name="language"><option selected>VB.NET</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "'" },
    { name: "alias Visual Basic", html: `<select name="language"><option selected>Visual Basic</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "'" },
    { name: "alias Common Lisp", html: `<select name="language"><option selected>Common Lisp</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: ";" },
    { name: "alias common-lisp", html: `<select name="language"><option selected>common-lisp</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: ";" },
    { name: "alias Tcl", html: `<select name="language"><option selected>Tcl</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "#" },
    { name: "alias Dockerfile", html: `<select name="language"><option selected>Dockerfile</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "#" },
    { name: "alias TOML", html: `<select name="language"><option selected>TOML</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "#" },
    { name: "alias PYTH 3", html: `<select name="language"><option selected>PYTH 3</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`, expected: "#" },
  ];
  for (const c of cases) {
    await page.goto("about:blank");
    await page.setContent(c.html);
    await page.addScriptTag({ content: mainWorld });
    await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
    await expect(page.locator("#code"), c.name).toHaveValue(`${c.expected} Problem: T\n${c.expected} 1. S\n\n${c.code ?? "x"}`);
  }

  // CodeMirror 5 text/x-rsrc MIME mode -> #
  await page.goto("about:blank");
  await page.setContent(`<div class="CodeMirror" style="height:200px"></div>`);
  await page.evaluate(() => {
    (window as any).__cm5 = [];
    (document.querySelector(".CodeMirror") as any).CodeMirror = {
      getMode: () => ({}),
      getOption: () => "text/x-rsrc",
      getValue: () => "",
      replaceRange: (t: string) => (window as any).__cm5.push(t),
    };
  });
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__cm5)).toEqual(["# Problem: T\n# 1. S\n\n"]);

  // Out-of-order .view-line style.top elements still put top-of-file lines within the 2,000-char heuristic window
  await page.goto("about:blank");
  await page.setContent(`
    <div class="monaco-editor" style="width:600px;height:400px">
      <textarea class="inputarea"></textarea>
      <div class="view-lines">
        <div class="view-line" style="top:400px">${"x = 1; ".repeat(400)}</div>
        <div class="view-line" style="top:0px">#!/usr/bin/env python3</div>
        <div class="view-line" style="top:20px">def solve():</div>
      </div>
    </div>
    <script>
      window.__pasted = [];
      document.querySelector("textarea.inputarea").addEventListener("paste", (e) => {
        e.preventDefault();
        window.__pasted.push(e.clipboardData.getData("text/plain"));
      });
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
  await expect.poll(() => page.evaluate(() => (window as any).__pasted)).toEqual(["# Problem: T\n# 1. S\n\n"]);
});
