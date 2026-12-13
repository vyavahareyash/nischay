import { classifyRestatementReply, coach, gate, spokenSentences, type Understanding } from "../lib/coach";
import { SCHEMAS, SCORE_SYSTEM, persona, prompts, understandSchema } from "../lib/prompts";
import { LANGUAGES, uiFor, type Language } from "../lib/languages";
import { romanChunks, validRoman } from "../lib/voice";
import { needsDisplay } from "../lib/display";
import { MAX_EMPTY_ROUNDS, MAX_GAP_QUESTIONS, MAX_HINTS, actionsOf, createSession, formatApproachesSpeech, greetingCard, initialState, matchApproach, micLabel, stageOf, type SavedSession } from "../lib/session";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fakeMic, setupPage, speak, wav, VOICE_WAV } from "./helpers";

test.beforeEach(({ page }) => setupPage(page));

// A Restatement: message is the spoken Restatement, already ending with the confirmation question
const UNDERSTOOD = {
  steps: [{ step: "complement check", said: true }],
  move: "restate",
  message: "Tumhara approach: hash map mein har number ka complement check karo. Sahi hai?",
  pseudocode: ["Create an empty hash map", "Loop through nums", "Return both indices when the complement is found"],
  interview: "First, I store each number in a hash map. This runs in O(n) time and O(n) space.",
};

// The coach's answer when the Student's reply to a Restatement is only a yes / only a no
const CONFIRMED = { ...UNDERSTOOD, move: "confirmed", message: "", pseudocode: [], interview: "" };
const REJECTED = { ...CONFIRMED, move: "rejected" };

// Mocks Gemini via the route and records every POST body so tests can check what was sent.
async function mockCoach(page: Page, understandReplies: object[]) {
  const sent: { step: string; transcript: string; reference?: string; questions_asked?: number; hints_given?: number; script?: string }[] = [];
  await page.route("**/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    sent.push(body);
    if (body.step === "score")
      return route.fulfill({ json: { attempt: true, score: 4, strength: "You named the complexity.", improve: "Say 'because' before the map lookup." } });
    return route.fulfill({ json: understandReplies.shift() ?? UNDERSTOOD });
  });
  return sent;
}

test("main screen works without an API key", async ({ page, request }) => {
  await page.goto("/coding");
  await expect(page.getByRole("heading", { name: "Two Sum", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Hold to speak/ })).toBeVisible();
  await expect(page.getByText("GEMINI_API_KEY not set")).toBeVisible();

  const res = await request.post("/api/coach", { data: { step: "understand", transcript: "hash map" } });
  expect(res.status()).toBe(503);
});

test("coach column: Script (labelled) and Hands-free behind Settings; the Student's bubble carries the language mark; the Restatement lists its Pseudocode", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [UNDERSTOOD]);
  await page.goto("/coding");

  const settings = page.getByRole("button", { name: "Settings" });
  const script = page.getByRole("combobox", { name: "Script" });
  const handsFree = page.getByRole("switch", { name: "Hands-free" });
  await expect(script).toBeHidden();
  await expect(handsFree).toBeHidden();
  await settings.click();
  await expect(settings).toHaveAttribute("aria-expanded", "true");
  await expect(script).toBeVisible();
  await expect(page.locator(".settings").getByText("Script", { exact: true })).toBeVisible();
  await expect(handsFree).toBeVisible();

  await speak(page, "hash map banaunga");
  const you = page.locator(".card.you");
  await expect(you).toHaveText("hash map banaunga"); // the mark is drawn by CSS, not part of the text
  await expect(you).toHaveAttribute("data-mark", LANGUAGES.hinglish.mark);
  await expect(page.locator(".steps li")).toHaveText(UNDERSTOOD.pseudocode);
});

test("full flow: Approach → Restatement → Confirmation → Pseudocode → Attempt → Explanation Score", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [UNDERSTOOD, CONFIRMED]);
  await page.goto("/coding");

  await speak(page, "main ek hash map banaunga aur complement check karunga");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await expect(page.getByText(UNDERSTOOD.message)).toBeVisible();
  expect(sent[0]).toMatchObject({ language: "hinglish", script: "roman", hints_given: 0 });

  await speak(page, "haan");
  await expect(page.getByText("Interview mein aise bolo")).toBeVisible();
  expect(sent[1].transcript).toMatch(/\nStudent \(reply to restatement\): haan$/); // the coach decides it's a yes
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("# 1. Create an empty hash map");

  await speak(page, "First I use a hash map because lookup is constant time");
  await expect(page.getByText("Score: 4/5")).toBeVisible();
  expect(sent.at(-1)).toMatchObject({ step: "score", reference: UNDERSTOOD.interview });
});

const QUESTION = { ...CONFIRMED, steps: [{ step: "check before insert", said: false }], move: "question", message: "Agar same number do baar aaye toh?" };
const HINT = { ...QUESTION, move: "hint", message: "Pehle complement check karo, phir number map mein daalo." };

test("Gap Question: the coach gets the whole conversation, including its own question", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [QUESTION]);
  await page.goto("/coding");

  await speak(page, "do loops lagaunga");
  await expect(page.getByText("Agar same number do baar aaye toh?")).toBeVisible();

  await speak(page, "index alag hona chahiye");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  expect(sent[1]).toMatchObject({
    transcript: "Student: do loops lagaunga\nNischay (question): Agar same number do baar aaye toh?\nStudent: index alag hona chahiye",
    questions_asked: 1,
  });
});

test("Stuck: 'pata nahi' gets only a Hint; the Student says the step back before any Restatement", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [QUESTION, HINT]);
  await page.goto("/coding");

  await speak(page, "hash map banaunga");
  await expect(page.getByText(QUESTION.message)).toBeVisible();
  await speak(page, "pata nahi");

  await expect(page.locator(".card.nischay", { hasText: HINT.message })).toContainText("Hint");
  await expect(page.getByText("Maine yeh samjha")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Haan, sahi hai" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hint do" })).toBeVisible(); // the Gap Question is still open
});

// The server turns a third question into a Hint (gate, MAX_GAP_QUESTIONS); the session counts and sends what was asked
test(`Question cap: after ${MAX_GAP_QUESTIONS} Gap Questions the count reaches the coach and its Hint is shown`, async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [QUESTION, { ...QUESTION, message: "Q2?" }, { ...HINT, message: "Q3 hint." }]);
  await page.goto("/coding");

  await speak(page, "hash map banaunga");
  await expect(page.getByText(QUESTION.message)).toBeVisible();
  await speak(page, "jawab 1");
  await expect(page.getByText("Q2?")).toBeVisible();
  await speak(page, "jawab 2");

  await expect(page.locator(".card.nischay", { hasText: "Q3 hint." })).toContainText("Hint");
  expect(sent.map((b) => b.questions_asked)).toEqual([0, 1, 2]);
});

test("one card per Nischay turn, all the way to the score", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [QUESTION, HINT, UNDERSTOOD, CONFIRMED]);
  await page.goto("/coding");
  const nischay = page.locator(".card.nischay");
  const turn = async (said: string, total: number) => {
    await speak(page, said);
    await expect(nischay).toHaveCount(total);
  };
  await turn("hash map", 2);
  await turn("pata nahi", 3);
  await turn("pehle check, phir daalo", 4);
  await turn("haan", 5);
  await turn("First I store each number…", 6);
  // the Model Explanation is the second part of the Confirmation card; the score card ends the Explanation
  await expect(nischay.nth(4)).toContainText(UNDERSTOOD.interview);
  await expect(nischay.nth(5)).toContainText("Score: 4/5");
  await expect(nischay.nth(5)).toContainText(uiFor("english").done);
});

test("a failing score says to try again in the same card, and the Student stays to repeat", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [UNDERSTOOD, CONFIRMED]);
  await page.route("**/api/coach", async (route) =>
    route.request().postDataJSON()?.step === "score"
      ? route.fulfill({ json: { attempt: true, score: 2, strength: "Clear start.", improve: "Name the complexity." } })
      : route.fallback(),
  );
  await page.goto("/coding");
  await speak(page, "hash map");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await speak(page, "haan");
  await expect(page.getByText("Interview mein aise bolo")).toBeVisible();
  await speak(page, "I use a map");
  const score = page.locator(".card.nischay", { hasText: "Score: 2/5" });
  await expect(score).toContainText(uiFor("english").tryAgain);
  await expect(page.locator(".card.nischay")).toHaveCount(4);
});

test("a Hint writes no Pseudocode; only Confirmation does", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [{ ...HINT, pseudocode: ["Hint step"] }, UNDERSTOOD, CONFIRMED]);
  await page.goto("/coding");
  const code = page.locator(".monaco-editor .view-lines");
  await expect(code).toBeVisible({ timeout: 20_000 }); // Monaco loads from a CDN

  await speak(page, "hash map");
  await expect(page.getByText(HINT.message)).toBeVisible();
  await expect(code).not.toContainText("# 1.");
  await speak(page, "pehle check karunga");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await expect(code).not.toContainText("# 1.");
  await speak(page, "haan");
  await expect(code).toContainText("# 1. Create an empty hash map");
  await expect(code).not.toContainText("Hint step");
});

test("hints are counted and sent; after 2 the next reply may restate", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [HINT, { ...HINT, message: "Hint 2." }, UNDERSTOOD]);
  await page.goto("/coding");

  await speak(page, "pata nahi");
  await expect(page.getByText(HINT.message)).toBeVisible();
  await speak(page, "abhi bhi pata nahi");
  await expect(page.getByText("Hint 2.")).toBeVisible();
  await speak(page, "hint do");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  expect(sent.map((b) => b.hints_given)).toEqual([0, 1, 2]);
});

test("Hint do button asks for a Hint while a Gap Question is open", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [QUESTION, HINT]);
  await page.goto("/coding");

  await speak(page, "hash map banaunga");
  await page.getByRole("button", { name: "Hint do" }).click();

  await expect(page.getByText(HINT.message)).toBeVisible();
  // Roman Script: the "you" card shows the button's label, the coach reads it in native script
  await expect(page.locator(".card.you").last()).toHaveText("Hint do");
  expect(sent[1].transcript).toMatch(new RegExp(`\nStudent: ${uiFor("hinglish", "native").askHint}$`));
});

test("Sarvam transcript replaces the browser's rough preview", async ({ page }) => {
  await fakeMic(page, "tone");
  const sent = await mockCoach(page, []);
  let audioBytes = 0;
  await page.route("**/api/transcribe", async (route) => {
    audioBytes = route.request().postDataBuffer()?.length ?? 0;
    await route.fulfill({ json: { transcript: "main ek hash map banaunga", language: "hi-IN" } });
  });
  await page.goto("/coding");

  await page.evaluate(() => (window as unknown as { __said: string[] }).__said.push("mane ek has map"));
  await page.keyboard.down("Space");
  await expect(page.locator(".mic.on")).toBeVisible(); // mic actually recording
  await page.waitForTimeout(500);
  await page.keyboard.up("Space");

  await expect(page.locator(".card.you")).toHaveText("main ek hash map banaunga");
  expect(audioBytes).toBeGreaterThan(0);
  expect(sent[0].transcript).toBe("Student: main ek hash map banaunga");
});

// Holds Space for `ms` with nothing queued for the browser recognizer, i.e. the Student says nothing.
async function holdSilently(page: Page, ms: number) {
  await expect(page.locator(".mic")).toBeEnabled(); // a press while the coach is still thinking is ignored
  await page.keyboard.down("Space");
  await expect(page.locator(".mic.on")).toBeVisible(); // mic actually recording
  await page.waitForTimeout(ms);
  await page.keyboard.up("Space");
}

async function countTranscribeCalls(page: Page, reply: { status: number; json: object }) {
  const calls = { n: 0 };
  await page.route("**/api/transcribe", (route) => {
    calls.n++;
    return route.fulfill(reply);
  });
  return calls;
}

test("silent hold: no Sarvam call, one friendly line, no error", async ({ page }) => {
  await fakeMic(page, "silence");
  await mockCoach(page, []);
  const calls = await countTranscribeCalls(page, { status: 200, json: { transcript: "" } });
  await page.goto("/coding");

  await holdSilently(page, 600);

  await expect(page.getByText("Kuch sunai nahi diya")).toBeVisible();
  expect(calls.n).toBe(0);
  await expect(page.locator(".card.error")).toHaveCount(0);
});

test("quick tap: no Sarvam call, tells the Student to hold the mic", async ({ page }) => {
  await fakeMic(page, "tone");
  await mockCoach(page, []);
  const calls = await countTranscribeCalls(page, { status: 200, json: { transcript: "" } });
  await page.goto("/coding");

  await expect(page.locator(".mic")).toBeEnabled();
  // Down and up in the same instant: two separate key presses from the test can land over 300 ms apart on a busy machine
  await page.evaluate(() => {
    for (const type of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(type, { code: "Space" }));
  });

  await expect(page.getByText(uiFor("hinglish", "roman").holdLonger)).toBeVisible();
  expect(calls.n).toBe(0);
});

test("Sarvam failure: browser transcript used, one soft note per session, no error card", async ({ page }) => {
  await fakeMic(page, "tone");
  const sent = await mockCoach(page, [QUESTION]);
  await countTranscribeCalls(page, { status: 502, json: { error: "Failed to read the file" } });
  await page.goto("/coding");

  for (const said of ["hash map banaunga", "index alag rakhunga"]) {
    await page.evaluate((t) => (window as unknown as { __said: string[] }).__said.push(t), said);
    await holdSilently(page, 500);
    await expect(page.locator(".card.you", { hasText: said })).toBeVisible();
  }

  await expect(page.getByText("Behtar transcription abhi nahi chal rahi")).toHaveCount(1);
  await expect(page.locator(".card.error")).toHaveCount(0);
  expect(sent[0].transcript).toBe("Student: hash map banaunga");
});

test("Access Code refused (401): the turn ends there, the browser transcript is not sent to the coach", async ({ page }) => {
  await fakeMic(page, "tone");
  const sent = await mockCoach(page, [QUESTION]);
  const calls = await countTranscribeCalls(page, { status: 401, json: { error: "access code" } });
  await page.goto("/coding");

  await page.evaluate(() => (window as unknown as { __said: string[] }).__said.push("hash map banaunga"));
  await holdSilently(page, 500);
  await expect.poll(() => calls.n).toBe(1);
  await page.waitForTimeout(300); // the browser transcript would have been sent by now
  expect(sent).toHaveLength(0);
  await expect(page.locator(".card.you")).toHaveCount(0);
});

test("Model Explanation is spoken only on request, fetched once, replays reuse it (Sarvam bills per character)", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [UNDERSTOOD, CONFIRMED]);
  const spoken: string[] = [];
  await page.route("**/api/speak", async (route) => {
    spoken.push(route.request().postDataJSON().text);
    await route.fulfill({ body: Buffer.from("fake mp3"), contentType: "audio/mpeg" });
  });
  await page.goto("/coding");

  await speak(page, "hash map use karunga");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await speak(page, "haan");
  await expect(page.getByText("Interview mein aise bolo")).toBeVisible();
  await page.waitForTimeout(300);
  expect(spoken).toEqual([]); // no surprise voice
  await page.getByRole("button", { name: /Suno/ }).click();
  await expect(page.getByRole("button", { name: /Suno/ })).toBeEnabled();
  await page.getByRole("button", { name: /Suno/ }).click();

  await expect.poll(() => spoken).toEqual([UNDERSTOOD.interview]);
});

