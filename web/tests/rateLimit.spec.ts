import { expect, test } from "@playwright/test";
import { limited } from "../lib/rateLimit";

// Pure checks of the in-process limiter (ADR 0011): 30 requests per 60 s window per install + IP.
process.env.RATE_LIMIT = "on";

const req = (ip: string, install?: string) =>
  new Request("http://x/api/coach", { headers: { "x-forwarded-for": ip, ...(install && { "x-nischay-install": install }) } });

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
    await hit(40, "10.0.0.5", 60_000 * 5000);
  } finally {
    process.env.RATE_LIMIT = "on";
  }
});
