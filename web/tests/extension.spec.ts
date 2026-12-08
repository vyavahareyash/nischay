import { type BrowserContext, chromium, expect, test } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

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
      `--use-file-for-fake-audio-capture=${toneWav(path.join(tmpdir(), "nischay-tone.wav"))}`,
    ],
  });
  // Choose the Language Mix explicitly (the panel reads it from the page's localStorage), never the default.
  await ctx.addInitScript(() => localStorage.getItem("nischay.language") ?? localStorage.setItem("nischay.language", "hinglish"));
  return ctx;
};

const worker = async (ctx: BrowserContext) => ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));

test("extension on a LeetCode page: voice → Sarvam with the user's key → Gemini with page Problem → pseudocode in LeetCode's editor", async () => {
  const ctx = await launch();
  try {
    await (await worker(ctx)).evaluate(() => (globalThis as any).chrome.storage.local.set({ gemini: "user-gemini", sarvam: "user-sarvam" }));
    const geminiCalls: { key: string | undefined; body: string }[] = [];
    const sarvamKeys: (string | undefined)[] = [];
    let audioBytes = 0;
    const spoken: string[] = [];
    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: FAKE_LEETCODE }));
    await ctx.route("https://generativelanguage.googleapis.com/**", (r) => {
      geminiCalls.push({ key: r.request().headers()["x-goog-api-key"], body: r.request().postData() ?? "" });
      const reply = {
        restatement: "Hash map mein complement dhundoge.",
        move: "restate",
        message: "",
        pseudocode: ["Create an empty hash map", "Loop through nums"],
        interview: "I use a hash map, which is O(n) time.",
      };
      return r.fulfill({ json: { candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(reply) }] } }] } });
    });
    await ctx.route("https://api.sarvam.ai/speech-to-text", (r) => {
      sarvamKeys.push(r.request().headers()["api-subscription-key"]);
      audioBytes = r.request().postDataBuffer()?.length ?? 0;
      return r.fulfill({ json: { transcript: "main ek hash map banaunga", language_code: "hi-IN" } });
    });
    await ctx.route("https://api.sarvam.ai/text-to-speech", (r) => {
      sarvamKeys.push(r.request().headers()["api-subscription-key"]);
      spoken.push(r.request().postDataJSON().text);
      return r.fulfill({ json: { audios: [Buffer.from("fake mp3").toString("base64")] } });
    });

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");
    await expect(panel.getByText("Problem samajh aaya?")).toBeVisible();

    await page.keyboard.down("Space");
    await expect(panel.locator(".mic.on")).toBeVisible(); // mic actually recording
    await page.waitForTimeout(800);
    await page.keyboard.up("Space");

    await expect(panel.locator(".card.you")).toHaveText("main ek hash map banaunga");
    expect(audioBytes).toBeGreaterThan(0);
    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    expect(geminiCalls[0].key).toBe("user-gemini");
    expect(geminiCalls[0].body).toContain("Student: main ek hash map banaunga");
    expect(geminiCalls[0].body).toContain("Title: 1. Two Sum");
    expect(geminiCalls[0].body).toContain("Given an array");

    await panel.getByRole("button", { name: "Haan, sahi hai" }).click();
    await expect(panel.getByText("Interview mein aise bolo")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __edits: string[] }).__edits))
      .toEqual(["// Problem: 1. Two Sum\n// 1. Create an empty hash map\n// 2. Loop through nums\n\n"]);
    expect(spoken).toEqual([]); // voice only on request
    await panel.getByRole("button", { name: /Suno/ }).click();
    await expect.poll(() => spoken).toEqual(["I use a hash map, which is O(n) time."]);
    expect(sarvamKeys).toEqual(["user-sarvam", "user-sarvam"]);
  } finally {
    await ctx.close();
  }
});

