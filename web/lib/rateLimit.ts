// Per-install rate limit on every API route (ADR 0011). The rule `nischay-api` lives in the Vercel
// firewall; outside Vercel (local runs, tests) there is no firewall, so nothing is limited.
import { checkRateLimit } from "@vercel/firewall";

export async function limited(req: Request): Promise<Response | null> {
  if (!process.env.VERCEL) return null;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  try {
    const { rateLimited } = await checkRateLimit("nischay-api", {
      request: req,
      rateLimitKey: `${req.headers.get("x-nischay-install") ?? "web"}:${ip}`,
      timeout: 1000,
    });
    return rateLimited ? Response.json({ error: "rate limited" }, { status: 429 }) : null;
  } catch (e) {
    console.warn("Rate limit check failed, letting the request through:", e); // a firewall hiccup must not take the demo down
    return null;
  }
}