// A real MP3 (1 s cut from a Sarvam reply), so MediaSource can decode it.
const VOICE_MP3 = readFileSync(path.join(__dirname, "fixtures/voice.mp3")).toString("base64");

// route.fulfill can't hold part of a body, so fetch is replaced in the page: /api/speak sends the first half of the MP3
// at once, the rest once the test calls __release (an abort errors the body, as a real fetch would). Counts requests
// (__speaks) and browser-voice use (__synth); `plays` collects each play() of a reply (not the unlock).
async function streamSpeak(page: Page) {
  const plays: string[] = [];
  page.on("console", (m) => m.text().startsWith("play:") && plays.push(m.text()));
  await page.addInitScript((mp3) => {
    const w = window as unknown as { __speaks: number; __synth: number; __release: () => void };
    w.__speaks = w.__synth = 0;
    speechSynthesis.speak = () => w.__synth++;
    const bytes = Uint8Array.from(atob(mp3), (c) => c.charCodeAt(0));
    const real = window.fetch;
    window.fetch = (input, init) => {
      if (!String(input).endsWith("/api/speak")) return real(input, init);
      w.__speaks++;
      const half = bytes.length >> 1;
      const body = new ReadableStream({
        async start(c) {
          init?.signal?.addEventListener("abort", () => c.error(new DOMException("aborted", "AbortError")));
          c.enqueue(bytes.slice(0, half));
          await new Promise((r) => (w.__release = () => r(null)));
          if (init?.signal?.aborted) return;
          c.enqueue(bytes.slice(half));
          c.close();
        },
      });
      return Promise.resolve(new Response(body, { headers: { "Content-Type": "audio/mpeg" } }));
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const p = play.call(this);
      if (this.src.startsWith("blob:")) p.then(() => console.log("play:ok"), (e: Error) => console.log(`play:${e.name}`));
      return p;
    };
  }, VOICE_MP3);
  const count = () =>
    page.evaluate(() => {
      const w = window as unknown as { __speaks: number; __synth: number };
      return { __speaks: w.__speaks, __synth: w.__synth };
    });
  return { plays, count, release: () => page.evaluate(() => (window as unknown as { __release: () => void }).__release()) };
}

async function toModelExplanation(page: Page) {
  await page.goto("/coding");
  await speak(page, "hash map use karunga");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await speak(page, "haan");
  await expect(page.getByText("Interview mein aise bolo")).toBeVisible();
}

test("streamed voice: playback starts before the whole reply is downloaded, replays are not re-fetched", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [UNDERSTOOD, CONFIRMED]);
  const { plays, count, release } = await streamSpeak(page);
  await toModelExplanation(page);

  await page.getByRole("button", { name: /Suno/ }).click();
  await expect.poll(() => plays).toEqual(["play:ok"]); // playing on the first half
  await release();
  await expect(page.locator(".mic.speaking")).toHaveCount(0, { timeout: 5000 }); // the voice ended
  await page.getByRole("button", { name: /Suno/ }).click();
  await expect.poll(() => plays).toEqual(["play:ok", "play:ok"]);
  expect((await count()).__speaks).toBe(1);
});

test("streamed voice: Listen again while the line is still streaming fetches it afresh, no browser voice", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [UNDERSTOOD, CONFIRMED]);
  const { plays, count } = await streamSpeak(page);
  await toModelExplanation(page);

  await page.getByRole("button", { name: /Suno/ }).click();
  await expect.poll(() => plays).toEqual(["play:ok"]);
  await page.getByRole("button", { name: /Suno/ }).click(); // the first stream is still held
  await expect.poll(() => plays).toEqual(["play:ok", "play:ok"]);
  expect(await count()).toEqual({ __speaks: 2, __synth: 0 });
});

test("Correction: rejecting a Restatement re-sends the Approach with the fix", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, []);
  await page.goto("/coding");

  await speak(page, "hash map use karunga");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();

  await page.getByRole("button", { name: "Nahi, fix karo" }).click();
  await expect(page.getByText("Kaunsa part galat hai?")).toBeVisible();

  await speak(page, "index store karna hai value nahi");
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1].transcript).toBe(
    `Student: hash map use karunga\nNischay (restatement): ${UNDERSTOOD.message}\nStudent: ${uiFor("hinglish", "native").confirmNo}\n` +
      `Nischay (clarify): ${uiFor("hinglish", "native").whichPart}\nStudent: index store karna hai value nahi`,
  );
  // Monaco loads from a CDN, so wait for it before checking it's empty ("not found" would fail the negative check)
  await expect(page.locator(".monaco-editor .view-lines")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".monaco-editor .view-lines")).not.toContainText("# 1.");
});

test("a 'haan' after rejecting a Restatement never confirms it (#101)", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [UNDERSTOOD, CONFIRMED]); // even if the model called "haan" a yes
  await page.goto("/coding");

  await speak(page, "hash map use karunga");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await page.getByRole("button", { name: "Nahi, fix karo" }).click();
  await expect(page.getByText("Kaunsa part galat hai?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Nahi, fix karo" })).toBeHidden(); // no longer confirming

  await speak(page, "haan");
  await expect.poll(() => sent.length).toBe(2);
  expect(classifyRestatementReply(sent[1].transcript)).toBe("rejected"); // the real server: a yes names no part
  await expect(page.getByText("Kaunsa part galat hai?")).toHaveCount(2); // asked again, not silence
  await expect(page.locator(".monaco-editor .view-lines")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".monaco-editor .view-lines")).not.toContainText("# 1.");
  await expect(page.getByText("Interview mein aise bolo")).toBeHidden();
});

test("a spoken 'nahi' to a Restatement leaves confirming too, and a 'haan' then asks again (#101)", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [UNDERSTOOD, REJECTED, REJECTED]);
  await page.goto("/coding");

  await speak(page, "hash map use karunga");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await speak(page, "nahi");
  await expect(page.getByText("Kaunsa part galat hai?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Nahi, fix karo" })).toBeHidden();

  await speak(page, "haan");
  await expect(page.getByText("Kaunsa part galat hai?")).toHaveCount(2);
  expect(sent[2].transcript).toBe(
    `Student: hash map use karunga\nNischay (restatement): ${UNDERSTOOD.message}\nStudent (reply to restatement): nahi\n` +
      `Nischay (clarify): ${uiFor("hinglish", "native").whichPart}\nStudent: haan`,
  );
  await expect(page.locator(".monaco-editor .view-lines")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".monaco-editor .view-lines")).not.toContainText("# 1.");
});

test("classifyRestatementReply after 'which part?': a yes or no is a rejection, a named part goes to the model (#101)", () => {
  const clarify = "Nischay (restatement): x. Sahi hai?\nStudent: Nahi, fix karo\nNischay (clarify): Kaunsa part galat hai?";
  expect(classifyRestatementReply(`${clarify}\nStudent: haan`)).toBe("rejected");
  expect(classifyRestatementReply(`${clarify}\nStudent: nahi`)).toBe("rejected");
  expect(classifyRestatementReply(`${clarify}\nStudent: index store karna hai value nahi`)).toBeNull();
  expect(classifyRestatementReply(`${clarify}\nStudent: right`)).toBeNull(); // may mean the right pointer
  expect(classifyRestatementReply(`${clarify}\nStudent: the first one is good`)).toBeNull();
  expect(classifyRestatementReply("Nischay (question): x?\nStudent: haan")).toBeNull(); // no clarify: not a reply
  expect(classifyRestatementReply("Nischay (restatement): x. Sahi hai?\nStudent (reply to restatement): right")).toBe("confirmed");
  // the model always gets a correction after "which part?": a bare yes/no never reaches it, so it may not answer rejected
  expect(prompts.understand(`${clarify}\nStudent: index`, 0, 0)).toMatch(/right after "Nischay \(clarify\)" is a correction[^\n]*counts as said/);
});

test("Language: picking Tamil coaches, transcribes and shows its UI in it, and is remembered", async ({ page }) => {
  const tamilUi = uiFor("tamil", "roman");
  await fakeMic(page, "tone");
  const sent = await mockCoach(page, [UNDERSTOOD, REJECTED]);
  const transcribeLanguages: string[] = [];
  await page.route("**/api/transcribe", async (route) => {
    const said = ["naan hash map use pannuven", "illa"][transcribeLanguages.length];
    transcribeLanguages.push(/name="language"\r\n\r\n(\w+)/.exec(route.request().postDataBuffer()?.toString("latin1") ?? "")?.[1] ?? "");
    await route.fulfill({ json: { transcript: said, language: "ta-IN" } });
  });
  await page.goto("/coding");

  await page.getByRole("combobox", { name: "Language" }).selectOption("tamil");
  await expect(page.getByText(tamilUi.greeting)).toBeVisible();

  await page.keyboard.down("Space");
  await page.waitForTimeout(500);
  await page.keyboard.up("Space");
  await expect(page.getByRole("button", { name: tamilUi.confirmYes })).toBeVisible();

  // a spoken "no" in Tamil: the coach recognises it, the session asks which part
  await page.keyboard.down("Space");
  await page.waitForTimeout(500);
  await page.keyboard.up("Space");
  await expect(page.getByText(tamilUi.whichPart)).toBeVisible();

  expect(transcribeLanguages).toEqual(["tamil", "tamil"]);
  expect(sent.map((b) => (b as { language?: string }).language)).toEqual(["tamil", "tamil"]);

  await page.reload();
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue("tamil");
  await expect(page.getByText(tamilUi.greeting)).toBeVisible();
});

test("Gap Question is counted and shows the Hint button", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [QUESTION, { ...QUESTION, message: "Q2?" }, HINT]);
  await page.goto("/coding");

  await speak(page, "do loops lagaunga");
  await expect(page.getByText(QUESTION.message)).toBeVisible();
  await expect(page.getByRole("button", { name: "Hint do" })).toBeVisible();

  await speak(page, "jawab 1");
  await expect(page.getByText("Q2?")).toBeVisible();
  expect(sent.map((b) => b.questions_asked)).toEqual([0, 1]);
});

test("the 'share the problem' reply is not a Gap Question: not counted, no Hint button", async ({ page }) => {
  await fakeMic(page);
  const share = { ...CONFIRMED, steps: [], move: "share_problem", message: "Pehle problem batao, phir approach." };
  const sent = await mockCoach(page, [share]);
  await page.goto("/coding");

  await speak(page, "hash map");
  await expect(page.getByText(share.message)).toBeVisible();
  await expect(page.getByRole("button", { name: "Hint do" })).toHaveCount(0);
  await speak(page, "two sum, hash map se");
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1].questions_asked).toBe(0);
});

test("an empty Restatement never shows a blank card: the Student stays in the Approach step", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [{ ...UNDERSTOOD, message: "" }, CONFIRMED]);
  await page.goto("/coding");

  await speak(page, "main ek hash map banaunga");
  await expect.poll(() => sent.length).toBe(1);
  await expect(page.getByRole("button", { name: "Haan, sahi hai" })).toHaveCount(0);
  await expect(page.getByText("Maine yeh samjha")).toHaveCount(0);

  // "confirmed" with nothing to confirm does the same, and writes no Pseudocode
  await speak(page, "haan");
  await expect.poll(() => sent.length).toBe(2);
  await expect(page.getByText("Interview mein aise bolo")).toHaveCount(0);
  await expect(page.getByText("Maine yeh samjha")).toHaveCount(0);
  await expect(page.locator(".card.nischay")).toHaveCount(1); // only the greeting
});

test("a Pseudocode step with a line break stays one comment line in the editor", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [{ ...UNDERSTOOD, pseudocode: ["Create an empty hash map", "Loop through\nnums\r\n  once", "Return the indices"] }, CONFIRMED]);
  await page.goto("/coding");

  await speak(page, "main ek hash map banaunga");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await speak(page, "haan");
  const code = page.locator(".monaco-editor .view-lines");
  await expect(code).toContainText("# 2. Loop through nums once");
  await expect(code).toContainText("# 3. Return the indices"); // not pushed down by an un-commented line
});

test("the coach persona carries the Language Mix's name and tone rules", () => {
  const p = { title: "Two Sum", statement: "Given nums…" };
  expect(persona(p, "tamil")).toContain("Tamil and English mix");
  expect(persona(p, "marathi")).toContain('"आहे" not "है"'); // Marathi tone rules, in native script
  expect(persona(p, "tamil")).not.toContain("आहे");
  expect(persona(p, "hinglish")).toContain('Address the student as "तुम", with its verb forms, never "तू"');
});

test("the coach persona: the respectful 'you' in every Language Mix, no endearments", () => {
  const p = { title: "Two Sum", statement: "Given nums…" };
  for (const lang of Object.keys(LANGUAGES) as Language[]) {
    const you = (LANGUAGES[lang] as { you?: readonly [string, string] }).you;
    expect(persona(p, lang)).toContain(you ? `Address the student as "${you[0]}"` : 'Address the student as "you"');
    expect(persona(p, lang)).toContain('"beta"'); // named as banned: the model reached for it in English
  }
  expect(persona(p, "marathi")).toContain('"तुम्ही", with its verb forms, never "तू"');
});

test("understand prompt: correctness only, complexity is never a step or a question", () => {
  expect(prompts.understand("Student: combine both arrays and sort", 0, 0)).toMatch(/Time and space complexity are never steps\. Never ask about complexity/);
});

test("rate limited: one friendly card, no crash", async ({ page }) => {
  await fakeMic(page);
  await page.route("**/api/coach", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({ json: { keySet: true } })
      : route.fulfill({ status: 429, json: { error: "rate limited" } }),
  );
  await page.goto("/coding");

  await speak(page, "hash map");

  const busy = uiFor("hinglish", "roman").busy;
  await expect(page.locator(".card", { hasText: busy })).toHaveCount(1);
  await expect(page.locator(".card.error")).toHaveCount(0);
});

test("busy line in English (the Ui type makes every language set carry one)", () => {
  expect(uiFor("english").busy).toBe("Lots of students are practising right now. Please try again in a minute.");
});

// ---- Hands-free (#24): silence ends the turn

// Loads with Hands-free on, then taps the mic once: the loop never opens the mic on page load.
async function openHandsFree(page: Page) {
  await page.goto("/coding");
  await page.evaluate(() => localStorage.setItem("nischay.handsFree", "true"));
  await page.reload();
  await page.locator(".mic").click();
}

// Mocks Sarvam and records each clip's `seconds` form field.
async function recordTranscribes(page: Page, transcript = "main ek hash map banaunga") {
  const seconds: number[] = [];
  await page.route("**/api/transcribe", (route) => {
    seconds.push(Number(/name="seconds"\r\n\r\n([\d.]+)/.exec(route.request().postDataBuffer()?.toString("latin1") ?? "")?.[1]));
    return route.fulfill({ json: { transcript } });
  });
  return seconds;
}

