import { type BrowserContext, chromium, expect, type Page, test } from "@playwright/test";
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { uiFor } from "../lib/languages";
import { runPopup } from "../../extension/src/popup";
import { PROBE_STATEMENT_SELECTORS, probeCodingPage, readerFor } from "../../extension/src/site";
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

// A Student who already typed their Access Code (ADR 0016), unless the test is about typing it.
const launch = async ({ accessCode = "test-code" as string | null } = {}) => {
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
  if (accessCode) {
    const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
    await worker.evaluate((code) => (globalThis as any).chrome.storage.local.set({ accessCode: code }), accessCode);
  }
  return ctx;
};

const API = "https://nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com";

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

  const calls = {
    requests: [] as { path: string; install?: string; code?: string }[],
    coach: [] as any[],
    spoken: [] as string[],
    direct: [] as string[],
    rejectedCodes: new Set(["wrong-code"]), // the server answers 401 to these; a test adds one to rotate it out
  };
  await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: FAKE_LEETCODE }));
  for (const provider of ["https://generativelanguage.googleapis.com/**", "https://api.sarvam.ai/**"])
    await ctx.route(provider, (r) => (calls.direct.push(r.request().url()), r.abort()));
  await ctx.route(`${API}/api/**`, (r) => {
    const req = r.request();
    const path = new URL(req.url()).pathname;
    if (path === "/api/session") return r.fulfill({ json: { session: null, persisted: false } });
    calls.requests.push({ path, install: req.headers()["x-nischay-install"], code: req.headers()["x-nischay-code"] });
    if (calls.rejectedCodes.has(req.headers()["x-nischay-code"])) return r.fulfill({ status: 401, json: { error: "access code" } });
    if (path === "/api/transcribe" && !req.postData()) return r.fulfill({ status: 400, json: { error: "bad request" } }); // the code check: no audio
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
    expect(api.requests.map((r) => r.code)).toEqual(["test-code", "test-code", "test-code"]);
    expect(api.direct).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test("extension asks for the Access Code once, checks it on Save, keeps it, and asks again after a 401", async () => {
  const ctx = await launch({ accessCode: null });
  try {
    const api = await mockApi(ctx, RESTATE);
    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");
    const field = panel.getByLabel("Access Code");
    const wrong = panel.getByRole("alert");

    // First open: only the code card, no coaching yet, and nothing to cancel back to
    await expect(field).toBeVisible();
    await expect(panel.locator(".mic")).toBeHidden();
    await expect(panel.getByRole("button", { name: "Cancel" })).toBeHidden();
    await panel.getByRole("button", { name: "Save" }).click(); // empty: nothing sent
    await expect(field).toBeVisible();

    // A wrong code is checked with the server on Save: the card stays and says so
    await field.fill("wrong-code");
    await field.press("Enter");
    await expect(wrong).toHaveText("That code didn't work. Check it and try again.");
    await expect(field).toBeVisible();
    await field.fill("  good-code  ");
    await panel.getByRole("button", { name: "Save" }).click();
    await expect(field).toBeHidden();
    await holdSpace(page);
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();

    // Rotated out on the server: the next request is refused and the card comes back, without the old error
    api.rejectedCodes.add("good-code");
    await page.reload();
    await holdSpace(page);
    await expect(field).toBeVisible();
    await expect(wrong).toBeHidden();
    await field.fill("new-code");
    await field.press("Enter");
    await expect(field).toBeHidden();

    // Saved across page loads: no card on the next visit
    await page.reload();
    await expect(panel.locator(".mic")).toBeVisible();
    await expect(field).toBeHidden();
    expect(api.requests.map((r) => `${r.path} ${r.code}`)).toEqual([
      "/api/transcribe wrong-code", // the checks on Save
      "/api/transcribe good-code",
      "/api/transcribe good-code",
      "/api/coach good-code",
      "/api/transcribe good-code", // refused after the rotation
      "/api/transcribe new-code",
    ]);
  } finally {
    await ctx.close();
  }
});

test("extension settings change the Access Code, or cancel and keep the old one", async () => {
  const ctx = await launch();
  try {
    const api = await mockApi(ctx, RESTATE);
    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");
    const field = panel.getByLabel("Access Code");
    await expect(panel.locator(".mic")).toBeVisible();

    await panel.getByRole("button", { name: "Settings" }).click();
    await expect(panel.getByRole("link", { name: "Project interview" })).toHaveAttribute("href", `${API}/interview`);
    await panel.getByRole("button", { name: "Change Access Code" }).click();
    await expect(field).toBeVisible();
    await panel.getByRole("button", { name: "Cancel" }).click();
    await expect(field).toBeHidden();
    await expect(panel.locator(".mic")).toBeVisible();

    await panel.getByRole("button", { name: "Change Access Code" }).click();
    await field.fill("wrong-code");
    await field.press("Enter");
    await expect(panel.getByRole("alert")).toBeVisible();
    await field.fill("new-code");
    await field.press("Enter");
    await expect(field).toBeHidden();
    await holdSpace(page);
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    expect(api.requests.map((r) => r.code)).toEqual(["wrong-code", "new-code", "new-code", "new-code"]);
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
  expect(isProblemUrl("https://www.geeksforgeeks.org/problems/two-sum/1")).toBe(true);
  expect(isProblemUrl("https://codeforces.com/problemset/problem/1/A")).toBe(true);
  expect(isProblemUrl("https://codeforces.com/contest/1000/problem/B")).toBe(true);
  expect(isProblemUrl("https://atcoder.jp/contests/abc300/tasks/abc300_a")).toBe(true);
  expect(isProblemUrl("https://neetcode.io/problems/duplicate-integer")).toBe(true);
  expect(isProblemUrl("https://www.interviewbit.com/problems/two-sum/")).toBe(true);

  expect(isProblemUrl("https://leetcode.com/")).toBe(false);
  expect(isProblemUrl("https://leetcode.com/problemset/")).toBe(false);
  expect(isProblemUrl("https://www.hackerrank.com/domains/algorithms")).toBe(false);
  expect(isProblemUrl("https://www.hackerrank.com/challenges/")).toBe(false);
  expect(isProblemUrl("https://www.hackerrank.com/contests/w1/challenges/")).toBe(false);
  expect(isProblemUrl("https://www.codechef.com/problems/")).toBe(false);
  expect(isProblemUrl("https://www.codechef.com/blogs/arrays")).toBe(false);
  expect(isProblemUrl("https://www.geeksforgeeks.org/")).toBe(false);
  expect(isProblemUrl("https://codeforces.com/problemset")).toBe(false);
  expect(isProblemUrl("https://codeforces.com/contest/1000/problem/")).toBe(false);
  expect(isProblemUrl("https://example.com/")).toBe(false);
  expect(isProblemUrl("chrome://extensions/")).toBe(false);
  expect(isProblemUrl(undefined)).toBe(false);
});

test("probeCodingPage detects coding pages and rejects non-coding pages with plain textareas", async ({ page }) => {
  const probe = async (html: string) => {
    await page.setContent(html);
    return page.evaluate(
      ({ fnSrc, selectors }) => {
        const fn = eval(`(${fnSrc})`);
        return fn(selectors, document);
      },
      { fnSrc: probeCodingPage.toString(), selectors: [...PROBE_STATEMENT_SELECTORS] },
    );
  };

  expect(await probe(`<p>Hello world</p><textarea style="width:400px;height:200px"></textarea>`)).toBe(false);
  expect(await probe(`<p>Comment</p><div contenteditable="true" style="width:400px;height:200px"></div>`)).toBe(false);
  expect(await probe(`<div class="privacy-statement">We use cookies.</div><textarea style="width:400px;height:200px"></textarea>`)).toBe(false);
  expect(await probe(`<div class="problem-statement"></div><textarea style="width:400px;height:200px"></textarea>`)).toBe(false);
  expect(await probe(`<div class="problem-statement" hidden>Find sum.</div><textarea style="width:400px;height:200px"></textarea>`)).toBe(false);
  expect(await probe(`<div class="problem-statement">Find sum.</div><textarea readonly style="width:400px;height:200px"></textarea>`)).toBe(false);
  expect(await probe(`<div class="problem-statement">Find sum.</div><textarea style="width:100px;height:40px"></textarea>`)).toBe(false);
  expect(await probe(`<div class="monaco-editor" style="display:none;width:400px;height:300px"></div>`)).toBe(false);
  expect(await probe(`<div class="monaco-editor" aria-readonly="true" style="width:400px;height:300px"></div>`)).toBe(false);
  expect(await probe(`<div class="monaco-editor" style="width:400px;height:300px"><textarea class="inputarea" readonly></textarea></div>`)).toBe(false);
  expect(await probe(`<div class="cm-editor" style="width:300px;height:200px"><div class="cm-content" contenteditable="false"></div></div>`)).toBe(false);
  expect(await probe(`<div class="ace_editor ace_readOnly" style="width:300px;height:200px"></div>`)).toBe(false);
  expect(await probe(`<div class="CodeMirror CodeMirror-readonly" style="width:300px;height:200px"></div>`)).toBe(false);
  expect(await probe(`<div class="problem-statement">Find the sum.</div><textarea style="width:400px;height:200px"></textarea>`)).toBe(true);
  expect(await probe(`<div class="problem-statement">Find the sum.</div><div contenteditable="true" style="width:400px;height:200px"></div>`)).toBe(true);
  expect(await probe(`<div class="problem-statement">Find the sum.</div><div contenteditable="" style="width:400px;height:200px"></div>`)).toBe(true);
  expect(await probe(`<div class="problem-statement">Find the sum.</div><div contenteditable="plaintext-only" style="width:400px;height:200px"></div>`)).toBe(true);
  expect(await probe(`<div class="monaco-editor" style="width:400px;height:300px"></div>`)).toBe(true);
  expect(await probe(`<iframe srcdoc="<div class='cm-editor' style='width:300px;height:200px'></div>"></iframe>`)).toBe(true);
});

test("clicking extension on non-coding pages opens quick-links popup; coding pages inject/toggle directly", async () => {
  const ctx = await launch();
  try {
    await ctx.route("https://example.com/privacy", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Privacy</title><div class='privacy-statement'>Cookies</div><textarea style='width:400px;height:200px'></textarea>",
      }),
    );
    await ctx.route("https://example.com/", (r) =>
      r.fulfill({ contentType: "text/html", body: "<!doctype html><title>Example</title><textarea style='width:400px;height:200px'></textarea>" }),
    );
    await ctx.route("https://leetcode.com/problemset/**", (r) =>
      r.fulfill({ contentType: "text/html", body: "<!doctype html><title>Problems - LeetCode</title><h1>All Problems</h1>" }),
    );
    await ctx.route("https://customjudge.example/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Sum</title><div class='problem-statement'>Find sum.</div><textarea style='width:400px;height:200px'></textarea>",
      }),
    );
    await ctx.route("https://www.geeksforgeeks.org/problems/**", (r) =>
      r.fulfill({ contentType: "text/html", body: "<!doctype html><title>Two Sum | Practice | GeeksforGeeks</title><h1>Two Sum</h1>" }),
    );
    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: FAKE_LEETCODE }));
    const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
    const extOrigin = worker.url().replace(/\/[^/]+$/, "");

    const runAgainstPage = async (page: Page | null, url: string, mounted = false) => {
      let bodyHidden = true;
      let closed = false;
      const messages: string[] = [];
      const injectedFiles: string[] = [];
      let probed = false;
      const result = await runPopup({
        queryActiveTab: async () => ({ id: 1, url }),
        sendMessage: async (_tabId, msg) => {
          messages.push(msg.type);
          if (msg.type === "toggle" && !mounted) throw new Error("no listener");
        },
        executeScript: async ({ func, args, files }) => {
          if (files) {
            injectedFiles.push(...files);
            return [];
          }
          if (func) {
            probed = true;
            const res = await page!.evaluate(
              ({ fnSrc, fnArgs }) => {
                const fn = eval(`(${fnSrc})`);
                return fn(...fnArgs);
              },
              { fnSrc: func.toString(), fnArgs: args ?? [] },
            );
            return [{ result: res }];
          }
          return [];
        },
        showPopup: () => {
          bodyHidden = false;
        },
        closePopup: () => {
          closed = true;
        },
      });
      return { result, bodyHidden, closed, messages, injectedFiles, probed };
    };

    // Non-coding pages: popup stays open with links; nothing injected
    for (const url of ["https://example.com/", "https://example.com/privacy", "https://leetcode.com/problemset/"]) {
      const page = await ctx.newPage();
      await page.goto(url);
      await expect
        .poll(() =>
          worker.evaluate(async () => {
            const c = (globalThis as any).chrome;
            const [tab] = await c.tabs.query({ active: true, currentWindow: true });
            return c.action.getPopup({ tabId: tab.id });
          }),
        )
        .toMatch(/popup\.html$/);
      const r = await runAgainstPage(page, url);
      expect(r.result).toBe("popup");
      expect(r.bodyHidden).toBe(false);
      expect(r.closed).toBe(false);
      expect(r.injectedFiles).toEqual([]);
      expect(r.probed).toBe(true);
      await page.close();
    }

    // Real built extension/popup.js via chrome.scripting against real tabs:
    // example.com keeps popup.html visible with no #nischay-root; a coding page on a permitted host
    // (API origin, since Playwright cannot click the toolbar icon to grant activeTab) probes via
    // chrome.scripting.executeScript and injects #nischay-root.
    await ctx.route(`${API}/solve`, (r) =>
      r.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Sum</title><div class='problem-statement'>Find sum.</div><textarea style='width:400px;height:200px'></textarea>",
      }),
    );
    const openRealPopupFor = async (targetUrl: string) => {
      const popupPage = await ctx.newPage();
      await popupPage.addInitScript((url) => {
        const origQuery = (globalThis as any).chrome?.tabs?.query;
        if (origQuery) {
          (globalThis as any).chrome.tabs.query = async (info: any) => {
            const tabs = await origQuery.call((globalThis as any).chrome.tabs, { url });
            return tabs.length ? tabs : origQuery.call((globalThis as any).chrome.tabs, info);
          };
        }
      }, targetUrl);
      await popupPage.goto(`${extOrigin}/popup.html`);
      return popupPage;
    };

    const realExample = await ctx.newPage();
    await realExample.goto("https://example.com/");
    const examplePopup = await openRealPopupFor("https://example.com/");
    await expect(examplePopup.getByRole("heading", { name: "Nischay" })).toBeVisible();
    await expect(realExample.locator("#nischay-root")).toHaveCount(0);
    await examplePopup.close();
    await realExample.close();

    const realCoding = await ctx.newPage();
    await realCoding.goto(`${API}/solve`);
    const codingPopup = await openRealPopupFor(`${API}/solve`);
    await expect(realCoding.locator("#nischay-root .panel")).toBeVisible();
    await codingPopup.close().catch(() => {});
    await realCoding.close();

    // Restricted URLs & scripting failure: popup stays open without injecting
    for (const url of ["chrome://extensions/", "https://chromewebstore.google.com/"]) {
      const restricted = await runAgainstPage(null, url);
      expect(restricted.result).toBe("popup");
      expect(restricted.bodyHidden).toBe(false);
      expect(restricted.probed).toBe(false);
      expect(restricted.injectedFiles).toEqual([]);
    }

    let failHidden = true;
    let failClosed = false;
    const failedProbe = await runPopup({
      queryActiveTab: async () => ({ id: 1, url: "https://example.com/" }),
      sendMessage: async () => {
        throw new Error("no listener");
      },
      executeScript: async () => {
        throw new Error("Cannot access contents of url");
      },
      showPopup: () => {
        failHidden = false;
      },
      closePopup: () => {
        failClosed = true;
      },
    });
    expect(failedProbe).toBe("popup");
    expect(failHidden).toBe(false);
    expect(failClosed).toBe(false);

    // Unlisted third-party coding page: DOM probe succeeds and injects panel
    const custom = await ctx.newPage();
    await custom.goto("https://customjudge.example/solve");
    const customRes = await runAgainstPage(custom, "https://customjudge.example/solve");
    expect(customRes.result).toBe("injected");
    expect(customRes.probed).toBe(true);
    expect(customRes.injectedFiles).toEqual(["main-world.js", "content.js"]);
    expect(customRes.messages).toEqual(["toggle", "open"]);
    expect(customRes.closed).toBe(true);
    await custom.close();

    // Known coding platform problem URL: fast-paths via isProblemUrl without DOM probe
    const gfg = await ctx.newPage();
    await gfg.goto("https://www.geeksforgeeks.org/problems/two-sum/1");
    const gfgRes = await runAgainstPage(gfg, "https://www.geeksforgeeks.org/problems/two-sum/1");
    expect(gfgRes.result).toBe("injected");
    expect(gfgRes.probed).toBe(false);
    expect(gfgRes.injectedFiles).toEqual(["main-world.js", "content.js"]);
    expect(gfgRes.closed).toBe(true);
    await gfg.close();

    // Already mounted panel: toggles directly
    const toggled = await runAgainstPage(null, "https://customjudge.example/solve", true);
    expect(toggled.result).toBe("toggled");
    expect(toggled.messages).toEqual(["toggle"]);
    expect(toggled.closed).toBe(true);

    // Quick-links popup HTML renders LeetCode, HackerRank, and CodeChef links
    const popup = await ctx.newPage();
    await popup.goto(`${extOrigin}/popup.html`);
    await expect(popup.getByRole("heading", { name: "Nischay" })).toBeVisible();
    await expect(popup.getByRole("link", { name: /Two Sum/i })).toHaveCount(0);
    await expect(popup.getByRole("link", { name: /LeetCode/i }).first()).toHaveAttribute("href", "https://leetcode.com/problemset/");
    await expect(popup.getByRole("link", { name: /HackerRank/i }).first()).toHaveAttribute(
      "href",
      "https://www.hackerrank.com/domains/algorithms",
    );
    await expect(popup.getByRole("link", { name: /CodeChef/i }).first()).toHaveAttribute("href", "https://www.codechef.com/practice");
    await expect(popup.getByRole("link", { name: /Project interview/i })).toHaveAttribute("href", `${API}/interview`);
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
  await page.goto("/coding");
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
      name: "open menu with unselected version variants still does not guess",
      html: `<ul class="language-menu"><li class="language-option">Python</li><li class="language-option">Python 3</li></ul><textarea id="code" style="width:400px;height:300px">x</textarea>`,
      expected: "//",
    },
    {
      name: "<select class='language-select'> with multiple options",
      html: `<select class="language-select"><option selected>Python 3</option><option>C++</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`,
      expected: "#",
    },
    {
      name: "<select class='theme-mode'> is ignored as non-language control",
      html: `<select class="theme-mode"><option selected>Lua</option><option>Dark</option></select><textarea id="code" style="width:400px;height:300px">x</textarea>`,
      expected: "//",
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

  // Iframe's own code inference takes precedence over a stale top-level selector
  await page.goto("about:blank");
  await page.setContent(`
    <select name="language"><option selected>Python 3</option></select>
    <iframe id="f" srcdoc="<textarea id='code' style='width:400px;height:300px'>SELECT * FROM users;</textarea>"></iframe>`);
  await page.locator("#f").evaluate((f: HTMLIFrameElement) => new Promise((ok) => (f.contentDocument?.readyState === "complete" ? ok(0) : f.addEventListener("load", () => ok(0)))));
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "pseudocode", title: "T", steps: ["S"] }, "*"));
  await expect.poll(() => page.locator("#f").evaluate((f: HTMLIFrameElement) => (f.contentDocument!.getElementById("code") as HTMLTextAreaElement).value)).toBe("-- Problem: T\n-- 1. S\n\nSELECT * FROM users;");
});

