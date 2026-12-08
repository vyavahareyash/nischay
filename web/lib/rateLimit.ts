// Rate limits on every API route (ADR 0011), defined in the Vercel firewall. `nischay-api` is per install
// and IP; `nischay-api-ip` is per IP alone, looser (a classroom shares one IP) but it stops a script from
// dodging the first rule by sending a new install ID each time. Outside Vercel (local runs, tests) there
// is no firewall, so nothing is limited.
import { checkRateLimit } from "@vercel/firewall";

async function over(rule: string, req: Request, key: string): Promise<boolean> {
  const { rateLimited, error } = await checkRateLimit(rule, { request: req, rateLimitKey: key, timeout: 1000 });
  if (error === "not-found") console.warn(`Firewall rule ${rule} is missing: requests are not rate limited`);
  return rateLimited;
}

export async function limited(req: Request): Promise<Response | null> {
  if (!process.env.VERCEL) return null;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const install = req.headers.get("x-nischay-install") ?? "web";
  try {
    const hits = await Promise.all([over("nischay-api", req, `${install}:${ip}`), over("nischay-api-ip", req, ip)]);
    return hits.some(Boolean) ? Response.json({ error: "rate limited" }, { status: 429 }) : null;
  } catch (e) {
    console.warn("Rate limit check failed, letting the request through:", e); // a firewall hiccup must not take the demo down
    return null;
  }
}