test("Hands-free: speech then silence sends one clip with no key press", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  const sent = await mockCoach(page, [QUESTION]);
  const clips = await recordTranscribes(page);
  await openHandsFree(page);

  await expect(page.getByText(QUESTION.message)).toBeVisible({ timeout: 5000 });
  expect(clips).toHaveLength(1);
  expect(sent[0].transcript).toBe("Student: main ek hash map banaunga");
  await expect(page.locator(".mic.on")).toBeVisible(); // listening again after the reply
  await expect(page.locator(".card.you.typing")).toHaveCount(0); // mic open but the Student is silent: no dots
  await expect(page.getByRole("status")).toHaveText(uiFor("hinglish", "roman").listening); // screen readers still hear it
});

test("Hands-free: a short pause does not end the turn", { tag: "@timing" }, async ({ page }) => {
  // The pause sits mid-way between SPECULATE_MS and SILENCE_MS.
  await fakeMic(page, [400, 900, 400]);
  const sent = await mockCoach(page, [QUESTION]);
  const clips = await recordTranscribes(page);
  await openHandsFree(page);

  await expect(page.getByText(QUESTION.message)).toBeVisible({ timeout: 6000 });
  await page.waitForTimeout(1500);
  expect(sent).toHaveLength(1); // one turn
  expect(clips).toHaveLength(2); // the pause passed SPECULATE_MS: an early clip, dropped when speech came back
  expect(clips[1]).toBeGreaterThanOrEqual(1.4); // the clip used holds both bursts
});

test("Hands-free: Start over stops listening and voice", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, [3000]);
  await mockCoach(page, []);
  const clips = await recordTranscribes(page);
  const spoken: string[] = [];
  await page.route("**/api/speak", (route) => {
    spoken.push(route.request().postDataJSON().text);
    return route.fulfill({ body: "fake mp3", contentType: "audio/mpeg" });
  });
  await openHandsFree(page);

  await expect(page.locator(".mic.on")).toBeVisible();
  await page.getByRole("button", { name: uiFor("hinglish", "roman").startOver }).click();
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await page.waitForTimeout(3500); // past the end of the tone plus SILENCE_MS
  expect(clips).toHaveLength(0);
  expect(spoken).toHaveLength(0);
  await expect(page.locator(".mic.on")).toHaveCount(0);
});

test("Hands-free stops after a coach error", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  await recordTranscribes(page);
  await page.route("**/api/coach", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({ json: { keySet: true } })
      : route.fulfill({ status: 502, json: { error: "boom" } }),
  );
  await openHandsFree(page);

  await expect(page.locator(".card.error")).toHaveCount(1, { timeout: 5000 });
  await page.waitForTimeout(2000);
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await expect(page.locator(".card.error")).toHaveCount(1);
});

test("Hands-free toggle off returns to hold-to-talk and is remembered across reload", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "silence");
  const sent = await mockCoach(page, [QUESTION]);
  await openHandsFree(page);
  const toggle = page.getByRole("switch", { name: "Hands-free" });
  const settings = page.getByRole("button", { name: "Settings" });
  await settings.click();

  await expect(toggle).toBeChecked();
  await expect(page.locator(".mic.on")).toBeVisible();
  await toggle.uncheck();
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Hold to speak/ })).toBeVisible();

  await page.reload();
  await settings.click();
  await expect(toggle).not.toBeChecked();
  await page.waitForTimeout(500);
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await speak(page, "hash map banaunga"); // hold-to-talk still works (a tap on a silent mic: browser transcript)
  await expect(page.getByText(QUESTION.message)).toBeVisible();
  expect(sent[0].transcript).toBe("Student: hash map banaunga");
});

test("Hands-free: the mic waits for a tap, not the page load", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "tone");
  await page.goto("/coding");
  await page.evaluate(() => localStorage.setItem("nischay.handsFree", "true"));
  await page.reload();
  await page.waitForTimeout(800);
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Tap to talk/ })).toBeVisible();
});

test("Hands-free: a click-length noise is not a turn", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, [100]);
  const clips = await recordTranscribes(page);
  await openHandsFree(page);

  await expect(page.locator(".mic.on")).toBeVisible();
  await page.waitForTimeout(2500);
  expect(clips).toHaveLength(0);
  await expect(page.locator(".mic.on")).toBeVisible();
});

test("Hands-free: clicks spread over a few seconds don't add up to a turn", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, [100, 800, 100, 800, 100, 800, 100]);
  const clips = await recordTranscribes(page);
  await openHandsFree(page);

  await expect(page.locator(".mic.on")).toBeVisible();
  await page.waitForTimeout(5000);
  expect(clips).toHaveLength(0);
});

test("Hands-free: a transcript that arrives after Start over is dropped", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  const sent = await mockCoach(page, []);
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  let arrived = false;
  await page.route("**/api/transcribe", async (route) => {
    arrived = true;
    await held;
    await route.fulfill({ json: { transcript: "main ek hash map banaunga" } });
  });
  await openHandsFree(page);

  await expect.poll(() => arrived, { timeout: 5000 }).toBe(true);
  await page.getByRole("button", { name: uiFor("hinglish", "roman").startOver }).click();
  release();
  await page.waitForTimeout(1000);
  await expect(page.locator(".card.you")).toHaveCount(0);
  expect(sent).toHaveLength(0);
});

test("Hands-free: the transcript is requested during the quiet window, not after it", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  await mockCoach(page, [QUESTION]);
  await page.route("**/api/transcribe", (route) => route.fulfill({ json: { transcript: "main ek hash map banaunga" } }));
  // Order, not wall-clock gaps (a busy machine bunches the level ticks): when the first transcript request
  // leaves, and when the mic first turns off. In the page: the off moment can be too short to poll once the reply is spoken.
  await page.addInitScript(() => {
    const w = window as unknown as { __sttAt?: number; __offAt?: number };
    const f = window.fetch;
    window.fetch = (input, init) => {
      if (String(input instanceof Request ? input.url : input).includes("/api/transcribe")) w.__sttAt ??= performance.now();
      return f(input, init);
    };
    let wasOn = false;
    setInterval(() => {
      const on = !!document.querySelector(".mic.on");
      if (wasOn && !on) w.__offAt ??= performance.now(); // late on a busy machine, which only widens the gap
      wasOn ||= on;
    }, 10);
  });
  await openHandsFree(page);

  const times = () =>
    page.evaluate(() => {
      const { __sttAt, __offAt } = window as unknown as { __sttAt?: number; __offAt?: number };
      return { __sttAt, __offAt };
    });
  await expect.poll(async () => (await times()).__offAt, { timeout: 5000 }).toBeGreaterThan(0); // the turn ends at SILENCE_MS
  const { __sttAt, __offAt } = await times();
  expect(__sttAt).toBeLessThan(__offAt!); // sent at SPECULATE_MS of quiet, while the mic was still open
  await expect(page.getByText(QUESTION.message)).toBeVisible();
});

test("Hands-free: speaking again after the early transcript drops it; one coach call with the full turn", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, [600, 800, 600]);
  const sent = await mockCoach(page, [QUESTION]);
  const replies = ["part one", "part one part two"];
  await page.route("**/api/transcribe", (route) => route.fulfill({ json: { transcript: replies.shift() ?? "extra" } }));
  await openHandsFree(page);

  await expect(page.getByText(QUESTION.message)).toBeVisible({ timeout: 6000 });
  await page.waitForTimeout(500);
  expect(sent).toHaveLength(1);
  expect(sent[0].transcript).toMatch(/part one part two$/);
});

test("Hands-free label in every UI language set", () => {
  for (const l of Object.keys(LANGUAGES) as Language[]) expect(uiFor(l).handsFree).toBeTruthy();
});

// ---- Hands-free (#25): every reply spoken, no listening while Nischay speaks

// Records each speak request; `holdMs` delays the reply, as a slow voice would.
async function recordSpeaks(page: Page, holdMs = 0) {
  const spoken: { text: string; language: string }[] = [];
  await page.route("**/api/speak", async (route) => {
    const { text, language } = route.request().postDataJSON(); // the web page also sends stream: true
    spoken.push({ text, language });
    if (holdMs) await new Promise((r) => setTimeout(r, holdMs));
    await route.fulfill({ body: VOICE_WAV, contentType: "audio/wav" });
  });
  return spoken;
}

test("Hands-free: replies are spoken without a tap", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  await mockCoach(page, [UNDERSTOOD]);
  await recordTranscribes(page);
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  await expect(page.getByText("Maine yeh samjha")).toBeVisible({ timeout: 5000 });
  await expect.poll(() => spoken[0]).toEqual({ text: UNDERSTOOD.message, language: "hinglish" });
  await page.getByRole("button", { name: "Haan, sahi hai" }).click();
  // one card in two parts: the Language Mix lead-in, then the Model Explanation in the English voice.
  // Roman Script: the lead-in is shown in Roman letters but spoken in native script.
  await expect(page.getByText(uiFor("hinglish", "roman").nowYou)).toBeVisible();
  await expect
    .poll(() => spoken.slice(1))
    .toEqual([
      { text: uiFor("hinglish", "native").nowYou, language: "hinglish" },
      { text: UNDERSTOOD.interview, language: "english" },
    ]);
});

test("Hands-free: no listening while Nischay speaks", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  await mockCoach(page, [QUESTION]);
  const clips = await recordTranscribes(page);
  // 3 s of voice checked at 1.8 s: Playwright may notice the reply a few hundred ms late
  const spoken = await recordSpeaks(page, 3000);
  await openHandsFree(page);

  await expect(page.getByText(QUESTION.message)).toBeVisible({ timeout: 5000 });
  await expect(page.locator(".mic.speaking")).toBeVisible();
  await page.waitForTimeout(1800);
  await expect(page.locator(".mic.on")).toHaveCount(0);
  expect(clips).toHaveLength(1);
  await expect(page.locator(".mic.on")).toBeVisible({ timeout: 4000 }); // the voice ended: listening again
  expect(spoken).toHaveLength(1);
});

const pauseButton = (page: Page) => page.getByRole("button", { name: uiFor("hinglish", "roman").pause });

test("Hands-free: the mic button while Nischay speaks stops the voice and listens at once", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  await mockCoach(page, [QUESTION]);
  const clips = await recordTranscribes(page);
  await recordSpeaks(page, 3000);
  await openHandsFree(page);

  await expect(page.locator(".mic.speaking")).toBeVisible({ timeout: 5000 });
  await expect(page.locator(".mic")).toContainText("Tap to interrupt");
  await page.locator(".mic").click(); // one tap: interrupt
  await expect(page.locator(".mic.on")).toBeVisible();
  await expect(page.locator(".mic")).toHaveAttribute("aria-pressed", "true");
  await expect(pauseButton(page)).toBeVisible(); // the loop is still running
  expect(clips).toHaveLength(1);
});

test("Hands-free: the Pause button while Nischay speaks pauses, and the mic button plays again", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  await mockCoach(page, [QUESTION]);
  const clips = await recordTranscribes(page);
  await recordSpeaks(page, 3000);
  await page.goto("/coding");
  await page.evaluate(() => localStorage.setItem("nischay.handsFree", "true"));
  await page.reload();
  await expect(pauseButton(page)).toHaveCount(0); // not running yet: nothing to pause
  await page.locator(".mic").click();

  await expect(page.locator(".mic.speaking")).toBeVisible({ timeout: 5000 });
  await pauseButton(page).click();
  await expect(page.locator(".mic.speaking")).toHaveCount(0);
  await expect(pauseButton(page)).toHaveCount(0);
  await page.waitForTimeout(3500); // past the voice's end: a paused loop doesn't listen again
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Tap to talk/ })).toBeVisible();

  await page.locator(".mic").click(); // play
  await expect(page.locator(".mic.on")).toBeVisible();
  expect(clips).toHaveLength(1);
});

test("Hands-free: the mic button while listening does nothing; silence still ends the turn", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, [1500]);
  const sent = await mockCoach(page, [QUESTION]);
  const clips = await recordTranscribes(page);
  await openHandsFree(page);

  await expect(page.locator(".card.you.typing")).toBeVisible(); // the Student is talking
  await page.locator(".mic").click();
  await expect(page.locator(".mic.on")).toBeVisible(); // not paused, not sent early
  expect(clips).toHaveLength(0);
  await expect(page.getByText(QUESTION.message)).toBeVisible({ timeout: 6000 });
  expect(sent).toHaveLength(1);
});

test("Hands-free: the Pause button while listening drops the clip, instead of ending the turn", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, [3000]);
  const sent = await mockCoach(page, [QUESTION]);
  const clips = await recordTranscribes(page);
  await openHandsFree(page);

  await expect(page.locator(".card.you.typing")).toBeVisible(); // the Student is talking
  await pauseButton(page).click();
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await page.waitForTimeout(1500);
  expect(clips).toHaveLength(0);
  expect(sent).toHaveLength(0);
  await expect(page.locator(".mic.on")).toHaveCount(0);
});

test(`Hands-free: noise Sarvam hears no words in adds nothing, then pauses after ${MAX_EMPTY_ROUNDS} rounds (#53)`, { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "noise");
  const sent = await mockCoach(page, []);
  const clips = await recordTranscribes(page, "");
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);
  const notHeard = page.getByText(uiFor("hinglish", "roman").notHeard);

  await expect.poll(() => clips.length, { timeout: 15_000 }).toBe(MAX_EMPTY_ROUNDS - 1);
  await expect(notHeard).toHaveCount(0); // empty rounds before the last: no card
  await expect(notHeard).toHaveCount(1, { timeout: 8000 }); // the last: one card, then Hands-free pauses
  await page.waitForTimeout(2500); // a loop would have sent another clip by now
  expect(clips).toHaveLength(MAX_EMPTY_ROUNDS);
  await expect(notHeard).toHaveCount(1);
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Tap to talk/ })).toBeVisible();
  expect(spoken).toHaveLength(0); // not voiced
  expect(sent).toHaveLength(0);
});

// Any uncaught exception or console error on the page; a long run must end with none.
function pageErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

