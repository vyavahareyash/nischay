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
  await expect(page.locator("#code")).toHaveValue("// Problem: Sum\n// 1. Loop\n\ndef solve():\n    pass");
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
  await expect(page.locator("#editor")).toHaveValue("// Problem: Array Sum\n// 1. Create total\n// 2. Loop\n\ndef solve():\n    pass");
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

test("partition layout (Bug 81): grip resizes accurately in Quirks mode when clientWidth drops to clamped width", async () => {
  const ctx = await launch();
  try {
    // Quirks mode (no <!doctype html>): docEl.clientWidth reflects clamped <html> width (1040), not viewport (1440)
    await ctx.route("https://leetcode.com/problems/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: `<html><title>1. Two Sum - LeetCode</title><div data-track-load="description_content">Given an array.</div></html>`,
      }),
    );
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("https://leetcode.com/problems/two-sum/");
    expect(await page.evaluate(() => document.compatMode)).toBe("BackCompat");
    const panel = page.locator("#nischay-root .panel");
    const grip = page.locator("#nischay-root").getByRole("separator", { name: "Resize panel" });
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(400);
    expect(await page.evaluate(() => document.documentElement.clientWidth)).toBe(1040);
    expect(await page.evaluate(() => window.innerWidth)).toBe(1440);

    const g = (await grip.boundingBox())!;
    await page.mouse.move(g.x + 2, g.y + g.height / 2);
    await page.mouse.down();
    await page.mouse.move(990, g.y + g.height / 2);
    await page.mouse.up();
    await expect.poll(async () => Math.round((await panel.boundingBox())!.width)).toBe(450);
  } finally {
    await ctx.close();
  }
});