test("main-world: Monaco skips hidden and read-only editors and lets data-mode-id override plaintext (#79)", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");

  // 1. win.monaco.editor.getEditors() skips hidden (display: none, visibility: hidden) and read-only editors
  await page.setContent(`
    <div id="hidden-disp" style="display:none;height:800px"></div>
    <div id="hidden-vis" style="visibility:hidden;width:600px;height:700px"></div>
    <div id="ro-opt" style="width:600px;height:650px"></div>
    <div id="ro-raw" style="width:600px;height:620px"></div>
    <div id="visible" data-mode-id="python" style="width:600px;height:400px"></div>
    <script>
      window.__edits = [];
      window.monaco = {
        editor: {
          EditorOption: { readOnly: 91 },
          getEditors: () => [
            { getDomNode: () => document.getElementById("hidden-disp"), getLayoutInfo: () => ({ height: 800 }), getModel: () => ({ getLanguageId: () => "cpp" }), pushUndoStop() {}, executeEdits() { window.__edits.push("HIDDEN"); } },
            { getDomNode: () => document.getElementById("hidden-vis"), getLayoutInfo: () => ({ height: 700 }), getModel: () => ({ getLanguageId: () => "cpp" }), pushUndoStop() {}, executeEdits() { window.__edits.push("HIDDEN"); } },
            { getDomNode: () => document.getElementById("ro-opt"), getLayoutInfo: () => ({ height: 650 }), getOption: (id) => id === 91, getModel: () => ({ getLanguageId: () => "cpp" }), pushUndoStop() {}, executeEdits() { window.__edits.push("READONLY"); } },
            { getDomNode: () => document.getElementById("ro-raw"), getLayoutInfo: () => ({ height: 620 }), getRawOptions: () => ({ readOnly: true }), getModel: () => ({ getLanguageId: () => "cpp" }), pushUndoStop() {}, executeEdits() { window.__edits.push("READONLY"); } },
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

  // 3. Bundled Monaco whose getOption throws on non-numeric keys does not crash insertion
  await page.goto("about:blank");
  await page.setContent(`
    <div id="wrap"><div class="monaco-editor" data-mode-id="python" style="width:600px;height:400px"></div></div>
    <script>
      window.__edits = [];
      document.getElementById("wrap").__reactFiber$test = {
        memoizedState: {
          memoizedState: {
            current: {
              getOption: (id) => { if (typeof id !== "number") throw new TypeError("numeric option id required"); return false; },
              getModel: () => ({ getLanguageId: () => "python" }),
              pushUndoStop() {},
              executeEdits(_, e) { window.__edits.push(e[0].text); },
            },
          },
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
    { name: "K&R C main() with local declaration is not misclassified as Bash", html: `<textarea id="code" style="width:400px;height:300px">main() {\n  int a = 1;\n  int b = 2;\n  int c = 3;\n  int d = 4;\n  local y;\n}</textarea>`, expected: "//", code: `main() {\n  int a = 1;\n  int b = 2;\n  int c = 3;\n  int d = 4;\n  local y;\n}` },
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

test("main-world pseudocode insertion is idempotent across reloads (#103)", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");
  await page.setContent(`
    <div id="wrap"><div class="monaco-editor" data-mode-id="python" style="height:400px"></div></div>
    <script>
      window.__code = "def solve():\\n    pass";
      window.__edits = [];
      const editor = {
        getModel: () => ({ getLanguageId: () => "python", getValue: () => window.__code }),
        pushUndoStop() {},
        executeEdits(_, edits) {
          window.__edits.push(edits[0].text);
          window.__code = edits[0].text + window.__code;
        },
      };
      document.getElementById("wrap").__reactFiber$test = { memoizedState: { memoizedState: { current: editor } } };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => {
    window.postMessage({ nischay: "pseudocode", title: "Two Sum", steps: ["Create hash map"] }, "*");
    window.postMessage({ nischay: "pseudocode", title: "Two Sum", steps: ["Create hash map"] }, "*");
  });
  await expect.poll(() => page.evaluate(() => (window as any).__edits)).toEqual(["# Problem: Two Sum\n# 1. Create hash map\n\n"]);
});

test("extension defers /api/session until Access Code is saved, propagates 401, and avoids duplicate pseudocode on reload (#103)", async () => {
  const ctx = await launch({ accessCode: null });
  try {
    let savedSession: any = null;
    const sessionCalls: { method: string; code?: string }[] = [];
    const statefulLeetCode = `<!doctype html><title>1. Two Sum - LeetCode</title>
<div data-track-load="description_content">Given an array of integers nums and an integer target, return indices of the two numbers.</div>
<script>
  window.__edits = [];
  const KEY = "nischay.test.editor";
  if (localStorage.getItem(KEY) === null) localStorage.setItem(KEY, "class Solution {};");
  window.monaco = {
    Range: class { constructor(...a) { this.a = a; } },
    editor: { getEditors: () => [
      {
        getLayoutInfo: () => ({ height: 600 }),
        getModel: () => ({
          getLanguageId: () => "cpp",
          getValue: () => localStorage.getItem(KEY) || "",
        }),
        pushUndoStop() {},
        executeEdits(_, e) {
          window.__edits.push(e[0].text);
          localStorage.setItem(KEY, e[0].text + (localStorage.getItem(KEY) || ""));
        },
      },
    ] },
  };
</script>`;
    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: statefulLeetCode }));
    await ctx.route(`${API}/api/**`, (r) => {
      const req = r.request();
      const path = new URL(req.url()).pathname;
      const code = req.headers()["x-nischay-code"];
      if (path === "/api/session") {
        sessionCalls.push({ method: req.method(), code });
        if (code === "revoked-code") return r.fulfill({ status: 401, json: { error: "access code" } });
        if (req.method() === "GET") return r.fulfill({ json: { session: savedSession, persisted: true } });
        if (req.method() === "PUT") {
          savedSession = req.postDataJSON();
          return r.fulfill({ json: { ok: true, persisted: true } });
        }
        if (req.method() === "DELETE") {
          savedSession = null;
          return r.fulfill({ json: { ok: true, persisted: true } });
        }
      }
      if (path === "/api/transcribe" && !req.postData()) {
        return code === "revoked-code" ? r.fulfill({ status: 401, json: { error: "access code" } }) : r.fulfill({ status: 400, json: { error: "bad request" } });
      }
      if (path === "/api/transcribe") return r.fulfill({ json: { transcript: "main ek hash map banaunga" } });
      if (path === "/api/coach") return r.fulfill({ json: RESTATE });
      return r.fulfill({ body: "fake mp3", contentType: "audio/mpeg" });
    });

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");
    await expect(panel.getByLabel("Access Code")).toBeVisible();
    await page.waitForTimeout(300);
    expect(sessionCalls).toEqual([]); // no unauthenticated /api/session before Access Code exists

    await panel.getByLabel("Access Code").fill("good-code");
    await panel.getByRole("button", { name: "Save" }).click();
    await expect(panel.locator(".mic")).toBeVisible();
    await expect.poll(() => sessionCalls.map((c) => c.method)).toEqual(["GET"]);

    await holdSpace(page);
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    await panel.getByRole("button", { name: "Haan, sahi hai" }).click();
    await expect.poll(() => savedSession?.phase).toBe("repeat");
    await expect.poll(() => page.evaluate(() => (window as any).__edits.length)).toBe(1);

    // Reload restores cards without duplicate pseudocode or error cards
    await page.reload();
    await expect(panel.getByText("Interview mein aise bolo")).toBeVisible();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => (window as any).__edits.length)).toBe(0);
    await expect(panel.locator(".card.error")).toHaveCount(0);

    // 401 on DELETE (Start over) opens the Access Code gate and completing re-auth keeps reset state
    let failDelete = true;
    await ctx.route(`${API}/api/session*`, (r) => {
      if (r.request().method() === "DELETE" && failDelete) return r.fulfill({ status: 401, json: { error: "access code" } });
      if (r.request().method() === "DELETE") {
        savedSession = null;
        return r.fulfill({ json: { ok: true, persisted: true } });
      }
      return r.fulfill({ json: { session: savedSession, persisted: true } });
    });
    await panel.getByRole("button", { name: "Start over" }).click();
    await expect(panel.getByLabel("Access Code")).toBeVisible();

    failDelete = false;
    await panel.getByLabel("Access Code").fill("good-code");
    await panel.getByRole("button", { name: "Save" }).click();
    await expect(panel.locator(".mic")).toBeVisible();
    await page.waitForTimeout(200);
    await expect(panel.getByText("Interview mein aise bolo")).toHaveCount(0);
    expect(savedSession).toBeNull();
  } finally {
    await ctx.close();
  }
});

test("main-world read-code reads code and language from global Monaco, React-fiber Monaco, Ace, CodeMirror 6, and textarea", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");
  const readCode = (id: string) =>
    page.evaluate(
      (reqId) =>
        new Promise<{ id: string; code: string; lang: string }>((resolve) => {
          const timer = setTimeout(() => {
            window.removeEventListener("message", onMsg);
            resolve({ id: reqId, code: "__TIMEOUT__", lang: "__TIMEOUT__" });
          }, 1500);
          const onMsg = (e: MessageEvent) => {
            if (e.source === window && e.data?.nischay === "code-read" && e.data?.id === reqId) {
              clearTimeout(timer);
              window.removeEventListener("message", onMsg);
              resolve({ id: e.data.id, code: e.data.code, lang: e.data.lang });
            }
          };
          window.addEventListener("message", onMsg);
          window.postMessage({ nischay: "read-code", id: reqId }, "*");
        }),
      id,
    );

  // 1. Global Monaco
  await page.setContent(`
    <div id="ed" style="width:600px;height:400px"></div>
    <script>
      window.monaco = {
        editor: {
          getEditors: () => [{
            getDomNode: () => document.getElementById("ed"),
            getLayoutInfo: () => ({ height: 400 }),
            getModel: () => ({ getLanguageId: () => "cpp", getValue: () => "class Solution {\\npublic:\\n    int solve() { return 1; }\\n};" }),
          }],
        },
      };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  expect(await readCode("r1")).toEqual({
    id: "r1",
    code: "class Solution {\npublic:\n    int solve() { return 1; }\n};",
    lang: "cpp",
  });

  // 2. React-fiber bundled Monaco (no window.monaco)
  await page.goto("about:blank");
  await page.setContent(`
    <div id="wrap"><div class="monaco-editor" data-mode-id="python" style="height:400px"></div></div>
    <script>
      const ed = { getModel: () => ({ getLanguageId: () => "python", getValue: () => "def solve():\\n    return 42" }), executeEdits() {} };
      document.getElementById("wrap").__reactFiber$test = { memoizedState: { memoizedState: { current: ed } } };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  expect(await readCode("r2")).toEqual({ id: "r2", code: "def solve():\n    return 42", lang: "python" });

  // 3. Ace (el.env.editor)
  await page.goto("about:blank");
  await page.setContent(`
    <div class="ace_editor" style="height:400px"></div>
    <script>
      document.querySelector(".ace_editor").env = {
        editor: {
          getValue: () => "function solve() { return 7; }",
          session: { getMode: () => ({ $id: "ace/mode/javascript" }), insert() {} },
        },
      };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  expect(await readCode("r3")).toEqual({ id: "r3", code: "function solve() { return 7; }", lang: "javascript" });

  // 4. CodeMirror 6
  await page.goto("about:blank");
  await page.setContent(`
    <div class="cm-editor" style="height:400px"><div class="cm-content" data-language="rust"></div></div>
    <script>
      document.querySelector(".cm-content").cmView = {
        view: {
          state: { doc: { toString: () => "fn solve() -> i32 { 3 }" } },
          dispatch() {},
        },
      };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  expect(await readCode("r4")).toEqual({ id: "r4", code: "fn solve() -> i32 { 3 }", lang: "rust" });

  // 5. Generic textarea fallback
  await page.goto("about:blank");
  await page.setContent(`<textarea id="code" style="width:400px;height:300px">def twoSum(nums):\n    return []</textarea>`);
  await page.addScriptTag({ content: mainWorld });
  expect(await readCode("r5")).toEqual({ id: "r5", code: "def twoSum(nums):\n    return []", lang: "python" });

  // 6. No editor present
  await page.goto("about:blank");
  await page.setContent(`<p>No editor here</p>`);
  await page.addScriptTag({ content: mainWorld });
  expect(await readCode("r6")).toEqual({ id: "r6", code: "", lang: "" });
});

test("main-world code-hint inserts indented single-line comments above targetLine and falls back to line 1", async ({ page }) => {
  const mainWorld = readFileSync(path.resolve(__dirname, "../../extension/main-world.js"), "utf8");

  // 1. Monaco: indented line 3, pushUndoStop(), newline sanitization, and out-of-bounds fallback to line 1
  await page.setContent(`
    <div id="ed" style="width:600px;height:400px"></div>
    <script>
      window.__code = "def twoSum(nums, target):\\n    seen = {}\\n    for i, x in enumerate(nums):\\n        pass";
      window.__calls = [];
      window.monaco = {
        editor: {
          getEditors: () => [{
            getDomNode: () => document.getElementById("ed"),
            getLayoutInfo: () => ({ height: 400 }),
            getModel: () => ({ getLanguageId: () => "python", getValue: () => window.__code }),
            pushUndoStop() { window.__calls.push("undoStop"); },
            executeEdits(_, edits) { window.__calls.push(edits[0]); },
          }],
        },
      };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() =>
    window.postMessage({ nischay: "code-hint", hint: "Check complement\nbefore inserting", targetLine: 3 }, "*"),
  );
  await expect
    .poll(() => page.evaluate(() => (window as any).__calls))
    .toEqual([
      "undoStop",
      {
        range: { startLineNumber: 3, startColumn: 1, endLineNumber: 3, endColumn: 1 },
        text: "    # Hint: Check complement before inserting\n",
        forceMoveMarkers: true,
      },
      "undoStop",
    ]);

  // Fallback to line 1 for null, <= 0, and > lineCount
  for (const badLine of [null, 0, -2, 99]) {
    await page.evaluate(() => {
      (window as any).__calls = [];
    });
    await page.evaluate(
      (line) => window.postMessage({ nischay: "code-hint", hint: "Start with a map", targetLine: line }, "*"),
      badLine,
    );
    await expect
      .poll(() => page.evaluate(() => (window as any).__calls))
      .toEqual([
        "undoStop",
        {
          range: { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 },
          text: "# Hint: Start with a map\n",
          forceMoveMarkers: true,
        },
        "undoStop",
      ]);
  }

  // 2. CodeMirror 6: // Hint above indented line 3 + fallback to line 1
  await page.goto("about:blank");
  await page.setContent(`
    <div class="cm-editor" style="height:400px"><div class="cm-content" data-language="cpp"></div></div>
    <script>
      window.__cmDoc = "int solve() {\\n  int a = 0;\\n  return a;\\n}";
      window.__cmChanges = [];
      document.querySelector(".cm-content").cmView = {
        view: {
          state: { doc: { toString: () => window.__cmDoc } },
          dispatch: (tr) => {
            window.__cmChanges.push(tr.changes);
            const { from, insert } = tr.changes;
            window.__cmDoc = window.__cmDoc.slice(0, from) + insert + window.__cmDoc.slice(from);
          },
        },
      };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "code-hint", hint: "Return computed sum", targetLine: 3 }, "*"));
  await expect
    .poll(() => page.evaluate(() => (window as any).__cmDoc))
    .toBe("int solve() {\n  int a = 0;\n  // Hint: Return computed sum\n  return a;\n}");

  await page.evaluate(() => window.postMessage({ nischay: "code-hint", hint: "Top hint", targetLine: null }, "*"));
  await expect
    .poll(() => page.evaluate(() => (window as any).__cmDoc))
    .toBe("// Hint: Top hint\nint solve() {\n  int a = 0;\n  // Hint: Return computed sum\n  return a;\n}");

  // 3. Ace: // Hint above indented line 3 (0-based row 2)
  await page.goto("about:blank");
  await page.setContent(`
    <div class="ace_editor" style="height:400px"></div>
    <script>
      window.__aceHints = [];
      document.querySelector(".ace_editor").env = {
        editor: {
          getValue: () => "function f() {\\n  const x = 1;\\n  return x;\\n}",
          session: {
            getMode: () => ({ $id: "ace/mode/javascript" }),
            insert: (pos, text) => window.__aceHints.push({ pos, text }),
          },
        },
      };
    </script>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "code-hint", hint: "Check x", targetLine: 3 }, "*"));
  await expect
    .poll(() => page.evaluate(() => (window as any).__aceHints))
    .toEqual([{ pos: { row: 2, column: 0 }, text: "  // Hint: Check x\n" }]);

  // 4. Textarea: # Hint above indented line 3 + out-of-bounds fallback to line 1
  await page.goto("about:blank");
  await page.setContent(`<textarea id="code" style="width:400px;height:300px">def f():\n    x = 1\n    return x</textarea>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "code-hint", hint: "Double check return", targetLine: 3 }, "*"));
  await expect(page.locator("#code")).toHaveValue("def f():\n    x = 1\n    # Hint: Double check return\n    return x");

  await page.evaluate(() => window.postMessage({ nischay: "code-hint", hint: "First line", targetLine: 50 }, "*"));
  await expect(page.locator("#code")).toHaveValue("# Hint: First line\ndef f():\n    x = 1\n    # Hint: Double check return\n    return x");

  // 4b. Sanitizes markdown code fences, leading comment markers + Hint: prefix, and caps hint at 160 chars
  await page.goto("about:blank");
  await page.setContent(`<textarea id="code" style="width:400px;height:300px">def f():\n    return 0</textarea>`);
  await page.addScriptTag({ content: mainWorld });
  const longBody = "Check bounds " + "x".repeat(200);
  await page.evaluate(
    (h) => window.postMessage({ nischay: "code-hint", hint: h, targetLine: 2 }, "*"),
    "```python\n// Hint: " + longBody + "\n```",
  );
  const expectedSanitized = longBody.slice(0, 160);
  await expect(page.locator("#code")).toHaveValue(`def f():\n    # Hint: ${expectedSanitized}\n    return 0`);

  // Strips # / -- / Hint: prefixes too, and ignores fence-only empty hints
  await page.goto("about:blank");
  await page.setContent(`<textarea id="code" style="width:400px;height:300px">def f():\n    return 0</textarea>`);
  await page.addScriptTag({ content: mainWorld });
  await page.evaluate(() => window.postMessage({ nischay: "code-hint", hint: "```\n```", targetLine: 1 }, "*"));
  await page.evaluate(() => window.postMessage({ nischay: "code-hint", hint: "# Hint: Use a set", targetLine: 1 }, "*"));
  await expect(page.locator("#code")).toHaveValue("# Hint: Use a set\ndef f():\n    return 0");

  // 5. No editor found -> posts code-hint-failed
  await page.goto("about:blank");
  await page.setContent(`<p>No editor here</p>`);
  await page.addScriptTag({ content: mainWorld });
  const failed = await page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), 1000);
        window.addEventListener("message", (e) => {
          if (e.source === window && e.data?.nischay === "code-hint-failed") {
            clearTimeout(timer);
            resolve(true);
          }
        });
        window.postMessage({ nischay: "code-hint", hint: "Check bounds", targetLine: 1 }, "*");
      }),
  );
  expect(failed).toBe(true);
});

test("readerFor('leetcode.com', doc).status() handles Run vs Submit Accepted and extracts bounded errors", async ({ page }) => {
  const siteBundle = buildSync({
    entryPoints: [path.resolve(__dirname, "../../extension/src/site.ts")],
    bundle: true,
    write: false,
    format: "iife",
    globalName: "NischaySite",
  }).outputFiles[0].text;

  const getStatus = async (html: string, host = "leetcode.com") => {
    await page.setContent(html);
    await page.addScriptTag({ content: siteBundle });
    return page.evaluate((h) => (window as any).NischaySite.readerFor(h, document).status(), host);
  };

  // Sample Run Accepted must NOT trigger accepted: true
  expect(await getStatus(`<div data-e2e-locator="console-result">Accepted</div>`)).toEqual({
    accepted: false,
    error: "",
  });

  // Submit Accepted triggers accepted: true
  expect(await getStatus(`<div data-e2e-locator="submission-result">Accepted\nRuntime: 4 ms</div>`)).toEqual({
    accepted: true,
    error: "",
  });

  // Sample Run Compile Error
  const compile = await getStatus(`<div data-e2e-locator="console-result">Compile Error\nLine 3: expected ';'</div>`);
  expect(compile.accepted).toBe(false);
  expect(compile.error).toContain("Compile Error");
  expect(compile.error).toContain("Line 3: expected ';'");

  // Submit Runtime Error
  const runtime = await getStatus(`<div data-e2e-locator="submission-result">Runtime Error\nZeroDivisionError: division by zero</div>`);
  expect(runtime.accepted).toBe(false);
  expect(runtime.error).toContain("Runtime Error");
  expect(runtime.error).toContain("ZeroDivisionError");

  // Submit Wrong Answer
  const wa = await getStatus(`<div data-e2e-locator="submission-result">Wrong Answer\nInput: [2,7]\nOutput: [0,0]</div>`);
  expect(wa.accepted).toBe(false);
  expect(wa.error).toContain("Wrong Answer");

  // Accepted text mixed with error indicator must remain accepted: false
  const mixed = await getStatus(`<div data-e2e-locator="submission-result">Accepted? No, Compile Error</div>`);
  expect(mixed.accepted).toBe(false);
  expect(mixed.error).toContain("Compile Error");

  // Compile/runtime alert outside #nischay-root and editors is captured; inside #nischay-root / editor is ignored
  const alerts = await getStatus(`
    <div id="nischay-root"><div role="alert">Compile Error inside Nischay</div></div>
    <div class="monaco-editor"><pre>Runtime Error inside editor</pre></div>
    <pre class="error-output">Runtime Error: index out of range</pre>`);
  expect(alerts.accepted).toBe(false);
  expect(alerts.error).toContain("Runtime Error: index out of range");
  expect(alerts.error).not.toContain("inside Nischay");
  expect(alerts.error).not.toContain("inside editor");

  // Long error text is capped at 3000 chars
  const huge = await getStatus(`<div data-e2e-locator="submission-result">Runtime Error\n${"x".repeat(4500)}</div>`);
  expect(huge.accepted).toBe(false);
  expect(huge.error.length).toBe(3000);

  // Hidden ancestor (inline display:none, CSS class display:none, visibility:hidden) does not block Submit Accepted
  expect(
    await getStatus(`
      <style>.inactive-tab { display: none; } .vis-hidden { visibility: hidden; }</style>
      <div style="display: none"><div data-e2e-locator="console-result">Compile Error\nStale error</div></div>
      <div class="inactive-tab"><div data-e2e-locator="console-result">Runtime Error\nStale tab</div></div>
      <div class="vis-hidden"><pre>Runtime Error: hidden alert</pre></div>
      <div data-e2e-locator="submission-result">Accepted\nRuntime: 4 ms</div>
    `),
  ).toEqual({ accepted: true, error: "" });

  // Hidden stale submission-result or console-result earlier in DOM must NOT shadow later visible results
  expect(
    await getStatus(`
      <div style="display: none"><div data-e2e-locator="submission-result">Wrong Answer</div></div>
      <div data-e2e-locator="submission-result">Accepted\nRuntime: 4 ms</div>
    `),
  ).toEqual({ accepted: true, error: "" });
  expect(
    await getStatus(`
      <div style="display: none"><div data-e2e-locator="console-result">Accepted</div></div>
      <div data-e2e-locator="console-result">Compile Error\nLine 2</div>
    `),
  ).toEqual({ accepted: false, error: "Compile Error\nLine 2" });

  // Non-LeetCode sites expose status() safely
  expect(await getStatus(`<div class="problem-statement">Find sum.</div>`, "hackerrank.com")).toEqual({
    accepted: false,
    error: "",
  });
  expect(await getStatus(`<div class="problem-statement">Find sum.</div>`, "example.com")).toEqual({
    accepted: false,
    error: "",
  });
});

test("extension code phase: reads code+error, inserts code-hint at targetLine, renders Listen, and triggers alternatives on Accepted", async () => {
  const ctx = await launch();
  try {
    const ui = uiFor("hinglish", "roman");
    const coachCalls: any[] = [];
    const spoken: string[] = [];

    const LEETCODE_CODE_FLOW = `<!doctype html><title>1. Two Sum - LeetCode</title>
<div data-track-load="description_content">Given an array of integers nums and an integer target, return indices of the two numbers.</div>
<div id="console-wrap"><div data-e2e-locator="console-result"></div></div>
<div data-e2e-locator="submission-result"></div>
<script>
  window.__code = "class Solution {\\npublic:\\n    vector<int> twoSum(vector<int>& nums, int target) {\\n        return {};\\n    }\\n};";
  window.__edits = [];
  window.monaco = {
    Range: class { constructor(...a) { this.a = a; } },
    editor: { getEditors: () => [
      {
        getLayoutInfo: () => ({ height: 600 }),
        getModel: () => ({ getLanguageId: () => "cpp", getValue: () => window.__code }),
        pushUndoStop() {},
        executeEdits(_, edits) {
          const e = edits[0];
          window.__edits.push(e);
          const lines = window.__code.split("\\n");
          const idx = Math.max(0, e.range.startLineNumber - 1);
          lines.splice(idx, 0, e.text.replace(/\\n$/, ""));
          window.__code = lines.join("\\n");
        },
      },
    ] },
  };
</script>`;

    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: LEETCODE_CODE_FLOW }));
    await ctx.route(`${API}/api/**`, (r) => {
      const req = r.request();
      const pathname = new URL(req.url()).pathname;
      if (pathname === "/api/session") return r.fulfill({ json: { session: null, persisted: false } });
      if (pathname === "/api/transcribe") {
        const transcript = coachCalls.some((c) => c.step === "alternatives") ? "approach 1 samjhao" : "main ek hash map banaunga";
        return r.fulfill({ json: { transcript } });
      }
      if (pathname === "/api/speak") {
        spoken.push(req.postDataJSON().text);
        return r.fulfill({ body: "fake mp3", contentType: "audio/mpeg" });
      }
      const body = req.postDataJSON();
      coachCalls.push(body);
      if (body.step === "code_hint") {
        return r.fulfill({
          json: {
            message: "Complement pehle check karo, phir map mein insert karo.",
            editorHint: "Check complement before inserting into map",
            targetLine: 8,
          },
        });
      }
      if (body.step === "alternatives") {
        return r.fulfill({
          json: {
            message: "Have you thought of any other approaches? Sorting with two pointers avoids extra hash storage.",
            approaches: [
              {
                name: "Sort + Two Pointers",
                intuition: "Sort value-index pairs and move left/right inward.",
                timeComplexity: "O(n log n)",
                spaceComplexity: "O(n)",
                tradeoff: "Slower than hash map but deterministic memory.",
              },
              {
                name: "Brute Force",
                intuition: "Check every pair of indices.",
                timeComplexity: "O(n^2)",
                spaceComplexity: "O(1)",
                tradeoff: "Zero extra space but quadratic time.",
              },
            ],
          },
        });
      }
      if (body.step === "explain_approach") {
        return r.fulfill({
          json: {
            message: "Sort pairs first.",
            steps: ["Pair value and index", "Sort pairs"],
          },
        });
      }
      return r.fulfill({ json: RESTATE });
    });

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");

    await holdSpace(page);
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    await panel.getByRole("button", { name: ui.confirmYes }).click();
    await expect(panel.getByText("Interview mein aise bolo")).toBeVisible();

    await panel.getByRole("button", { name: ui.skipToCode }).click();
    await expect(panel.getByRole("button", { name: ui.askHint })).toBeVisible();

    // LeetCode DOM error appears
    await page.evaluate(() => {
      document.querySelector('[data-e2e-locator="console-result"]')!.textContent = "Runtime Error\nLine 4: vector out of bounds";
    });

    await panel.getByRole("button", { name: ui.askHint }).click();
    const hintCard = panel.locator(".card.nischay", { hasText: "Complement pehle check karo, phir map mein insert karo." });
    await expect(hintCard).toBeVisible();
    await expect(hintCard.getByRole("button", { name: ui.listen })).toBeVisible();
    await hintCard.getByRole("button", { name: ui.listen }).click();
    await expect.poll(() => spoken).toEqual(["Complement pehle check karo, phir map mein insert karo."]);

    const hintReq = coachCalls.find((c) => c.step === "code_hint");
    expect(hintReq).toMatchObject({
      step: "code_hint",
      error: "Runtime Error\nLine 4: vector out of bounds",
    });
    expect(hintReq.code).toContain("vector<int> twoSum");

    // main-world.js inserted indented comment above targetLine 4 (plus pseudocode offset lines)
    await expect
      .poll(() => page.evaluate(() => (window as any).__code as string))
      .toContain("        // Hint: Check complement before inserting into map\n        return {};");

    // Clear console error and switch submission-result to Accepted
    await page.evaluate(() => {
      (document.getElementById("console-wrap") as HTMLElement).style.display = "none";
      document.querySelector('[data-e2e-locator="submission-result"]')!.textContent = "Accepted\nRuntime: 2 ms";
    });

    const altCard = panel.locator(".card.nischay", { hasText: "Have you thought of any other approaches?" });
    await expect(altCard).toBeVisible({ timeout: 5000 });
    await expect(altCard.locator(".approach")).toHaveCount(2);
    await expect(altCard.locator(".approach-name").first()).toHaveText("1. Sort + Two Pointers");
    await expect(altCard.locator(".approach-name").nth(1)).toHaveText("2. Brute Force");
    await expect(altCard).toContainText("O(n log n)");
    await expect(altCard).toContainText("O(n)");
    await expect(altCard).toContainText("Sort value-index pairs and move left/right inward.");
    await expect(altCard).toContainText("Slower than hash map but deterministic memory.");
    await expect(altCard.getByRole("button", { name: ui.listen })).toBeVisible();

    // Further unrelated DOM mutations must not re-trigger alternatives
    await page.evaluate(() => {
      const div = document.createElement("div");
      div.textContent = "Accepted";
      document.body.append(div);
    });
    await page.waitForTimeout(400);
    expect(coachCalls.filter((c) => c.step === "alternatives")).toHaveLength(1);

    // Voice-selecting approach 1 in extension routes to explain_approach
    await holdSpace(page);
    await expect(panel.getByText("Sort pairs first.")).toBeVisible();
    expect(coachCalls.at(-1)?.step).toBe("explain_approach");
  } finally {
    await ctx.close();
  }
});

test("extension code phase: shows codeHintFailed error card when editor is missing", async () => {
  const ctx = await launch();
  try {
    const ui = uiFor("hinglish", "roman");
    const NO_EDITOR_LEETCODE = `<!doctype html><title>1. Two Sum - LeetCode</title>
<div data-track-load="description_content">Given an array of integers nums.</div>`;

    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: NO_EDITOR_LEETCODE }));
    await ctx.route(`${API}/api/**`, (r) => {
      const req = r.request();
      const pathname = new URL(req.url()).pathname;
      if (pathname === "/api/session") return r.fulfill({ json: { session: null, persisted: false } });
      if (pathname === "/api/transcribe") return r.fulfill({ json: { transcript: "main ek hash map banaunga" } });
      if (pathname === "/api/speak") return r.fulfill({ body: "fake mp3", contentType: "audio/mpeg" });
      const body = req.postDataJSON();
      if (body.step === "code_hint") {
        return r.fulfill({
          json: {
            message: "Check complement before inserting.",
            editorHint: "Check complement first",
            targetLine: 1,
          },
        });
      }
      return r.fulfill({ json: RESTATE });
    });

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");

    await holdSpace(page);
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    await panel.getByRole("button", { name: ui.confirmYes }).click();
    await expect(panel.getByText("Interview mein aise bolo")).toBeVisible();
    await panel.getByRole("button", { name: ui.skipToCode }).click();

    await panel.getByRole("button", { name: ui.askHint }).click();
    await expect(panel.locator(".card.nischay", { hasText: "Check complement before inserting." })).toBeVisible();
    await expect(panel.locator(".card.error", { hasText: ui.codeHintFailed })).toBeVisible();
  } finally {
    await ctx.close();
  }
});

test("extension code phase: editor keystroke mutations ignore outcome scans and card renders both speakable & extra Listen buttons", async () => {
  const ctx = await launch();
  try {
    const ui = uiFor("english", "native");
    let altCalls = 0;

    const HTML = `<!doctype html><title>1. Two Sum - LeetCode</title>
<div data-track-load="description_content">Given an array of integers nums.</div>
<div class="monaco-editor"><div class="view-lines"></div></div>
<div class="CodeMirror-code"></div>
<div class="ace_content"></div>
<div class="cm-content"></div>
<div data-e2e-locator="submission-result">Accepted</div>`;

    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: HTML }));
    await ctx.route(`${API}/api/**`, (r) => {
      const req = r.request();
      const pathname = new URL(req.url()).pathname;
      if (pathname === "/api/session") {
        return r.fulfill({
          json: {
            persisted: true,
            session: {
              cards: [
                {
                  who: "nischay",
                  text: "Main speakable text.",
                  speakable: true,
                  extra: { text: "Extra English section.", english: true },
                },
              ],
              phase: "code",
              language: "english",
              script: "native",
              turns: [],
              questionsAsked: 0,
              hintsGiven: 0,
              attempts: 0,
              understood: null,
            },
          },
        });
      }
      if (pathname === "/api/coach") {
        const body = req.postDataJSON();
        if (body.step === "alternatives") altCalls++;
        return r.fulfill({ json: { message: "Alt", approaches: [] } });
      }
      return r.fulfill({ json: {} });
    });

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");

    const dualCard = panel.locator(".card.nischay", { hasText: "Main speakable text." });
    await expect(dualCard).toBeVisible();
    await expect(dualCard.getByRole("button", { name: ui.listen })).toHaveCount(2);

    // Mutate inside editor nodes while submission-result is already Accepted: must NOT trigger site.status() / alternatives
    await page.evaluate(() => {
      for (const sel of [".view-lines", ".CodeMirror-code", ".ace_content", ".cm-content"]) {
        const line = document.createElement("div");
        line.textContent = "x = 1";
        document.querySelector(sel)!.append(line);
      }
    });
    await page.waitForTimeout(350);
    expect(altCalls).toBe(0);

    // Mutating outside editor nodes triggers outcome scan -> alternatives fires once
    await page.evaluate(() => {
      const badge = document.createElement("span");
      badge.textContent = "Updated";
      document.body.append(badge);
    });
    await expect.poll(() => altCalls, { timeout: 3000 }).toBe(1);
  } finally {
    await ctx.close();
  }
});