test("Hands-free: four turns in a row each end on silence, get a spoken reply and reopen the mic; no page errors", { tag: "@timing" }, async ({ page }) => {
  test.setTimeout(60_000);
  const errors = pageErrors(page);
  await fakeMic(page, "noise"); // a burst of speech on every mic open: every turn the Student talks
  const replies = [1, 2, 3, 4].map((i) => ({ ...QUESTION, message: `Sawaal number ${i}?` }));
  const sent = await mockCoach(page, [...replies]);
  const clips = await recordTranscribes(page);
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  for (const r of replies) {
    await expect(page.getByText(r.message)).toBeVisible({ timeout: 8000 });
    await expect.poll(() => spoken.map((s) => s.text)).toContain(r.message);
  }
  await expect(page.locator(".mic.on")).toBeVisible({ timeout: 8000 }); // still taking turns after the 4th reply
  expect(sent.slice(0, 4).every((b) => b.transcript.endsWith("main ek hash map banaunga"))).toBe(true);
  expect(clips.length).toBeGreaterThanOrEqual(4);

  await pauseButton(page).click(); // the loop stops for good
  await expect(page.locator(".mic.on")).toHaveCount(0);
  const turns = sent.length;
  await page.waitForTimeout(3000); // longer than a full turn
  expect(sent).toHaveLength(turns);
  await expect(page.locator(".mic.on, .mic.speaking")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Hands-free: interrupt the voice twice, Start over, and a second session still takes turns; no page errors", { tag: "@timing" }, async ({ page }) => {
  test.setTimeout(60_000);
  const errors = pageErrors(page);
  await fakeMic(page, "noise");
  const sent = await mockCoach(page, [QUESTION, HINT, { ...QUESTION, message: "Naye session ka sawaal?" }]);
  const clips = await recordTranscribes(page);
  await recordSpeaks(page, 3000); // a long voice, so there is time to cut it off
  await openHandsFree(page);
  const mic = page.locator(".mic");

  // interrupt 1: one tap stops the voice and listens; the Student's next turn gets the Hint
  await expect(page.locator(".mic.speaking")).toBeVisible({ timeout: 8000 });
  await mic.click();
  await expect(page.locator(".mic.on")).toBeVisible();
  await expect(page.getByText(HINT.message)).toBeVisible({ timeout: 8000 });

  // interrupt 2, then Pause before that turn ends: its clip is dropped
  await expect(page.locator(".mic.speaking")).toBeVisible();
  await mic.click();
  await expect(page.locator(".mic.on")).toBeVisible();
  await pauseButton(page).click();
  await expect(page.locator(".mic.speaking, .mic.on")).toHaveCount(0);
  await page.waitForTimeout(3500); // the cut-off voice's fetch settles; it must not play or reopen the mic
  await expect(page.locator(".mic.speaking, .mic.on")).toHaveCount(0);
  expect(sent).toHaveLength(2);

  // Start over, then a fresh session in the same tab
  await page.getByRole("button", { name: uiFor("hinglish", "roman").startOver }).click();
  await expect(page.getByText(HINT.message)).toHaveCount(0);
  await mic.click();
  await expect(page.getByText("Naye session ka sawaal?")).toBeVisible({ timeout: 8000 });
  expect(sent).toHaveLength(3);
  expect(clips.length).toBeGreaterThanOrEqual(3);
  await pauseButton(page).click(); // stop the loop before the test ends
  expect(errors).toEqual([]);
});

test("hold-to-talk: noise Sarvam hears no words in still gets the 'speak louder' line", async ({ page }) => {
  await fakeMic(page, "tone");
  await mockCoach(page, []);
  await recordTranscribes(page, "");
  await page.goto("/coding");

  await page.keyboard.down("Space");
  await page.waitForTimeout(600);
  await page.keyboard.up("Space");
  await expect(page.getByText(uiFor("hinglish", "roman").notHeard)).toHaveCount(1);
});

test("speaking label in every UI language set", () => {
  for (const l of Object.keys(LANGUAGES) as Language[]) expect(uiFor(l).speaking).toBeTruthy();
});

test("Hands-free: the same text in Hinglish and English is fetched once per language", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  const same = "Hash map mein complement dhundo.";
  await mockCoach(page, [{ ...UNDERSTOOD, message: same, interview: same }]); // the Restatement (Hinglish) and Model Explanation (English) match
  await recordTranscribes(page);
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  await expect(page.getByText("Maine yeh samjha")).toBeVisible({ timeout: 5000 });
  await page.getByRole("button", { name: "Haan, sahi hai" }).click();
  await expect.poll(() => spoken.filter((s) => s.text === same).map((s) => s.language)).toEqual(["hinglish", "english"]);
});

// /api/coach streams newline-delimited JSON (#28). route.fulfill can't hold part of a body, so fetch is replaced in the page:
// the first { speak } line at once, each later line (more { speak } lines, then `reply`) once the test calls release()
// (reply null: the stream ends without it).
async function streamCoach(page: Page, speaks: string[], reply: object | null) {
  await page.addInitScript(
    ([speaks, reply]) => {
      const real = window.fetch;
      window.fetch = (input, init) => {
        if (!String(input).endsWith("/api/coach") || init?.method !== "POST") return real(input, init);
        const enc = new TextEncoder();
        const lines = [...speaks.map((speak) => ({ speak })), ...(reply ? [reply] : [])];
        const body = new ReadableStream({
          async start(c) {
            for (const [i, line] of lines.entries()) {
              // the rest of the reply is still being generated (a fixed wait flaked on CI)
              if (i) await new Promise((r) => ((window as unknown as { __release: () => void }).__release = () => r(null)));
              c.enqueue(enc.encode(JSON.stringify(line) + "\n"));
            }
            if (!reply) await new Promise((r) => ((window as unknown as { __release: () => void }).__release = () => r(null)));
            c.close();
          },
        });
        return Promise.resolve(new Response(body, { headers: { "Content-Type": "application/x-ndjson" } }));
      };
    },
    [speaks, reply] as const,
  );
  return () => page.evaluate(() => (window as unknown as { __release: () => void }).__release());
}

const FIRST = "Tumhara approach: hash map mein har number ka complement check karo.";

test("coach stream: voice request starts before the full reply", async ({ page }) => {
  await fakeMic(page, "burst");
  const release = await streamCoach(page, [FIRST], UNDERSTOOD);
  await recordTranscribes(page);
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  await expect.poll(() => spoken.length, { timeout: 5000 }).toBe(1);
  await expect(page.getByText("Maine yeh samjha")).toHaveCount(0); // the voice started first
  expect(spoken[0]).toEqual({ text: FIRST, language: "hinglish" });
  await release();
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  // The sentence already spoken isn't spoken twice: only the confirmation question is left to say, then listening resumes
  await expect.poll(() => spoken.map((s) => s.text)).toEqual([FIRST, "Sahi hai?"]);
  await expect(page.locator(".mic.on")).toBeVisible({ timeout: 4000 });
});

test("coach stream: sentences are queued as they arrive, and a card they fully cover isn't spoken again", async ({ page }) => {
  await fakeMic(page, "burst");
  const release = await streamCoach(page, [FIRST, "Sahi hai?"], { ...UNDERSTOOD, message: `${FIRST}\n Sahi  hai?` });
  await recordTranscribes(page);
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  await expect.poll(() => spoken.length, { timeout: 5000 }).toBe(1);
  await release();
  await expect.poll(() => spoken.length).toBe(2);
  await release();
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await expect(page.locator(".mic.on")).toBeVisible({ timeout: 4000 });
  expect(spoken.map((s) => s.text)).toEqual([FIRST, "Sahi hai?"]); // whitespace differences don't make it speak twice
});

test("coach stream: a sentence that arrives while one is playing is fetched before that one ends", async ({ page }) => {
  await fakeMic(page, "burst");
  const release = await streamCoach(page, [FIRST, "Sahi hai?"], { ...UNDERSTOOD, message: `${FIRST} Sahi hai?` });
  await recordTranscribes(page);
  const spoken: string[] = [];
  await page.route("**/api/speak", (route) => {
    spoken.push(route.request().postDataJSON().text);
    return route.fulfill({ body: wav(16000 * 4), contentType: "audio/wav" }); // 4 s each
  });
  await openHandsFree(page);

  await expect.poll(() => spoken.length, { timeout: 5000 }).toBe(1);
  await expect(page.locator(".mic.speaking")).toBeVisible();
  await release(); // the second sentence arrives while the first plays
  await expect.poll(() => spoken, { timeout: 2000 }).toEqual([FIRST, "Sahi hai?"]); // well before the first's 4 s end
  await release();
});

test("Start over while sentences are still arriving drops the rest", async ({ page }) => {
  await fakeMic(page, "burst");
  const release = await streamCoach(page, [FIRST, "Sahi hai?"], UNDERSTOOD);
  await recordTranscribes(page);
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  await expect.poll(() => spoken.length, { timeout: 5000 }).toBe(1);
  await page.getByRole("button", { name: uiFor("hinglish", "roman").startOver }).click();
  await release(); // the second sentence
  await release(); // the reply
  await page.waitForTimeout(1500);
  expect(spoken.map((s) => s.text)).toEqual([FIRST]);
  await expect(page.locator(".mic.on")).toHaveCount(0);
});

test("Hands-free: interrupting the voice while the reply is still arriving shows its card unspoken, then listens", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  const release = await streamCoach(page, [FIRST, "Sahi hai?"], UNDERSTOOD);
  await recordTranscribes(page);
  const spoken = await recordSpeaks(page, 3000); // the first sentence is still speaking when the tap comes
  await openHandsFree(page);

  await expect.poll(() => spoken.length, { timeout: 5000 }).toBe(1);
  await expect(page.locator(".mic.speaking")).toBeVisible();
  await page.locator(".mic").click(); // interrupt while the coach is still replying
  await expect(page.locator(".mic.speaking")).toHaveCount(0);
  await release(); // the second sentence
  await release(); // the reply
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await expect(page.locator(".mic.on")).toBeVisible({ timeout: 4000 }); // listening once the reply has landed
  await page.waitForTimeout(1000);
  expect(spoken.map((s) => s.text)).toEqual([FIRST]); // nothing after the interrupt was spoken
});

test("coach stream: a reply cut off after the early line stops the voice and shows an error", async ({ page }) => {
  await fakeMic(page, "burst");
  const release = await streamCoach(page, [QUESTION.message], null);
  await recordTranscribes(page);
  await recordSpeaks(page, 3000); // still speaking when the stream ends
  await openHandsFree(page);

  await expect(page.locator(".mic.speaking")).toBeVisible({ timeout: 5000 });
  await release();
  await expect(page.getByText("Coach unavailable: reply cut off")).toBeVisible();
  await expect(page.locator(".mic.speaking")).toHaveCount(0); // the Student mustn't answer a question the coach never logged
});

test("gate: a restatement with an unsaid core step becomes the fallback Gap Question", () => {
  const ui = uiFor("english");
  const u: Understanding = {
    steps: [{ step: "store complement", said: true }, { step: "check before insert", said: false }],
    move: "restate",
    message: "So you…",
    pseudocode: ["a"],
    interview: "So,",
  };
  expect(gate({ ...u }, 0, 0, ui)).toMatchObject({ move: "question", message: ui.gapFallback, pseudocode: [], interview: "" });
  expect(gate({ ...u }, MAX_GAP_QUESTIONS, 0, ui).move).toBe("hint");
  expect(gate({ ...u }, 0, MAX_HINTS, ui).move).toBe("restate"); // loop guard: restates anyway
  expect(gate({ ...u, steps: [{ step: "x", said: true }] }, 0, 0, ui).move).toBe("restate");
  expect(gate({ ...u, steps: [] }, 0, 0, ui).move).toBe("question"); // a skipped checklist never restates
});

test("spokenSentences: whole sentences only, numbers kept, last one once the string closes", () => {
  const head = '{"steps":[{"step":"a","said":true}],"move":"hint","message":"';
  expect(spokenSentences('{"steps":[')).toBeUndefined();
  expect(spokenSentences(head + "Use 1.5 times. Then")).toEqual(["Use 1.5 times."]);
  expect(spokenSentences(head + 'That is O of n. Then check it","pseu')).toEqual(["That is O of n.", "Then check it"]);
  expect(spokenSentences('{"steps":[],"move":"confirmed","message":"","pseu')).toEqual([]);
  expect(spokenSentences('{"attempt":true,"score":4')).toEqual([]); // a Score is spoken only as a card
  expect(spokenSentences(head + 'Pehle map banao। Say \\"haan\\"?\\nThen')).toEqual(["Pehle map banao।", 'Say "haan"?']);
});

test("prompts: score has its own English system prompt; understand no longer fills gaps", () => {
  expect(SCORE_SYSTEM).not.toContain("Reply to the student in");
  expect(prompts.understand("Student: x", 0, 0)).not.toContain("fill them in yourself");
  expect(prompts.understand("Student: x", 0, 2)).toContain("Hints already given: 2");
  expect(persona({ title: "", statement: "" }, "tamil")).toContain("native script");
});

test("loop guard: after the last Hint the schema only allows a restatement (or yes/no, share_problem)", () => {
  const moves = understandSchema(0, MAX_HINTS).properties.move.enum;
  expect(moves).not.toContain("question");
  expect(moves).not.toContain("hint");
  expect(moves).toContain("restate");
  expect(understandSchema(0, 0)).toEqual(SCHEMAS.understand);
  expect(SCHEMAS.understand.properties.move.enum).toContain("hint"); // the shared schema is untouched
});

test("loop guard: a model that asks a question every time ends in a hint, then a restatement", () => {
  const ui = uiFor("english");
  const unsaid: Understanding = { steps: [{ step: "x", said: false }], move: "question", message: "m", pseudocode: [], interview: "" };
  let asked = 0;
  let hints = 0;
  const moves: string[] = [];
  for (let turn = 0; turn < 8; turn++) {
    // the stubborn model: question if the schema allows it, else hint, else restate
    const allowed = understandSchema(asked, hints).properties.move.enum as string[];
    const pick = (["question", "hint", "restate"] as const).find((m) => allowed.includes(m))!;
    const u = gate({ ...unsaid, move: pick }, asked, hints, ui);
    moves.push(u.move);
    if (u.move === "question") asked++;
    if (u.move === "hint") hints++;
    if (u.move === "restate") break;
  }
  expect(moves).toEqual(["question", "question", "hint", "hint", "restate"]);
  // even if the model ignores the schema, a question past the cap is a hint
  expect(gate({ ...unsaid }, MAX_GAP_QUESTIONS, 0, ui).move).toBe("hint");
  expect(understandSchema(MAX_GAP_QUESTIONS, 0).properties.move.enum).not.toContain("question");
});

test("Roman display never delays the voice: the line is converted by the coach, after the first sentence is spoken", async ({ page }) => {
  await fakeMic(page, "burst");
  const release = await streamCoach(page, [FIRST], { ...UNDERSTOOD, display: "Maine yeh samjha...", heard_display: "main ek hash map banaunga" });
  const clips = await recordTranscribes(page, "मैं एक hash map बनाऊँगा");
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  await expect.poll(() => spoken.length, { timeout: 5000 }).toBe(1); // voice started with the Student's line still native
  expect(clips).toHaveLength(1);
  await expect(page.locator(".card.you")).toHaveText("मैं एक hash map बनाऊँगा");
  await release();
  await expect(page.locator(".card.you")).toHaveText("main ek hash map banaunga"); // the Roman line arrives with the final line
});

test("fixed lines carry their committed Roman display: no conversion call", async () => {
  const r = await (await import("../lib/coach")).coach({ step: "understand", transcript: "Student: haan", language: "hinglish", script: "roman" }, { provider: "gemini", apiKey: "no-key", model: "m" });
  expect(r.data).toMatchObject({ move: "share_problem", display: uiFor("hinglish", "roman").shareProblem });
});

// Playwright turns autoplay limits off; real browsers only let audio start within ~5 s of a tap, and later
// Hands-free turns have no tap at all. Waits on the Node side only: page assertions count as taps and would hide it.
test("Hands-free: with the browser's autoplay limit, a reply long after the tap is still heard", { tag: "@timing" }, async ({ playwright, baseURL }) => {
  const browser = await playwright.chromium.launch({
    ignoreDefaultArgs: ["--autoplay-policy=no-user-gesture-required"],
    args: ["--autoplay-policy=user-gesture-required"],
  });
  try {
    const page = await browser.newPage({ baseURL });
    const plays: string[] = [];
    page.on("console", (m) => m.text().startsWith("play:") && plays.push(m.text()));
    await page.addInitScript(() => localStorage.setItem("nischay.language", "hinglish"));
    await fakeMic(page, "burst");
    await mockCoach(page, [QUESTION]);
    await recordTranscribes(page);
    await recordSpeaks(page, 6000); // a slow coach + voice reply
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        const p = play.call(this);
        if (this.src.startsWith("blob:")) p.then(() => console.log("play:ok"), (e: Error) => console.log(`play:${e.name}`));
        return p;
      };
    });
    await openHandsFree(page);

    await expect.poll(() => plays, { timeout: 15_000 }).toEqual(["play:ok"]);
  } finally {
    await browser.close();
  }
});

