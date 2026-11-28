import { chromium, expect, test } from "@playwright/test";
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

test("extension on a LeetCode page: voice → Sarvam relay → coach with page Problem → pseudocode in LeetCode's editor", async () => {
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
  try {
    const coachBodies: any[] = [];
    let audioBytes = 0;
    const spoken: string[] = [];
    await ctx.route("https://leetcode.com/problems/**", (r) => r.fulfill({ contentType: "text/html", body: FAKE_LEETCODE }));
    await ctx.route("http://localhost:3000/api/coach", (r) => {
      coachBodies.push(r.request().postDataJSON());
      return r.fulfill({
        json: {
          restatement: "Hash map mein complement dhundoge.",
          move: "restate",
          message: "",
          pseudocode: ["Create an empty hash map", "Loop through nums"],
          interview: "I use a hash map, which is O(n) time.",
        },
      });
    });
    await ctx.route("http://localhost:3000/api/transcribe", (r) => {
      audioBytes = r.request().postDataBuffer()?.length ?? 0;
      return r.fulfill({ json: { transcript: "main ek hash map banaunga", language: "hi-IN" } });
    });
    await ctx.route("http://localhost:3000/api/speak", (r) => {
      spoken.push(r.request().postDataJSON().text);
      return r.fulfill({ body: Buffer.from("fake mp3"), contentType: "audio/mpeg" });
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
    expect(coachBodies[0]).toMatchObject({
      step: "understand",
      transcript: "Student: main ek hash map banaunga",
      problem: { title: "1. Two Sum", statement: expect.stringContaining("Given an array") },
    });

    await panel.getByRole("button", { name: "Haan, sahi hai" }).click();
    await expect(panel.getByText("Interview mein aise bolo")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __edits: string[] }).__edits))
      .toEqual(["// 1. Create an empty hash map\n// 2. Loop through nums\n\n"]);
    expect(spoken).toEqual([]); // voice only on request
    await panel.getByRole("button", { name: /Suno/ }).click();
    await expect.poll(() => spoken).toEqual(["I use a hash map, which is O(n) time."]);
  } finally {
    await ctx.close();
  }
});
