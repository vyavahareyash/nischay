// Rate limit on every API route (ADR 0011): 30 requests per 60 s fixed window, keyed on install ID + IP. Counted in
// process, which is exact because the app runs as one long-lived container. On only when RATE_LIMIT=on (set on the
// server), so local runs and tests are never limited.
// shortcut: counts reset on restart or deploy and are per process; move to a shared store (or WAF) if scale > 1.
// shortcut: a script minting new install IDs isn't stopped here; the AI Studio and Sarvam spending caps bound it.
// Then the Access Code (ADR 0016): after the count, so wrong guesses use up the limit, and before any provider call.
// The code is never logged.
import { createHash, timingSafeEqual } from "node:crypto";

const LIMIT = 30;
const WINDOW_MS = 60_000;

let window = -1;
const counts = new Map<string, number>();

export async function limited(req: Request, now = Date.now()): Promise<Response | null> {
  if (process.env.RATE_LIMIT !== "on") return null;
  const w = Math.floor(now / WINDOW_MS);
  if (w !== window) {
    window = w;
    counts.clear(); // only the current window is kept, so memory never grows past one minute of clients
  }
  // The load balancer appends the real client IP; earlier entries are whatever the client sent.
  const ip = req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  const key = `${req.headers.get("x-nischay-install") ?? "web"}:${ip}`;
  const n = (counts.get(key) ?? 0) + 1;
  counts.set(key, n);
  if (n > LIMIT) return Response.json({ error: "rate limited" }, { status: 429 });
  return codeOk(req.headers.get("x-nischay-code") ?? "") ? null : Response.json({ error: "access code" }, { status: 401 });
}

// Hashing first gives timingSafeEqual equal-length inputs. No codes configured fails closed.
const sha = (s: string) => createHash("sha256").update(s).digest();
const codeOk = (sent: string) => {
  const codes = (process.env.ACCESS_CODES ?? "").split(",").map((c) => c.trim()).filter(Boolean);
  return sent !== "" && codes.some((c) => timingSafeEqual(sha(c), sha(sent)));
};