test("Hands-free: started from the toggle, with the browser's autoplay limit, a late reply is still heard", { tag: "@timing" }, async ({ playwright, baseURL }) => {
  const browser = await playwright.chromium.launch({
    ignoreDefaultArgs: ["--autoplay-policy=no-user-gesture-required"],
    args: ["--autoplay-policy=user-gesture-required"],
  });
  try {
    const page = await browser.newPage({ baseURL });
    const plays: string[] = [];
    page.on("console", (m) => m.text().startsWith("play:") && plays.push(m.text()));
    await page.addInitScript(() => {
      localStorage.setItem("nischay.language", "hinglish");
      localStorage.getItem("nischay.handsFree") ?? localStorage.setItem("nischay.handsFree", "false");
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        const p = play.call(this);
        if (this.src.startsWith("blob:")) p.then(() => console.log("play:ok"), (e: Error) => console.log(`play:${e.name}`));
        return p;
      };
    });
    await fakeMic(page, "burst");
    await mockCoach(page, [QUESTION]);
    await recordTranscribes(page);
    await recordSpeaks(page, 6000);
    await page.goto("/coding");
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("switch", { name: "Hands-free" }).check(); // the last tap: the late reply comes long after it

    await expect.poll(() => plays, { timeout: 15_000 }).toEqual(["play:ok"]);
  } finally {
    await browser.close();
  }
});

test("Hands-free: a reply that arrives after Start over is not spoken and doesn't reopen the mic", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.route("**/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    await held;
    await route.fulfill({ json: QUESTION });
  });
  await recordTranscribes(page);
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  await expect(page.getByRole("status")).toHaveText(uiFor("hinglish", "roman").thinking, { timeout: 5000 }); // coach call in flight
  await page.getByRole("button", { name: uiFor("hinglish", "roman").startOver }).click();
  release();
  await page.waitForTimeout(1500);
  expect(spoken).toEqual([]);
  await expect(page.locator(".mic.on")).toHaveCount(0);
});

test("typing indicators: dots while the Student speaks and while Nischay replies, then each message once", async ({ page }) => {
  await fakeMic(page, "tone");
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.route("**/api/coach", async (route) => {
    await held;
    await route.fulfill({ json: QUESTION });
  });
  await recordTranscribes(page, "main ek hash map banaunga");
  await page.goto("/coding");
  const ui = uiFor("hinglish", "roman");

  await page.evaluate(() => (window as unknown as { __said: string[] }).__said.push("mane ek has map"));
  await page.keyboard.down("Space");
  await expect(page.locator(".card.you.typing")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText(ui.listening);
  await page.waitForTimeout(500); // the browser's interim guess has arrived by now
  await expect(page.getByText(/mane ek has map/)).toHaveCount(0);
  await page.keyboard.up("Space");

  await expect(page.locator(".card.nischay.typing")).toBeVisible(); // coach call held
  await expect(page.getByRole("status")).toHaveText(ui.thinking);
  await expect(page.locator(".card.you.typing")).toHaveCount(0);
  await expect(page.locator(".card.you")).toHaveText(["main ek hash map banaunga"]);
  release();
  await expect(page.getByText(QUESTION.message)).toBeVisible();
  await expect(page.locator(".typing")).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("");
});

test("typing indicators: the dots hold still for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fakeMic(page, "tone");
  await page.goto("/coding");
  await page.keyboard.down("Space");
  const dot = page.locator(".card.you.typing i").first();
  expect(await dot.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  await page.keyboard.up("Space");
});

test("Script: Roman sets are Latin letters, native sets are not, English ignores the choice", () => {
  const latin = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]*$/u;
  for (const l of Object.keys(LANGUAGES) as Language[]) {
    if (l === "english") { expect(uiFor(l, "roman")).toBe(uiFor(l, "native")); continue; }
    expect(uiFor(l, "roman").greeting).toMatch(latin);
    expect(uiFor(l, "native").greeting).not.toMatch(latin);
  }
});

test("spoken fixed lines carry no on-screen directions", () => {
  for (const l of Object.keys(LANGUAGES) as Language[])
    for (const s of ["native", "roman"] as const)
      expect(uiFor(l, s).nowYou).not.toMatch(/editor|hold the mic|click|press/i);
});

test("romanChunks: long text splits at sentence ends, every piece within the limit", () => {
  const s = "एक वाक्य है. ".repeat(120);
  const parts = romanChunks(s);
  expect(parts.every((p) => p.length <= 1000)).toBe(true);
  expect(parts.join(" ").replace(/\s+/g, " ").trim()).toBe(s.replace(/\s+/g, " ").trim());
  expect(romanChunks("short")).toEqual(["short"]);
  expect(romanChunks("a".repeat(30) + " " + "b".repeat(30), 40).every((p) => p.length <= 40)).toBe(true); // no sentence end: split at a space
});

test("validRoman: Latin only, a sane length, no runaway repeats", () => {
  const input = "तुम एक हैश मैप बनाओगे।";
  expect(validRoman(input, "Tum ek hash map banaoge.")).toBe(true);
  expect(validRoman(input, "तुम ek hash map banaoge.")).toBe(false);
  expect(validRoman(input, "thoda ".repeat(50))).toBe(false);
  expect(validRoman(input, "Tum")).toBe(false);
});

test("needsDisplay: only Roman, non-English, non-empty text of sane length", () => {
  expect(needsDisplay("tamil", "roman", "வணக்கம்")).toBe(true);
  expect(needsDisplay("tamil", "native", "வணக்கம்")).toBe(false);
  expect(needsDisplay("english", "roman", "hello")).toBe(false);
  expect(needsDisplay("tamil", "roman", "  ")).toBe(false);
  expect(needsDisplay("tamil", "roman", "அ".repeat(2001))).toBe(false);
  expect(needsDisplay("tamil", "roman", undefined)).toBe(false);
  // already Roman (an English answer in the Repeat step): the rewrite would translate it
  expect(needsDisplay("marathi", "roman", "So, first we create a hash map. That is O of n time.")).toBe(false);
  expect(needsDisplay("hinglish", "roman", "मैं एक hash map बनाऊंगा")).toBe(true);
});

// Cards fall back to the native message when display is missing
test("Roman script: a reply without display text shows the native message, no error", async ({ page }) => {
  await fakeMic(page);
  await mockCoach(page, [{ steps: [{ step: "a", said: false }], move: "question", message: "நீங்கள் map-ல் எப்போது சேர்ப்பீர்கள்?", pseudocode: [], interview: "" }]);
  await page.goto("/coding");
  await page.getByLabel("Language").selectOption("tamil");
  await speak(page, "hash map use pannuven");
  await expect(page.getByText("நீங்கள் map-ல் எப்போது சேர்ப்பீர்கள்?")).toBeVisible();
  await expect(page.locator(".card.error")).toHaveCount(0);
});

test("Script: Roman shows display text, speaks native, and is remembered", async ({ page }) => {
  await fakeMic(page, "burst");
  const native = "अगर same number दो बार आए तो?";
  const sent = await mockCoach(page, [{ ...QUESTION, message: native, display: "Agar same number do baar aaye toh?", heard_display: "main hash map banaunga" }]);
  const forms: string[] = [];
  await page.route("**/api/transcribe", (route) => {
    forms.push(route.request().postDataBuffer()?.toString("latin1") ?? "");
    return route.fulfill({ json: { transcript: "मैं hash map बनाऊँगा", language: "hi-IN" } });
  });
  const spoken = await recordSpeaks(page);
  await openHandsFree(page);

  await expect(page.locator(".card.you")).toHaveText("main hash map banaunga", { timeout: 5000 }); // the "you" card shows the Roman text…
  expect(sent[0].transcript).toBe("Student: मैं hash map बनाऊँगा"); // …the coach reads the native transcript
  expect(sent[0].script).toBe("roman");
  expect((sent[0] as { heard?: string }).heard).toBe("मैं hash map बनाऊँगा"); // the coach converts the Student's line, not /api/transcribe
  expect(forms[0]).toMatch(/name="script"\r\n\r\nroman/);
  await expect(page.locator(".card.nischay").last()).toHaveText("Agar same number do baar aaye toh?");
  await expect.poll(() => spoken[0]).toEqual({ text: native, language: "hinglish" });

  const script = page.getByRole("combobox", { name: "Script" });
  const settings = page.getByRole("button", { name: "Settings" });
  await settings.click();
  await expect(script).toHaveValue("roman");
  await script.selectOption("native");
  await expect(page.getByText(uiFor("hinglish", "native").greeting)).toBeVisible();
  await page.reload();
  await settings.click();
  await expect(script).toHaveValue("native");
  await page.getByRole("combobox", { name: "Language" }).selectOption("english");
  await expect(script).toHaveCount(0); // English has no Script choice
});

test("actionsOf: Yes/No while confirming, the Hint button on a Gap Question, nothing while busy", () => {
  const s = initialState;
  expect(actionsOf({ ...s, phase: "confirm" })).toEqual([
    { label: s.ui.confirmYes, run: "accept" },
    { label: s.ui.confirmNo, run: "reject" },
  ]);
  expect(actionsOf({ ...s, phase: "gap" })).toEqual([{ label: s.ui.askHint, run: "askHint" }]);
  expect(actionsOf({ ...s, phase: "confirm", busy: true })).toEqual([]);
  expect(actionsOf({ ...s, phase: "explain" })).toEqual([]);
  expect(actionsOf({ ...s, phase: "repeat" })).toEqual([{ label: s.ui.skipToCode, run: "skipToCode" }]);
  expect(actionsOf({ ...s, phase: "code" })).toEqual([
    { label: s.ui.askHint, run: "askCodeHint" },
    { label: s.ui.otherApproaches, run: "askAlternatives" },
  ]);
});

test("micLabel: listening, then speaking (Hands-free: tap to interrupt), then thinking, else tap or hold", () => {
  const s = { ...initialState, handsFree: false };
  expect(micLabel({ ...s, listening: true, speaking: true, busy: true })).toBe(s.ui.listening);
  expect(micLabel({ ...s, speaking: true, busy: true })).toBe(s.ui.speaking);
  expect(micLabel({ ...s, handsFree: true, speaking: true, busy: true })).toBe("Tap to interrupt");
  expect(micLabel({ ...s, busy: true })).toBe(s.ui.thinking);
  expect(micLabel({ ...s, handsFree: true })).toBe(s.ui.tap);
  expect(micLabel({ ...s, phase: "code", handsFree: true })).toBe(s.ui.hold);
  expect(micLabel({ ...s, phase: "code", handsFree: true, speaking: true, busy: true })).toBe("Tap to interrupt");
  expect(micLabel(s)).toBe(s.ui.hold);
});

test("greetingCard: shows only the Problem name once, without the statement", async ({ page }) => {
  const ui = uiFor("hinglish", "roman");
  expect(greetingCard(ui, { title: "1. Two Sum", statement: "Given an array of integers nums..." })).toEqual({
    who: "nischay",
    title: "Problem: 1. Two Sum",
    text: ui.greeting,
  });
  expect(greetingCard(ui, { title: "", statement: "Given an array of integers nums..." })).toEqual({
    who: "nischay",
    title: undefined,
    text: ui.greeting,
  });
  expect(greetingCard(ui)).toEqual({ who: "nischay", text: ui.greeting });

  await page.goto("/coding");
  const card = page.locator(".feed .card.nischay").first();
  await expect(card.locator("h3")).toHaveText("Problem: Two Sum");
  await expect(card.locator("p")).toHaveText(ui.greeting);
});

test("Hands-free: no sound plays when the mic closes on silence", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "burst");
  await mockCoach(page, [QUESTION]);
  await page.route("**/api/transcribe", (route) => route.fulfill({ json: { transcript: "main ek hash map banaunga" } }));
  await page.addInitScript(() => {
    const w = window as unknown as { __speakerOscillators: number };
    w.__speakerOscillators = 0;
    const orig = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const osc = orig.call(this);
      const origConnect = osc.connect.bind(osc);
      osc.connect = ((dest: AudioNode, ...rest: number[]) => {
        if (dest instanceof AudioDestinationNode) w.__speakerOscillators++;
        return origConnect(dest, ...(rest as []));
      }) as typeof osc.connect;
      return osc;
    };
  });
  await openHandsFree(page);

  await expect(page.getByText(QUESTION.message)).toBeVisible({ timeout: 5000 });
  expect(await page.evaluate(() => (window as unknown as { __speakerOscillators: number }).__speakerOscillators)).toBe(0);
});

test("voice confirmation phrases confirm restatements without repeating restate (#69)", async () => {
  const noKey = { provider: "gemini", apiKey: "no-key", model: "m" } as const;
  const prob = { title: "Two Sum", statement: "Given an array of integers nums..." };

  for (const phrase of ["Yes, right.", "Yes, that's right", "It's correct.", "That's correct", "Haan, sahi hai", "हाँ, सही है", "Bilkul sahi", "Right?", "Yes?", "ঠিক আছে", "হ্যা‍ঁ", "Fine"]) {
    const r = await coach(
      { step: "understand", problem: prob, transcript: `Student: hash map\nNischay (restatement): Use a map. Is that right?\nStudent (reply to restatement): ${phrase}` },
      noKey,
    );
    expect(r).toEqual({ status: 200, data: { steps: [], move: "confirmed", message: "", pseudocode: [], interview: "" } });
  }

  for (const phrase of ["No", "Nahi, galat hai", "It's wrong", "Na"]) {
    const r = await coach(
      { step: "understand", problem: prob, transcript: `Student: hash map\nNischay (restatement): Use a map. Is that right?\nStudent (reply to restatement): ${phrase}` },
      noKey,
    );
    expect(r).toEqual({ status: 200, data: { steps: [], move: "rejected", message: "", pseudocode: [], interview: "" } });
  }

  // A long session keeps the tail, so the latest reply is still seen
  const long = await coach(
    { step: "understand", problem: prob, transcript: `${"Student: hash map\n".repeat(600)}Nischay (restatement): Use a map. Is that right?\nStudent (reply to restatement): Yes, right.` },
    noKey,
  );
  expect(long.data.move).toBe("confirmed");

  // Real corrections, double negatives and questions go to the LLM (a stubbed provider, never the network)
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    return new Response("{}", { status: 500 });
  }) as typeof fetch;
  try {
    const phrases = ["No, store index instead of value", "Yes, except return -1 if not found", "That's not wrong", "Galat nahi hai", "Nahi galat", "Is that right?", "is it correct"];
    for (const phrase of phrases) {
      const r = await coach(
        { step: "understand", problem: prob, transcript: `Student: hash map\nNischay (restatement): Use a map. Is that right?\nStudent (reply to restatement): ${phrase}` },
        noKey,
      );
      expect(r.status).toBe(502);
    }
    expect(calls).toBeGreaterThanOrEqual(phrases.length); // an SDK retry on the 500 may add calls
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("confirming by voice after hints inserts pseudocode into the editor without clicking the button (#69)", async ({ page }) => {
  await fakeMic(page);
  const noKey = { provider: "gemini", apiKey: "no-key", model: "m" } as const;
  const replies = [HINT, HINT, UNDERSTOOD];
  await page.route("**/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    if (replies.length) return route.fulfill({ json: replies.shift() });
    const r = await coach(body, noKey);
    return route.fulfill({ status: r.status, json: r.data });
  });
  await page.goto("/coding");

  await speak(page, "pata nahi");
  await expect(page.locator(".card.nischay")).toHaveCount(2);
  await speak(page, "still stuck");
  await expect(page.locator(".card.nischay")).toHaveCount(3);
  await speak(page, "ok got it");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();

  await speak(page, "Yes, right.");
  await expect(page.getByText("Interview mein aise bolo")).toBeVisible();
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("# 1. Create an empty hash map");
});