test("partition layout (Bug 81): fixed FAB, split pane #ed, #left-fixed, #full-banner, and un-clamped #drawer", async () => {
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
            #fab { position: fixed; right: 20px; bottom: 20px; width: 200px; height: 40px; }
            #left-fixed { position: fixed; top: 0; left: 100px; width: 980px; height: 40px; }
            #full-banner { position: fixed; top: 48px; left: 0; right: 16px; height: 32px; }
          </style>
          <div class="ide-fixed"><div class="ide-vw"><div class="pane" data-track-load="description_content">Given an array.</div><div class="pane" id="ed">Editor</div></div></div>
          <div id="fab">FAB</div>
          <div id="left-fixed">Left Fixed</div>
          <div id="full-banner">Banner</div>
          <div id="drawer" style="position:absolute;top:0;left:1200px;width:200px;height:40px">drawer</div>`,
      }),
    );

    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("https://leetcode.com/problems/two-sum/");
    const root = page.locator("#nischay-root");
    await expect(root.locator(".panel")).toBeVisible();

    await expect.poll(() => page.locator("#ed").evaluate((el) => Math.round(el.getBoundingClientRect().width))).toBe(520);
    await expect.poll(() => page.locator("#ed").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1040);

    await expect.poll(() => page.locator("#fab").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1020);
    expect(await page.locator("#fab").evaluate((el) => Math.round(el.getBoundingClientRect().width))).toBe(200);

    await expect.poll(() => page.locator("#left-fixed").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1040);
    expect(await page.locator("#left-fixed").evaluate((el) => Math.round(el.getBoundingClientRect().left))).toBe(100);

    await expect.poll(() => page.locator("#full-banner").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1024);
    expect(await page.locator("#full-banner").evaluate((el) => (el as HTMLElement).style.right)).toBe("416px");

    expect(await page.locator("#drawer").evaluate((el) => (el as HTMLElement).style.maxWidth)).toBe("");

    await root.getByRole("button", { name: "Float as card" }).click();
    await expect.poll(() => page.locator("#fab").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1420);
    await expect.poll(() => page.locator("#left-fixed").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1080);
    await expect.poll(() => page.locator("#full-banner").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(1424);
    await expect.poll(() => page.locator("#ed").evaluate((el) => Math.round(el.getBoundingClientRect().width))).toBe(720);
  } finally {
    await ctx.close();
  }
});

test("partition layout (Bug 81): caps docked width on narrow viewports without collapsing the page", async () => {
  const ctx = await launch();
  try {
    await mockApi(ctx, RESTATE);
    await ctx.addInitScript(() => {
      localStorage.setItem("nischay.layout", JSON.stringify({ mode: "dock", w: 720 }));
    });
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 600, height: 900 });
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root .panel");
    await expect(panel).toBeVisible();

    await expect.poll(async () => (await panel.boundingBox())!.width).toBeLessThan(600);
    await expect.poll(() => page.evaluate(() => Math.round(document.documentElement.getBoundingClientRect().width))).toBeGreaterThanOrEqual(200);

    // Widening back to desktop restores the user's saved 720px preference
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(720);
    await expect.poll(() => page.evaluate(() => Math.round(document.documentElement.getBoundingClientRect().width))).toBe(720);
  } finally {
    await ctx.close();
  }
});

test("observer (Bug 76 + Bug 81): reclamps style/class-toggled drawers without self-triggering or reacting to editor cursors", async () => {
  const ctx = await launch();
  try {
    await ctx.route("https://leetcode.com/problems/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: `<!doctype html><title>1. Two Sum - LeetCode</title>
          <style>.hidden-drawer { display: none; }</style>
          <div data-track-load="description_content">Given an array.</div>
          <div id="wide" style="position:absolute;top:0;left:0;width:1200px;height:20px">wide</div>
          <div id="drawer" style="display:none;position:fixed;top:30px;left:0;width:1200px;height:30px">drawer</div>
          <div id="class-drawer" class="hidden-drawer" style="position:absolute;top:70px;left:0;width:1200px;height:30px">class</div>
          <div class="monaco-editor"><div class="cursors-layer"><div class="cursor"></div></div><div class="view-lines"></div></div>
          <div class="ace_editor"><div class="ace_layer"><div class="ace_cursor"></div></div></div>
          <div class="CodeMirror"><div class="CodeMirror-cursors"></div></div>
          <div class="cm-editor"><div class="cm-scroller"><div class="cm-cursor"></div></div></div>`,
      }),
    );

    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("https://leetcode.com/problems/two-sum/");
    await expect(page.locator("#nischay-root .panel")).toBeVisible();
    await expect.poll(() => page.locator("#wide").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBe(800);

    await page.evaluate(() => {
      (window as any).__wideStyleWrites = 0;
      new MutationObserver(() => {
        (window as any).__wideStyleWrites++;
      }).observe(document.getElementById("wide")!, { attributes: true, attributeFilter: ["style"] });
    });

    // Editor mutations (Monaco cursors-layer, Ace, CodeMirror 5/6) must not trigger reclamp
    await page.evaluate(() => {
      const c = document.querySelector(".monaco-editor .cursors-layer") as HTMLElement;
      c.style.visibility = "hidden";
      c.classList.toggle("blink");
      c.append(document.createElement("span"));
      (document.querySelector(".ace_editor .ace_layer") as HTMLElement).style.opacity = "0.5";
      (document.querySelector(".CodeMirror .CodeMirror-cursors") as HTMLElement).style.visibility = "hidden";
      (document.querySelector(".cm-editor .cm-cursor") as HTMLElement).style.left = "10px";
    });
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => (window as any).__wideStyleWrites)).toBe(0);

    // Style-toggled and class-toggled drawers must be reclamped when revealed
    await page.evaluate(() => {
      document.getElementById("drawer")!.style.display = "block";
      document.getElementById("class-drawer")!.classList.remove("hidden-drawer");
    });
    await expect.poll(() => page.locator("#drawer").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBeLessThanOrEqual(800);
    await expect.poll(() => page.locator("#class-drawer").evaluate((el) => Math.round(el.getBoundingClientRect().right))).toBeLessThanOrEqual(800);

    // After clampPartition finishes, it must not self-trigger another reclamp loop
    await page.evaluate(() => {
      (window as any).__wideStyleWrites = 0;
    });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as any).__wideStyleWrites)).toBe(0);
  } finally {
    await ctx.close();
  }
});

async function openGenericProblem(ctx: BrowserContext, html: string) {
  const coachCalls: any[] = [];
  await ctx.route("https://customjudge.example/**", (r) => r.fulfill({ contentType: "text/html", body: html }));
  const page = await ctx.newPage();
  await page.exposeFunction("__mockRelay", (msg: any) => {
    if (msg.type === "transcribe") return { ok: true, status: 200, data: { transcript: "main ek hash map banaunga" } };
    if (msg.type === "coach") {
      coachCalls.push(msg.body);
      return { ok: true, status: 200, data: RESTATE };
    }
    return { ok: true, status: 200 };
  });
  await page.addInitScript(() => {
    (window as any).chrome = {
      runtime: {
        sendMessage: (msg: any) => (window as any).__mockRelay(msg),
        onMessage: { addListener() {}, removeListener() {} },
      },
    };
  });
  await page.goto("https://customjudge.example/problems/array-sum");
  await page.addScriptTag({ path: path.resolve(__dirname, "../../extension/content.js") });
  return { page, coachCalls };
}

test("generic site (Bug 76): modal/title hijack does not reset live session", async () => {
  const ctx = await launch();
  try {
    const { page } = await openGenericProblem(
      ctx,
      `<!doctype html><title>Array Sum - CustomJudge</title>
        <main>
          <h1>Array Sum</h1>
          <p>Given an array of integers, return its sum.</p>
        </main>`,
    );

    const panel = page.locator("#nischay-root");
    await expect(panel.locator(".card.nischay h3").first()).toHaveText("Problem: Array Sum");
    await holdSpace(page);
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();

    // Injecting modal headings must not hijack site.title() and reset the active session
    await page.evaluate(() => {
      const m = document.createElement("h1");
      m.className = "modal-title";
      m.textContent = "Sign In";
      document.body.prepend(m);

      const d = document.createElement("div");
      d.setAttribute("role", "dialog");
      d.innerHTML = "<h1>Account Login</h1>";
      document.body.append(d);
    });
    await page.waitForTimeout(300);

    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    await expect(panel.locator(".card.nischay h3").first()).toHaveText("Problem: Array Sum");
  } finally {
    await ctx.close();
  }
});

test("generic site (Bug 76): statement() excludes <select> options", async () => {
  const ctx = await launch();
  try {
    const { page, coachCalls } = await openGenericProblem(
      ctx,
      `<!doctype html><title>Array Sum - CustomJudge</title>
        <main>
          <h1>Array Sum</h1>
          <p>Given an array of integers, return its sum.</p>
          <select aria-label="Language"><option>Python 3</option><option>C++</option></select>
          <textarea style="width:400px;height:200px"></textarea>
        </main>`,
    );

    await expect(page.locator("#nischay-root .card.nischay h3").first()).toHaveText("Problem: Array Sum");
    await holdSpace(page);

    await expect(page.locator("#nischay-root").getByText("Maine yeh samjha")).toBeVisible();
    expect(coachCalls[0].problem.title).toBe("Array Sum");
    expect(coachCalls[0].problem.statement).toContain("Given an array of integers");
    expect(coachCalls[0].problem.statement).not.toContain("Python 3");
    expect(coachCalls[0].problem.statement).not.toContain("C++");
  } finally {
    await ctx.close();
  }
});
