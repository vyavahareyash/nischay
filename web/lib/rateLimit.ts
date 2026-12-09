// Rate limit on every API route (ADR 0011), defined in the Vercel firewall as `nischay-api`, keyed on install
// ID + IP. Outside Vercel (local runs, tests) there is no firewall, so nothing is limited.
// shortcut: Hobby allows one rate-limit rule, so a script minting new install IDs isn't stopped here; the AI Studio
// and Sarvam spending caps bound it. On Pro, add a looser IP-only rule (e.g. 300 / 60 s) as a second check.
import { checkRateLimit } from "@vercel/firewall";
import { installOf } from "./cost";

const RULE = "nischay-api";

export async function limited(req: Request): Promise<Response | null> {
  if (!process.env.VERCEL) return null;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const install = installOf(req) ?? "web";
  try {
    const { rateLimited, error } = await checkRateLimit(RULE, { request: req, rateLimitKey: `${install}:${ip}`, timeout: 1000 });
    if (error === "not-found") console.warn(`Firewall rule ${RULE} is missing: requests are not rate limited`);
    return rateLimited ? Response.json({ error: "rate limited" }, { status: 429 }) : null;
  } catch (e) {
    console.warn("Rate limit check failed, letting the request through:", e); // a firewall hiccup must not take the demo down
    return null;
  }
}