test("persists session across page reload and deletes on Start over", async ({ page }) => {
  await fakeMic(page);
  let stored: Record<string, unknown> | null = null;
  let deleted = false;
  await page.route("**/api/session*", async (route) => {
    const method = route.request().method();
    if (method === "GET") return route.fulfill({ json: { session: stored, persisted: true } });
    if (method === "PUT") {
      stored = route.request().postDataJSON();
      return route.fulfill({ json: { ok: true, persisted: true } });
    }
    if (method === "DELETE") {
      stored = null;
      deleted = true;
      return route.fulfill({ json: { ok: true, persisted: true } });
    }
    return route.continue();
  });
  await page.route("**/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    return route.fulfill({ json: UNDERSTOOD });
  });

  await page.goto("/coding");
  await speak(page, "hash map use karenge");
  await expect(page.getByText("Maine yeh samjha")).toBeVisible();
  await page.getByRole("button", { name: "Haan, sahi hai" }).click();
  await expect(page.getByText("Interview mein aise bolo")).toBeVisible();
  await expect.poll(() => (stored as { phase?: string } | null)?.phase).toBe("repeat");

  await page.reload();
  await expect(page.getByText("Interview mein aise bolo")).toBeVisible();
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("# 1. Create an empty hash map");

  await page.getByRole("button", { name: /Start over/i }).click();
  await expect.poll(() => deleted).toBe(true);
  await expect(page.locator(".card.nischay")).toHaveCount(1);
});

async function withSessionGlobals<T>(fn: () => Promise<T>): Promise<T> {
  const origWindow = (globalThis as any).window;
  const origLocalStorage = (globalThis as any).localStorage;
  const origAudio = (globalThis as any).Audio;
  const origSynth = (globalThis as any).speechSynthesis;
  const origUtterance = (globalThis as any).SpeechSynthesisUtterance;
  const store = new Map<string, string>();
  (globalThis as any).window = {};
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  };
  (globalThis as any).Audio = class { src = ""; play = async () => {}; pause() {} };
  (globalThis as any).SpeechSynthesisUtterance = class {
    lang = "";
    voice: unknown = null;
    onend?: () => void;
    onerror?: () => void;
  };
  (globalThis as any).speechSynthesis = {
    cancel() {},
    getVoices: () => [],
    speak(u: { onend?: () => void }) {
      queueMicrotask(() => u.onend?.());
    },
  };
  try {
    return await fn();
  } finally {
    (globalThis as any).window = origWindow;
    (globalThis as any).localStorage = origLocalStorage;
    (globalThis as any).Audio = origAudio;
    (globalThis as any).speechSynthesis = origSynth;
    (globalThis as any).SpeechSynthesisUtterance = origUtterance;
  }
}

test("code phase: score >= 4 enters Code stage, keeps done text, stops hands-free loop, and shows code actions", { tag: "@timing" }, async ({ page }) => {
  await fakeMic(page, "noise");
  await mockCoach(page, [UNDERSTOOD]);
  await recordTranscribes(page, "I use a hash map to look up complements in linear time");
  await recordSpeaks(page);
  await page.addInitScript(() => {
    localStorage.setItem("nischay.language", "english");
    localStorage.setItem("nischay.handsFree", "true");
  });
  await page.goto("/coding");
  await page.locator(".mic").click();

  await expect(page.getByText("Here's what I understood")).toBeVisible({ timeout: 5000 });
  await page.getByRole("button", { name: "Yes, that's right" }).click();
  await expect(page.getByText("Say it like this in an interview")).toBeVisible();

  await expect(page.getByText("Score: 4/5")).toBeVisible({ timeout: 8000 });
  await expect(page.getByText(uiFor("english").done)).toBeVisible();
  await expect(page.locator(".stages li[aria-current='step']")).toHaveText("Code");
  await expect(page.getByRole("button", { name: "Give me a hint" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Other approaches" })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await expect(page.getByRole("button", { name: uiFor("english").pause })).toHaveCount(0);
});

test("Skip to coding in repeat phase enters Code stage immediately", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [UNDERSTOOD]);
  await page.addInitScript(() => {
    localStorage.setItem("nischay.language", "english");
  });
  await page.goto("/coding");

  await speak(page, "use a hash map");
  await expect(page.getByText("Here's what I understood")).toBeVisible();
  await page.getByRole("button", { name: "Yes, that's right" }).click();
  await expect(page.getByText("Say it like this in an interview")).toBeVisible();

  await page.getByRole("button", { name: "Skip to coding" }).click();
  await expect(page.locator(".stages li[aria-current='step']")).toHaveText("Code");
  await expect(page.getByRole("button", { name: "Give me a hint" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Other approaches" })).toBeVisible();
  expect(sent).toHaveLength(1);
});

test("code_hint: Give me a hint passes host code/error, sets speakable hint card, and triggers editor comment insertion", async ({ page }) => {
  await fakeMic(page);
  const sent = await mockCoach(page, [UNDERSTOOD]);
  await page.route("**/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    sent.push(body);
    if (body.step === "code_hint") {
      return route.fulfill({
        json: {
          message: "Check whether you insert before looking up the complement.",
          editorHint: "Check complement before storing current index",
          targetLine: 3,
        },
      });
    }
    return route.fulfill({ json: UNDERSTOOD });
  });
  await page.addInitScript(() => {
    localStorage.setItem("nischay.language", "english");
  });
  await page.goto("/coding");

  await speak(page, "use a hash map");
  await page.getByRole("button", { name: "Yes, that's right" }).click();
  await page.getByRole("button", { name: "Skip to coding" }).click();
  await page.getByRole("button", { name: "Give me a hint" }).click();

  await expect(page.getByText("Check whether you insert before looking up the complement.")).toBeVisible();
  expect(sent.at(-1)).toMatchObject({ step: "code_hint" });

  // Verify host readCodeContext, speakable card, and insertCodeHint directly via createSession
  await withSessionGlobals(async () => {
    const coachCalls: any[] = [];
    const inserted: { hint: string; targetLine?: number | null }[] = [];
    const ses = createSession({
      api: {
        coach: async (body: any) => {
          coachCalls.push(body);
          return {
            ok: true,
            status: 200,
            data: {
              message: "Check bounds on the inner index.",
              editorHint: "Guard against reusing the same index",
              targetLine: 4,
            },
          };
        },
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: async () => ({
          ok: true,
          status: 200,
          session: {
            cards: [{ who: "nischay", text: "hi" }],
            phase: "repeat",
            language: "english",
            script: "native",
            turns: [],
            questionsAsked: 0,
            hintsGiven: 0,
            attempts: 0,
            understood: { ...UNDERSTOOD, move: "restate" } as Understanding,
          } as SavedSession,
        }),
      },
      problem: () => ({ title: "Two Sum", statement: "Given nums..." }),
      writePseudocode: () => {},
      readCodeContext: async () => ({ code: "def twoSum(nums, target):\n  seen = {}\n  return []", error: "Wrong Answer on [3,3]" }),
      insertCodeHint: (hint, targetLine) => inserted.push({ hint, targetLine }),
      onChange: () => {},
    });
    expect(stageOf("code")).toBe(2);
    await new Promise((r) => setTimeout(r, 10));
    ses.skipToCode();
    expect(ses.state.phase).toBe("code");
    await ses.askCodeHint();
    expect(coachCalls.at(-1)).toMatchObject({
      step: "code_hint",
      code: "def twoSum(nums, target):\n  seen = {}\n  return []",
      error: "Wrong Answer on [3,3]",
      pseudocode: UNDERSTOOD.pseudocode,
    });
    expect(ses.state.cards.at(-1)).toMatchObject({
      who: "nischay",
      title: uiFor("english").hintTitle,
      text: "Check bounds on the inner index.",
      speakable: true,
    });
    expect(inserted).toEqual([{ hint: "Guard against reusing the same index", targetLine: 4 }]);
    ses.dispose();
  });
});

test("code phase: single-turn voice routes coding questions vs other approaches and keeps hands-free inactive", async ({ page }) => {
  await fakeMic(page);
  const sent: any[] = [];
  await page.route("**/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    sent.push(body);
    if (body.step === "code_hint") {
      return route.fulfill({
        json: {
          message: "Store the index after checking the complement.",
          editorHint: "Insert after lookup",
          targetLine: 2,
        },
      });
    }
    if (body.step === "alternatives") {
      return route.fulfill({
        json: {
          message: "Have you thought of any other approaches? You could sort and use two pointers.",
          approaches: [
            { name: "Two pointers", intuition: "Sort with indices and converge.", timeComplexity: "O(n log n)", spaceComplexity: "O(n)", tradeoff: "Uses less hash overhead." },
          ],
        },
      });
    }
    return route.fulfill({ json: UNDERSTOOD });
  });
  const spoken = await recordSpeaks(page);
  await page.addInitScript(() => {
    localStorage.setItem("nischay.language", "english");
  });
  await page.goto("/coding");

  await speak(page, "use a hash map");
  await page.getByRole("button", { name: "Yes, that's right" }).click();
  await page.getByRole("button", { name: "Skip to coding" }).click();

  // Enable handsFree in code phase: continuous mic loop stays off, single-turn voice speaks reply & stops
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name: "Hands-free" }).check();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect(page.locator(".mic.on")).toHaveCount(0);

  await speak(page, "why is my complement missing");
  await expect(page.getByText("Store the index after checking the complement.")).toBeVisible();
  expect(sent.at(-1)).toMatchObject({ step: "code_hint", question: "why is my complement missing" });
  await expect.poll(() => spoken.map((s) => s.text)).toContain("Store the index after checking the complement.");
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await expect(page.getByRole("button", { name: uiFor("english").pause })).toHaveCount(0);

  await speak(page, "what about other approaches");
  await expect(page.getByText(/Have you thought of any other approaches/)).toBeVisible();
  expect(sent.at(-1)).toMatchObject({ step: "alternatives" });
  await expect(page.locator(".mic.on")).toHaveCount(0);
  await expect(page.getByRole("button", { name: uiFor("english").pause })).toHaveCount(0);

  await speak(page, "what about duplicates");
  await expect.poll(() => sent.filter((s) => s.step === "code_hint").length).toBe(2);
  const secondHint = sent.filter((s) => s.step === "code_hint")[1];
  expect(secondHint.history).toContain("Student: why is my complement missing");
  expect(secondHint.history).toContain("Nischay (hint): Store the index after checking the complement.");
  await expect(page.locator(".mic.on")).toHaveCount(0);
});

test("notifyCodeOutcome({ accepted: true }) triggers alternatives once per problem until restart() or updateProblem()", async () => {
  await withSessionGlobals(async () => {
    let altCount = 0;
    let phaseProb = { title: "Two Sum", statement: "Given nums..." };
    const ses = createSession({
      api: {
        coach: async (body: any) => {
          if (body.step === "alternatives") {
            altCount++;
            return {
              ok: true,
              status: 200,
              data: {
                message: "Have you thought of any other approaches?",
                approaches: [{ name: "Sort + Two Pointers", intuition: "Sort pairs.", timeComplexity: "O(n log n)", spaceComplexity: "O(n)", tradeoff: "No hash table." }],
              },
            };
          }
          return { ok: true, status: 200, data: UNDERSTOOD };
        },
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: async () => ({
          ok: true,
          status: 200,
          session: {
            cards: [{ who: "nischay", text: "hi" }],
            phase: "code",
            language: "english",
            script: "native",
            turns: [],
            questionsAsked: 0,
            hintsGiven: 0,
            attempts: 0,
            understood: { ...UNDERSTOOD, move: "restate" } as Understanding,
          } as SavedSession,
        }),
      },
      problem: () => phaseProb,
      writePseudocode: () => {},
      readCodeContext: async () => ({ code: "return []", error: "", accepted: true }),
      onChange: () => {},
    });
    await new Promise((r) => setTimeout(r, 10));
    await ses.notifyCodeOutcome({ accepted: true });
    await ses.notifyCodeOutcome({ accepted: true });
    expect(altCount).toBe(1);
    expect(ses.state.cards.at(-1)?.approaches).toHaveLength(1);

    ses.restart();
    await ses.notifyCodeOutcome({ accepted: true }); // ignored while in explain
    expect(altCount).toBe(1);
    ses.hydrate();
    await new Promise((r) => setTimeout(r, 10));
    await ses.notifyCodeOutcome({ accepted: true });
    expect(altCount).toBe(2);

    phaseProb = { title: "3Sum", statement: "Find triplets..." };
    ses.updateProblem(phaseProb);
    await new Promise((r) => setTimeout(r, 10));
    await ses.notifyCodeOutcome({ accepted: true });
    expect(altCount).toBe(3);
    ses.dispose();
  });
});

test("new code-phase UI labels exist in every language and script", () => {
  for (const l of Object.keys(LANGUAGES) as Language[]) {
    for (const s of ["native", "roman"] as const) {
      const ui = uiFor(l, s);
      expect(ui.skipToCode).toBeTruthy();
      expect(ui.otherApproaches).toBeTruthy();
      expect(ui.alternativesTitle).toBeTruthy();
      expect(ui.codeHintFailed).toBeTruthy();
    }
  }
});

