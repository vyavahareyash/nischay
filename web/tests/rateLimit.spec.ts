import { expect, test } from "@playwright/test";
import { helperLimited, limited } from "../lib/rateLimit";

// Pure checks of the in-process limiter (ADR 0011): 30 requests per 60 s window per install + IP,
// and of the Access Code check behind it (ADR 0016).
process.env.RATE_LIMIT = "on";
process.env.ACCESS_CODES = "good-code, second-code";

const req = (ip: string, install?: string, code: string | null = "good-code") =>
  new Request("http://x/api/coach", {
    headers: { "x-forwarded-for": ip, ...(install && { "x-nischay-install": install }), ...(code !== null && { "x-nischay-code": code }) },
  });

async function hit(times: number, ip: string, now: number, install?: string) {
  for (let i = 0; i < times; i++) expect(await limited(req(ip, install), now)).toBeNull();
}

test("30 requests pass, the 31st in the same minute is 429", async () => {
  const now = 60_000 * 1000;
  await hit(30, "10.0.0.1", now);
  const res = await limited(req("10.0.0.1"), now);
  expect(res?.status).toBe(429);
  expect(await res?.json()).toEqual({ error: "rate limited" });
});

test("next window resets the count", async () => {
  await hit(30, "10.0.0.2", 60_000 * 2000);
  expect((await limited(req("10.0.0.2"), 60_000 * 2000))?.status).toBe(429);
  expect(await limited(req("10.0.0.2"), 60_000 * 2001)).toBeNull();
});

test("installs on one IP are counted separately", async () => {
  const now = 60_000 * 3000;
  await hit(30, "10.0.0.3", now, "a");
  expect(await limited(req("10.0.0.3", "b"), now)).toBeNull();
});

test("client-sent forwarded-for prefix is ignored", async () => {
  const now = 60_000 * 4000;
  await hit(30, "1.1.1.1, 9.9.9.9", now);
  expect((await limited(req("2.2.2.2, 9.9.9.9"), now))?.status).toBe(429);
});

test("off unless RATE_LIMIT=on", async () => {
  delete process.env.RATE_LIMIT;
  try {
    for (let i = 0; i < 40; i++) expect(await limited(req("10.0.0.5", undefined, null), 60_000 * 5000)).toBeNull(); // no code checked either
  } finally {
    process.env.RATE_LIMIT = "on";
  }
});

test("a missing or wrong Access Code is 401; every listed code passes", async () => {
  const now = 60_000 * 6000;
  for (const code of [null, "", "bad-code", "good-code-and-more", "good"]) {
    const res = await limited(req("10.0.0.6", undefined, code), now);
    expect(res?.status, `code ${code}`).toBe(401);
    expect(await res?.json()).toEqual({ error: "access code" });
  }
  expect(await limited(req("10.0.0.6", "ok1", "good-code"), now)).toBeNull();
  expect(await limited(req("10.0.0.6", "ok2", "second-code"), now)).toBeNull(); // the list is trimmed around commas
});

test("wrong guesses count against the rate limit", async () => {
  const now = 60_000 * 7000;
  for (let i = 0; i < 30; i++) expect((await limited(req("10.0.0.7", undefined, `guess-${i}`), now))?.status).toBe(401);
  expect((await limited(req("10.0.0.7"), now))?.status).toBe(429); // even the right code, once the window is spent
});

test("fails closed: no ACCESS_CODES on the server rejects every request", async () => {
  const saved = process.env.ACCESS_CODES;
  try {
    for (const empty of [undefined, "", " , "]) {
      if (empty === undefined) delete process.env.ACCESS_CODES;
      else process.env.ACCESS_CODES = empty;
      expect((await limited(req("10.0.0.8", `e${empty}`, ""), 60_000 * 8000))?.status).toBe(401);
      expect((await limited(req("10.0.0.8", `g${empty}`), 60_000 * 8000))?.status).toBe(401);
    }
  } finally {
    process.env.ACCESS_CODES = saved;
  }
});

test("helper calls: 10 pass, the 11th in the same minute is 429, next window resets", () => {
  const now = 60_000 * 9000;
  for (let i = 0; i < 10; i++) expect(helperLimited(req("10.0.9.1"), now)).toBeNull();
  expect(helperLimited(req("10.0.9.1"), now)?.status).toBe(429);
  expect(helperLimited(req("10.0.9.2"), now)).toBeNull(); // another client is counted separately
  expect(helperLimited(req("10.0.9.1"), now + 60_000)).toBeNull();
});