for (const c of [
  { name: "only a Gemini key: no Sarvam call", keys: { gemini: "user-gemini" }, expected: ["stt user-gemini", "coach", "tts user-gemini"] },
  {
    name: "Sarvam out of credit (402)",
    keys: { gemini: "user-gemini", sarvam: "user-sarvam" },
    expected: ["sarvam", "stt user-gemini", "coach", "sarvam", "tts user-gemini"],
  },
])
test(`extension, ${c.name}: Gemini transcribes and speaks`, async () => {
  const ctx = await launch();
  try {
    await (await worker(ctx)).evaluate((keys) => (globalThis as any).chrome.storage.local.set(keys), c.keys);
    const calls: string[] = [];
    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: FAKE_LEETCODE }));
    await ctx.route("https://api.sarvam.ai/**", (r) => (calls.push("sarvam"), r.fulfill({ status: 402, json: { error: { message: "Insufficient credits" } } })));
    await ctx.route("https://generativelanguage.googleapis.com/**", (r) => {
      const url = r.request().url();
      const body = r.request().postData() ?? "";
      const text = (t: string) => r.fulfill({ json: { candidates: [{ content: { role: "model", parts: [{ text: t }] } }] } });
      if (url.includes("-tts:")) {
        calls.push(`tts ${r.request().headers()["x-goog-api-key"]}`);
        const audio = { inlineData: { mimeType: "audio/wav", data: Buffer.from("fake wav").toString("base64") } };
        return r.fulfill({ json: { candidates: [{ content: { role: "model", parts: [audio] } }] } });
      }
      if (body.includes("Transcribe this speech")) {
        calls.push(`stt ${r.request().headers()["x-goog-api-key"]}`);
        return text("main ek hash map banaunga");
      }
      calls.push("coach");
      return text(JSON.stringify({ move: "restate", message: "", restatement: "Hash map.", pseudocode: ["Make a hash map"], interview: "I use a hash map." }));
    });

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");
    await expect(panel.getByText("Problem samajh aaya?")).toBeVisible();
    await page.keyboard.down("Space");
    await expect(panel.locator(".mic.on")).toBeVisible();
    await page.waitForTimeout(800);
    await page.keyboard.up("Space");

    await expect(panel.locator(".card.you")).toHaveText("main ek hash map banaunga");
    await panel.getByRole("button", { name: "Haan, sahi hai" }).click();
    await panel.getByRole("button", { name: /Suno/ }).click();
    await expect.poll(() => calls).toEqual(c.expected);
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

test("options page: keys saved to memory only when not remembered, removable, and the coach asks for a key when none is set", async () => {
  const ctx = await launch();
  try {
    const sw = await worker(ctx);
    const page = await ctx.newPage();
    await page.goto(new URL("options.html", sw.url()).href);
    const stored = () =>
      page.evaluate(async () => {
        const c = (globalThis as any).chrome;
        return { local: await c.storage.local.get(), session: await c.storage.session.get() };
      });

    await page.getByLabel(/Gemini API key/).fill(" my-gemini ");
    await page.getByLabel("Remember on this computer").uncheck();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    expect(await stored()).toEqual({ local: {}, session: { gemini: "my-gemini" } });

    await page.getByRole("button", { name: "Remove keys" }).click();
    await expect(page.getByRole("status")).toHaveText("Keys removed from this browser.");
    expect(await stored()).toEqual({ local: {}, session: {} });

    const reply = await page.evaluate(() =>
      (globalThis as any).chrome.runtime.sendMessage({ type: "coach", body: { step: "understand", transcript: "x" } }),
    );
    expect(reply).toMatchObject({ ok: false, status: 503, data: { error: expect.stringContaining("Gemini API key") } });
  } finally {
    await ctx.close();
  }
});

test("extension: a Hint with a Restatement writes no Pseudocode; confirming writes one block of one-line comments", async () => {
  const ctx = await launch();
  try {
    await (await worker(ctx)).evaluate(() => (globalThis as any).chrome.storage.local.set({ gemini: "user-gemini", sarvam: "user-sarvam" }));
    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: FAKE_LEETCODE }));
    await ctx.route("https://generativelanguage.googleapis.com/**", (r) => {
      const reply = {
        move: "hint",
        message: "Pehle complement check karo.",
        restatement: "Hash map mein complement dhundoge.",
        pseudocode: ["Create an empty hash map", "Loop through\nnums"],
        interview: "I use a hash map, which is O(n) time.",
      };
      return r.fulfill({ json: { candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(reply) }] } }] } });
    });
    await ctx.route("https://api.sarvam.ai/speech-to-text", (r) => r.fulfill({ json: { transcript: "pata nahi", language_code: "hi-IN" } }));

    const page = await ctx.newPage();
    await page.goto("https://leetcode.com/problems/two-sum/");
    const panel = page.locator("#nischay-root");
    await expect(panel.getByText("Problem samajh aaya?")).toBeVisible();
    await page.keyboard.down("Space");
    await expect(panel.locator(".mic.on")).toBeVisible();
    await page.waitForTimeout(800);
    await page.keyboard.up("Space");

    await expect(panel.getByText("Maine yeh samjha")).toBeVisible();
    const edits = () => page.evaluate(() => (window as unknown as { __edits: string[] }).__edits);
    expect(await edits()).toEqual([]); // the Hint's own steps are not written when a Restatement follows

    await panel.getByRole("button", { name: "Haan, sahi hai" }).click();
    await expect.poll(edits).toEqual(["// Problem: 1. Two Sum\n// 1. Create an empty hash map\n// 2. Loop through nums\n\n"]);
  } finally {
    await ctx.close();
  }
});