test("code_hint: streams early TTS sentence while handsFree is true without starting mic loop", async () => {
  await withSessionGlobals(async () => {
    const spoken: { text: string; language: string }[] = [];
    let releaseCoach!: () => void;
    const ses = createSession({
      api: {
        coach: async (_body: any, onSpeak?: (t: string) => void) => {
          onSpeak?.("Check your loop bounds.");
          await new Promise<void>((r) => {
            releaseCoach = r;
          });
          return {
            ok: true,
            status: 200,
            data: { message: "Check your loop bounds. Also test empty input.", editorHint: "Check loop bounds", targetLine: 2 },
          };
        },
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async (text, language) => {
          spoken.push({ text, language });
          return null;
        },
        loadSession: async () => ({
          ok: true,
          status: 200,
          session: {
            cards: [{ who: "nischay", text: "hi" }],
            phase: "code",
            language: "english",
            script: "native",
            turns: [],
            questionsAsked: 0,
            hintsGiven: 0,
            attempts: 0,
            understood: null,
          } as SavedSession,
        }),
      },
      problem: () => ({ title: "Two Sum", statement: "Given nums..." }),
      writePseudocode: () => {},
      onChange: () => {},
    });
    await new Promise((r) => setTimeout(r, 10));
    ses.setHandsFree(true);
    expect(ses.state.active).toBe(false);

    const pending = ses.askCodeHint();
    await new Promise((r) => setTimeout(r, 10));
    expect(spoken).toEqual([{ text: "Check your loop bounds.", language: "english" }]);
    releaseCoach();
    await pending;
    expect(spoken).toEqual([
      { text: "Check your loop bounds.", language: "english" },
      { text: "Also test empty input.", language: "english" },
    ]);
    expect(ses.state.active).toBe(false);
    expect(ses.state.listening).toBe(false);
    ses.dispose();
  });
});

test("notifyCodeOutcome: restart() or updateProblem() while alternatives is pending does not persist reset greeting state", async () => {
  await withSessionGlobals(async () => {
    let releaseRead!: (v: { code: string; error: string; accepted?: boolean }) => void;
    const ops: string[] = [];
    let prob = { title: "Two Sum", statement: "Given nums..." };
    const ses = createSession({
      api: {
        coach: async () => ({ ok: true, status: 200, data: { message: "Alt", approaches: [] } }),
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: async () => ({
          ok: true,
          status: 200,
          session: {
            cards: [{ who: "nischay", text: "hi" }],
            phase: "code",
            language: "english",
            script: "native",
            turns: [],
            questionsAsked: 0,
            hintsGiven: 0,
            attempts: 0,
            understood: null,
          } as SavedSession,
        }),
        saveSession: async (key) => {
          ops.push(`save:${key}`);
          return { ok: true, status: 200 };
        },
        deleteSession: async (key) => {
          ops.push(`delete:${key}`);
          return { ok: true, status: 200 };
        },
      },
      problem: () => prob,
      writePseudocode: () => {},
      readCodeContext: () => new Promise((r) => (releaseRead = r)),
      onChange: () => {},
    });
    await new Promise((r) => setTimeout(r, 10));

    const pending = ses.notifyCodeOutcome({ accepted: true });
    await new Promise((r) => setTimeout(r, 5));
    ses.restart();
    releaseRead({ code: "return []", error: "", accepted: true });
    await pending;
    await new Promise((r) => setTimeout(r, 10));
    expect(ops).toEqual(["delete:two-sum"]);

    // Also verify updateProblem() mid-flight does not persist the switched problem's blank greeting
    ops.length = 0;
    let releaseHydrate!: (v: any) => void;
    let resolveSecondRead!: (v: { code: string; error: string }) => void;
    let firstRead = true;
    const ses2 = createSession({
      api: {
        coach: async () => ({ ok: true, status: 200, data: { message: "Alt", approaches: [] } }),
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: () =>
          firstRead
            ? ((firstRead = false),
              Promise.resolve({
                ok: true,
                status: 200,
                session: {
                  cards: [{ who: "nischay", text: "hi" }],
                  phase: "code",
                  language: "english",
                  script: "native",
                  turns: [],
                  questionsAsked: 0,
                  hintsGiven: 0,
                  attempts: 0,
                  understood: null,
                } as SavedSession,
              }))
            : new Promise((r) => (releaseHydrate = r)),
        saveSession: async (key) => {
          ops.push(`save:${key}`);
          return { ok: true, status: 200 };
        },
      },
      problem: () => prob,
      writePseudocode: () => {},
      readCodeContext: () => new Promise((r) => (resolveSecondRead = r)),
      onChange: () => {},
    });
    await new Promise((r) => setTimeout(r, 10));

    const pending2 = ses2.notifyCodeOutcome({ accepted: true });
    await new Promise((r) => setTimeout(r, 5));
    prob = { title: "3Sum", statement: "Find triplets" };
    ses2.updateProblem(prob);
    resolveSecondRead({ code: "return []", error: "" });
    await pending2;
    await new Promise((r) => setTimeout(r, 10));
    expect(ops).toEqual([]);
    releaseHydrate?.({ ok: true, status: 200, session: null });
    ses.dispose();
    ses2.dispose();
  });
});

test("runCodeHint: keeps busy true until insertCodeHint finishes and old epoch never clears new epoch busy", async () => {
  await withSessionGlobals(async () => {
    let busyInsideInsert = false;
    let releaseRead!: (v: { code: string; error: string }) => void;
    let readCount = 0;
    const ses = createSession({
      api: {
        coach: async () => ({
          ok: true,
          status: 200,
          data: { message: "Check bounds.", editorHint: "Check bounds", targetLine: 1 },
        }),
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: async () => ({
          ok: true,
          status: 200,
          session: {
            cards: [{ who: "nischay", text: "hi" }],
            phase: "code",
            language: "english",
            script: "native",
            turns: [],
            questionsAsked: 0,
            hintsGiven: 0,
            attempts: 0,
            understood: null,
          } as SavedSession,
        }),
      },
      problem: () => ({ title: "Two Sum", statement: "Given nums..." }),
      writePseudocode: () => {},
      readCodeContext: () => {
        readCount++;
        if (readCount === 1) return Promise.resolve({ code: "pass", error: "" });
        return new Promise((r) => (releaseRead = r));
      },
      insertCodeHint: () => {
        busyInsideInsert = ses.state.busy;
      },
      onChange: () => {},
    });
    await new Promise((r) => setTimeout(r, 10));

    await ses.askCodeHint();
    expect(busyInsideInsert).toBe(true);
    expect(ses.state.busy).toBe(false);

    // Cross-epoch: start second askCodeHint (blocks on readCodeContext), restart, hydrate into code, start third askCodeHint
    const staleHint = ses.askCodeHint();
    await new Promise((r) => setTimeout(r, 5));
    const staleRead = releaseRead;
    ses.restart();
    ses.hydrate();
    await new Promise((r) => setTimeout(r, 10));

    const activeHint = ses.askCodeHint();
    await new Promise((r) => setTimeout(r, 5));
    expect(ses.state.busy).toBe(true);

    // Resolve stale read from old epoch -> must NOT clear new epoch's busy
    staleRead({ code: "stale", error: "" });
    await staleHint;
    expect(ses.state.busy).toBe(true);

    releaseRead({ code: "fresh", error: "" });
    await activeHint;
    expect(ses.state.busy).toBe(false);
    await new Promise((r) => setTimeout(r, 10));
    ses.dispose();
  });
});

test("runAlternatives: blank message and empty approaches skips adding an empty card", async () => {
  await withSessionGlobals(async () => {
    const ses = createSession({
      api: {
        coach: async () => ({ ok: true, status: 200, data: { message: "   ", approaches: [] } }),
        transcribe: async () => ({ ok: true, status: 200, data: { transcript: "" } }),
        speak: async () => null,
        loadSession: async () => ({
          ok: true,
          status: 200,
          session: {
            cards: [{ who: "nischay", text: "hi" }],
            phase: "code",
            language: "english",
            script: "native",
            turns: [],
            questionsAsked: 0,
            hintsGiven: 0,
            attempts: 0,
            understood: null,
          } as SavedSession,
        }),
      },
      problem: () => ({ title: "Two Sum", statement: "Given nums..." }),
      writePseudocode: () => {},
      onChange: () => {},
    });
    await new Promise((r) => setTimeout(r, 10));
    expect(ses.state.cards).toHaveLength(1);

    await ses.notifyCodeOutcome({ accepted: true });
    expect(ses.state.cards).toHaveLength(1);

    await ses.askAlternatives();
    // Only the "you" card for clicking Other approaches was added, no blank Nischay card
    expect(ses.state.cards).toHaveLength(2);
    expect(ses.state.cards[1].who).toBe("you");
    ses.dispose();
  });
});

test("web demo code phase: demo error box feeds code_hint, inserts comment in Monaco, renders Listen and structured alternatives card", async ({ page }) => {
  await fakeMic(page);
  const sent: any[] = [];
  const spoken: string[] = [];
  await page.route("**/api/speak", async (route) => {
    spoken.push(route.request().postDataJSON().text);
    await route.fulfill({ body: VOICE_WAV, contentType: "audio/wav" });
  });
  await page.route("**/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    sent.push(body);
    if (body.step === "code_hint") {
      return route.fulfill({
        json: {
          message: "Check whether the complement is already in the map before returning.",
          editorHint: "Verify complement index differs from current index",
          targetLine: 7,
        },
      });
    }
    if (body.step === "alternatives") {
      return route.fulfill({
        json: {
          message: "Have you thought of any other approaches? Sorting with two pointers trades extra time for less hashing.",
          approaches: [
            {
              name: "Sort + Two Pointers",
              intuition: "Sort value-index pairs and scan from both ends.",
              timeComplexity: "O(n log n)",
              spaceComplexity: "O(n)",
              tradeoff: "Predictable memory without hash collisions.",
            },
            {
              name: "Brute Force",
              intuition: "Compare all pairs i < j.",
              timeComplexity: "O(n^2)",
              spaceComplexity: "O(1)",
              tradeoff: "No extra space, slower on large inputs.",
            },
          ],
        },
      });
    }
    return route.fulfill({ json: UNDERSTOOD });
  });
  await page.addInitScript(() => {
    localStorage.setItem("nischay.language", "english");
  });
  await page.goto("/coding");

  await expect(page.locator(".monaco-editor .view-lines")).toBeVisible({ timeout: 20_000 });
  await speak(page, "use a hash map");
  await expect(page.getByText("Here's what I understood")).toBeVisible();
  await page.getByRole("button", { name: "Yes, that's right" }).click();
  await expect(page.getByText("Say it like this in an interview")).toBeVisible();
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("# 1. Create an empty hash map");

  await page.getByRole("button", { name: "Skip to coding" }).click();
  const errorBox = page.getByLabel("Run error / test output (for demo)");
  await expect(errorBox).toBeVisible();
  await errorBox.fill("IndexError: list index out of range");

  await page.getByRole("button", { name: "Give me a hint" }).click();
  const hintCard = page.locator(".card.nischay", { hasText: "Check whether the complement is already in the map before returning." });
  await expect(hintCard).toBeVisible();
  await expect(hintCard.getByRole("button", { name: "Listen" })).toBeVisible();
  await hintCard.getByRole("button", { name: "Listen" }).click();
  await expect.poll(() => spoken).toEqual(["Check whether the complement is already in the map before returning."]);

  const hintReq = sent.find((b) => b.step === "code_hint");
  expect(hintReq).toMatchObject({
    step: "code_hint",
    error: "IndexError: list index out of range",
  });
  expect(hintReq.code).toContain("# 1. Create an empty hash map");
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("# Hint: Verify complement index differs from current index");

  await page.getByRole("button", { name: "Other approaches" }).click();
  const altCard = page.locator(".card.nischay", { hasText: "Have you thought of any other approaches?" });
  await expect(altCard).toBeVisible();
  await expect(altCard.locator(".approach")).toHaveCount(2);
  await expect(altCard).toContainText("Sort + Two Pointers");
  await expect(altCard).toContainText("O(n log n)");
  await expect(altCard).toContainText("O(n)");
  await expect(altCard).toContainText("Sort value-index pairs and scan from both ends.");
  await expect(altCard).toContainText("Predictable memory without hash collisions.");
  await expect(altCard.getByRole("button", { name: "Listen" })).toBeVisible();
  await altCard.getByRole("button", { name: "Listen" }).click();
  await expect.poll(() => spoken.length).toBeGreaterThanOrEqual(2);
  expect(spoken[0]).toBe("Check whether the complement is already in the map before returning.");
  const altSpoken = spoken.slice(1).join(" ");
  expect(altSpoken).toContain("Have you thought of any other approaches? Sorting with two pointers trades extra time for less hashing.");
  expect(altSpoken).toContain("Approach 1: Sort + Two Pointers.");
  expect(altSpoken).toContain("Approach 2: Brute Force.");

  const altReq = sent.find((b) => b.step === "alternatives");
  expect(altReq.code).toContain("# Hint: Verify complement index differs from current index");
});

test("code phase: Tap to interrupt via mic click and Space interrupts early streaming TTS and silences remaining sentences", async ({ page }) => {
  await fakeMic(page);
  const spoken = await recordSpeaks(page, 3000);
  await page.addInitScript(() => {
    localStorage.setItem("nischay.language", "english");
    localStorage.setItem("nischay.handsFree", "true");
    const real = window.fetch;
    let hintCount = 0;
    window.fetch = (input, init) => {
      if (String(input).endsWith("/api/coach") && init?.method === "POST") {
        const body = JSON.parse(String(init.body));
        if (body.step === "code_hint") {
          hintCount++;
          const n = hintCount;
          const enc = new TextEncoder();
          const lines = [
            { speak: `Hint ${n} first sentence.` },
            { speak: `Hint ${n} second sentence.` },
            {
              message: `Hint ${n} first sentence. Hint ${n} second sentence. Hint ${n} final detail.`,
              editorHint: `Hint: Check bounds ${n}`,
              targetLine: 1,
            },
          ];
          const stream = new ReadableStream({
            async start(c) {
              for (const [i, line] of lines.entries()) {
                if (i) await new Promise((r) => ((window as unknown as { __releaseCodeStream: () => void }).__releaseCodeStream = () => r(null)));
                c.enqueue(enc.encode(JSON.stringify(line) + "\n"));
              }
              c.close();
            },
          });
          return Promise.resolve(new Response(stream, { headers: { "Content-Type": "application/x-ndjson" } }));
        }
      }
      return real(input, init);
    };
  });
  await page.route("**/api/session*", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({
          json: {
            persisted: true,
            session: {
              cards: [
                {
                  who: "nischay",
                  text: "Main card text.",
                  speakable: true,
                  extra: { text: "Extra English text.", english: true },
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
        })
      : route.fulfill({ json: { ok: true, persisted: true } }),
  );
  await page.route("**/api/coach", (route) =>
    route.request().method() === "GET" ? route.fulfill({ json: { keySet: true } }) : route.continue(),
  );

  await page.goto("/coding");
  await expect(page.locator(".mic")).toHaveText(/Hold to speak/);
  const dualCard = page.locator(".card.nischay", { hasText: "Main card text." });
  await expect(dualCard.getByRole("button", { name: "Listen" })).toHaveCount(2);

  const release = () => page.evaluate(() => (window as unknown as { __releaseCodeStream: () => void }).__releaseCodeStream());

  // 1) Click .mic to interrupt early streaming TTS
  await page.getByRole("button", { name: "Give me a hint" }).click();
  await expect.poll(() => spoken.length, { timeout: 5000 }).toBe(1);
  await expect(page.locator(".mic.speaking")).toBeVisible();
  await expect(page.locator(".mic")).toContainText("Tap to interrupt");
  await page.locator(".mic").click();
  await expect(page.locator(".mic.speaking")).toHaveCount(0);
  await expect(page.locator(".mic.on")).toHaveCount(0);

  await release();
  await release();
  await expect(page.getByText("Hint 1 first sentence. Hint 1 second sentence. Hint 1 final detail.")).toBeVisible();
  await page.waitForTimeout(300);
  expect(spoken.map((s) => s.text)).toEqual(["Hint 1 first sentence."]);

  // 2) Press Space to interrupt early streaming TTS
  await page.getByRole("button", { name: "Give me a hint" }).click();
  await expect.poll(() => spoken.length, { timeout: 5000 }).toBe(2);
  await expect(page.locator(".mic.speaking")).toBeVisible();
  await page.keyboard.down("Space");
  await page.keyboard.up("Space");
  await expect(page.locator(".mic.speaking")).toHaveCount(0);
  await expect(page.locator(".mic.on")).toHaveCount(0);

  await release();
  await release();
  await expect(page.getByText("Hint 2 first sentence. Hint 2 second sentence. Hint 2 final detail.")).toBeVisible();
  await page.waitForTimeout(300);
  expect(spoken.map((s) => s.text)).toEqual(["Hint 1 first sentence.", "Hint 2 first sentence."]);
});

test("code phase hear(): native-script alternative-approach phrases route to alternatives", async ({ page }) => {
  await fakeMic(page);
  const steps: Array<{ step: string; heard?: string; question?: string }> = [];
  await page.route("**/api/session*", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({
          json: {
            persisted: true,
            session: {
              cards: [{ who: "nischay", text: "hi" }],
              phase: "code",
              language: "hinglish",
              script: "native",
              turns: [],
              questionsAsked: 0,
              hintsGiven: 0,
              attempts: 0,
              understood: null,
            },
          },
        })
      : route.fulfill({ json: { ok: true, persisted: true } }),
  );
  await page.route("**/api/coach", (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    steps.push({ step: body.step, heard: body.heard, question: body.question });
    return route.fulfill({
      json: body.step === "alternatives" ? { message: "Alt", approaches: [] } : { message: "Hint" },
    });
  });
  await page.goto("/coding");
  await expect(page.getByRole("button", { name: uiFor("hinglish", "native").otherApproaches })).toBeVisible();

  const phrases = [
    "दूसरे approaches बताओ",
    "दूसरा तरीका बताओ",
    "नया approach है क्या",
    "कोई और तरीका?",
    "और कोई approach",
    "इतर approaches",
    "மற்ற approach",
    "இன்னொரு way",
    "వేరే approach",
    "ఇతర ways",
    "ಬೇರೆ approach",
    "ಇನ್ನೊಂದು way",
    "অন্য approach",
    "আরেকটা way",
  ];
  for (const [i, phrase] of phrases.entries()) {
    await speak(page, phrase);
    await expect.poll(() => steps.length).toBe(i + 1);
  }
  expect(steps.map((s) => s.step)).toEqual(phrases.map(() => "alternatives"));

  // A normal coding question in native script still routes to code_hint
  await speak(page, "दूसरी लाइन में error क्यों आ रहा है?");
  await expect.poll(() => steps.length).toBe(phrases.length + 1);
  expect(steps.at(-1)?.step).toBe("code_hint");
});

test("formatApproachesSpeech & matchApproach: formats spoken approaches and matches by number or name", () => {
  const approaches = [
    { name: "Brute Force Pair Search", intuition: "Check every pair.", timeComplexity: "O(n^2)", spaceComplexity: "O(1)", tradeoff: "Simple." },
    { name: "Sort and Two Pointers", intuition: "Sort pairs and scan inward.", timeComplexity: "O(n log n)", spaceComplexity: "O(n)", tradeoff: "No hash." },
  ];
  const speech = formatApproachesSpeech(approaches);
  expect(speech).toContain("Approach 1: Brute Force Pair Search.");
  expect(speech).toContain("O of n squared");
  expect(speech).toContain("Approach 2: Sort and Two Pointers.");
  expect(speech).toContain("O of n log n");
  expect(speech).toContain("Say an approach number or name");

  expect(matchApproach("2", approaches)?.name).toBe("Sort and Two Pointers");
  expect(matchApproach("approach 1 please", approaches)?.name).toBe("Brute Force Pair Search");
  expect(matchApproach("explain the second approach", approaches)?.name).toBe("Sort and Two Pointers");
  expect(matchApproach("first one", approaches)?.name).toBe("Brute Force Pair Search");
  expect(matchApproach("explain two pointers", approaches)?.name).toBe("Sort and Two Pointers");
  expect(matchApproach("brute force samjhao", approaches)?.name).toBe("Brute Force Pair Search");
  expect(matchApproach("approach 5", approaches)).toBeNull();
  expect(matchApproach("why is my loop throwing index error", approaches)).toBeNull();
  expect(matchApproach("give me another approach", approaches)).toBeNull();

  // Indic ordinals with matras (\p{M}) match cleanly
  expect(matchApproach("पहला approach बताओ", approaches)?.name).toBe("Brute Force Pair Search");
  expect(matchApproach("तीसरा approach", [...approaches, { name: "Binary Search", intuition: "Search.", timeComplexity: "O(n log n)", spaceComplexity: "O(1)", tradeoff: "Sorted." }])?.name).toBe("Binary Search");

  // Debug questions mentioning numbers or algorithm names must NOT hijack code_hint
  const mapApproaches = [
    { name: "Hash Map", intuition: "Store seen.", timeComplexity: "O(n)", spaceComplexity: "O(n)", tradeoff: "Extra space." },
    { name: "Two-Pass Hash Map", intuition: "Two loops.", timeComplexity: "O(n)", spaceComplexity: "O(n)", tradeoff: "Two passes." },
  ];
  expect(matchApproach("test case 1 failed", mapApproaches)).toBeNull();
  expect(matchApproach("test #1 failed", mapApproaches)).toBeNull();
  expect(matchApproach("why did test number 1 fail?", mapApproaches)).toBeNull();
  expect(matchApproach("line no. 2 has an error", mapApproaches)).toBeNull();
  expect(matchApproach("input number 1 returns wrong value", mapApproaches)).toBeNull();
  expect(matchApproach("it returns 1 instead of 2", mapApproaches)).toBeNull();
  expect(matchApproach("why is one missing", mapApproaches)).toBeNull();
  expect(matchApproach("pehle loop mein bug hai", mapApproaches)).toBeNull();
  expect(matchApproach("ek baar samjhao", mapApproaches)).toBeNull();
  expect(matchApproach("can you explain this one?", mapApproaches)).toBeNull();
  expect(matchApproach("should I try one loop?", mapApproaches)).toBeNull();
  expect(matchApproach("tell me if two loops work", mapApproaches)).toBeNull();
  expect(matchApproach("दूसरा approach बताओ", mapApproaches)).toBeNull();
  expect(matchApproach("why is my hash map failing?", mapApproaches)).toBeNull();
  expect(matchApproach("my two pointers loop goes out of bounds", approaches)).toBeNull();
  // Explicit noun-paired cardinals still match
  expect(matchApproach("one approach", approaches)?.name).toBe("Brute Force Pair Search");
  expect(matchApproach("ek approach", approaches)?.name).toBe("Brute Force Pair Search");
  expect(matchApproach("tell me about approach two", approaches)?.name).toBe("Sort and Two Pointers");
  // Most specific name match wins over shorter prefix
  expect(matchApproach("explain two-pass hash map", mapApproaches)?.name).toBe("Two-Pass Hash Map");

  // Nested Big-O & Hindi danda punctuation in formatApproachesSpeech
  const logSpeech = formatApproachesSpeech([
    { name: "Binary Search।", intuition: "Search sorted half।", timeComplexity: "O(log(n))", spaceComplexity: "O(n^3)", tradeoff: "" },
  ]);
  expect(logSpeech).toContain("Approach 1: Binary Search.");
  expect(logSpeech).toContain("O of log(n)");
  expect(logSpeech).toContain("O of n cubed");
});

test("code phase: alternatives speaks suggested approaches in chunks <= 800 chars and voice selects approach by number or name", async ({ page }) => {
  await fakeMic(page);
  const spoken = await recordSpeaks(page, 3000);
  const requests: Array<{ step: string; selectedApproach?: { name: string }; question?: string }> = [];
  await page.addInitScript(() => {
    localStorage.setItem("nischay.language", "english");
    localStorage.setItem("nischay.handsFree", "true");
  });
  await page.route("**/api/session*", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({
          json: {
            persisted: true,
            session: {
              cards: [{ who: "nischay", text: "Ready to code." }],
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
        })
      : route.fulfill({ json: { ok: true, persisted: true } }),
  );
  await page.route("**/api/coach", (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    requests.push({ step: body.step, selectedApproach: body.selectedApproach, question: body.question });
    if (body.step === "alternatives") {
      return route.fulfill({
        json: {
          message: "Have you thought of any other approaches?",
          approaches: [
            {
              name: "Brute Force Pair Search",
              intuition: "Use nested loops to check every pair of elements in the array to see if they sum up to the target value without allocating extra memory.",
              timeComplexity: "O(n^2)",
              spaceComplexity: "O(1)",
              tradeoff: "Simple but slow on large arrays.",
            },
            {
              name: "Sort and Two Pointers",
              intuition: "Keep original indices, sort pairs by value, and move two pointers inward from both ends until you find the target sum.",
              timeComplexity: "O(n log n)",
              spaceComplexity: "O(n)",
              tradeoff: "Avoids hash tables.",
            },
            {
              name: "Binary Search Complement",
              intuition: "After sorting value-index pairs, binary search for target minus the current value in the remaining right subarray.",
              timeComplexity: "O(n log n)",
              spaceComplexity: "O(n)",
              tradeoff: "Useful practice for binary search patterns.",
            },
          ],
        },
      });
    }
    if (body.step === "explain_approach") {
      return route.fulfill({
        json: {
          message: `Here is how ${body.selectedApproach.name} works step by step.`,
          steps: ["Step one of approach", "Step two of approach"],
        },
      });
    }
    return route.fulfill({ json: { message: "Hint" } });
  });

  await page.goto("/coding");
  await page.getByRole("button", { name: "Other approaches" }).click();

  const altCard = page.locator(".card.nischay", { hasText: "Have you thought of any other approaches?" });
  await expect(altCard).toBeVisible();
  await expect(altCard.locator(".approach-name").first()).toContainText("1.");
  await expect(altCard.locator(".approach-name").nth(1)).toContainText("2.");

  // Auto-TTS speaks both the intro message and the suggested approaches, keeping each /api/speak chunk <= 800 chars
  await expect.poll(() => spoken.length, { timeout: 5000 }).toBeGreaterThanOrEqual(2);
  const combined = spoken.map((s) => s.text).join(" ");
  expect(combined).toContain("Have you thought of any other approaches?");
  expect(combined).toContain("Approach 1: Brute Force Pair Search.");
  expect(combined).toContain("Approach 2: Sort and Two Pointers.");
  expect(combined).toContain("Approach 3: Binary Search Complement.");
  for (const s of spoken) expect(s.text.length).toBeLessThanOrEqual(800);

  // Say approach number -> routes to explain_approach with Approach 2
  await speak(page, "2");
  await expect(page.locator(".card.nischay", { hasText: "Here is how Sort and Two Pointers works step by step." })).toBeVisible();
  expect(requests.at(-1)).toMatchObject({
    step: "explain_approach",
    selectedApproach: { name: "Sort and Two Pointers" },
  });

  // Say approach name -> routes to explain_approach with Approach 1
  await speak(page, "explain brute force");
  await expect(page.locator(".card.nischay", { hasText: "Here is how Brute Force Pair Search works step by step." })).toBeVisible();
  expect(requests.at(-1)).toMatchObject({
    step: "explain_approach",
    selectedApproach: { name: "Brute Force Pair Search" },
  });

  // Explicit request for another approach still calls alternatives
  await speak(page, "give me another approach");
  await expect.poll(() => requests.filter((r) => r.step === "alternatives").length).toBe(2);
});

test("code phase: hydrated session restores lastApproaches so voice number selection works after reload", async ({ page }) => {
  await fakeMic(page);
  const requests: Array<Record<string, unknown>> = [];
  const saved: SavedSession = {
    cards: [
      {
        who: "nischay",
        title: "Other approaches",
        text: "Have you thought of any other approaches?",
        approaches: [
          { name: "Hash Set", intuition: "Track seen values.", timeComplexity: "O(n)", spaceComplexity: "O(n)", tradeoff: "Uses extra memory." },
          { name: "Two Pointers", intuition: "Sort and scan.", timeComplexity: "O(n log n)", spaceComplexity: "O(1)", tradeoff: "Mutates order." },
        ],
        speakable: true,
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
    acceptedPrompted: true,
  };
  await page.route("**/api/session*", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({ json: { persisted: true, session: saved } })
      : route.fulfill({ json: { ok: true, persisted: true } }),
  );
  await page.route("**/api/coach", (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    requests.push(body);
    return route.fulfill({ json: { message: "Hash Set explained.", steps: ["Create set", "Check complement"] } });
  });
  await page.goto("/coding");
  await expect(page.getByText("1. Hash Set")).toBeVisible();
  await speak(page, "1");
  await expect(page.getByText("Hash Set explained.")).toBeVisible();
  expect(requests.at(-1)).toMatchObject({
    step: "explain_approach",
    selectedApproach: { name: "Hash Set" },
  });
});

test("code phase: Tap to interrupt stops post-stream TTS without emitting holdLonger", async ({ page }) => {
  await fakeMic(page);
  await recordSpeaks(page, 2500);
  await page.addInitScript(() => {
    localStorage.setItem("nischay.language", "english");
    localStorage.setItem("nischay.handsFree", "true");
    // Slow down /api/speak audio playback cleanly by delaying response slightly
    const real = window.fetch;
    window.fetch = async (input, init) => {
      if (String(input).endsWith("/api/speak")) {
        await new Promise((r) => setTimeout(r, 400));
      }
      return real(input, init);
    };
  });
  await page.route("**/api/session*", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({
          json: {
            persisted: true,
            session: {
              cards: [{ who: "nischay", text: "Ready to code." }],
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
        })
      : route.fulfill({ json: { ok: true, persisted: true } }),
  );
  await page.route("**/api/coach", (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true } });
    const body = route.request().postDataJSON();
    if (body.step === "alternatives") {
      return route.fulfill({
        json: {
          message: "Have you thought of any other approaches?",
          approaches: [
            { name: "Brute Force", intuition: "Check all pairs.", timeComplexity: "O(n^2)", spaceComplexity: "O(1)", tradeoff: "Simple." },
          ],
        },
      });
    }
    return route.fulfill({ json: { message: "Check bounds.", editorHint: "", targetLine: null } });
  });

  await page.goto("/coding");
  await page.getByRole("button", { name: "Other approaches" }).click();
  await expect(page.locator(".mic.speaking")).toBeVisible({ timeout: 5000 });
  await expect(page.locator(".mic")).toContainText("Tap to interrupt");

  // Click .mic while speaking && !busy (quick tap < 300ms): must interrupt without "That was very short"
  await page.locator(".mic").click();
  await expect(page.locator(".mic.speaking")).toHaveCount(0);
  await page.waitForTimeout(200);
  await expect(page.getByText(/That was very short/i)).toHaveCount(0);

  // Subsequent normal speech still works
  await speak(page, "why is my loop failing");
  await expect(page.getByText("Check bounds.")).toBeVisible();
});
