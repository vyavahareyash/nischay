import { isLanguage } from "./languages";
import { transliterate } from "./voice";
import { logCost } from "./cost";
import { llmFromEnv } from "./llm";

const MAX_CHARS = 2000;
const TIMEOUT_MS = 2500;

// Pure: does this text need a Roman display copy? Roman script, a non-English Language Mix, a sane length, and at least
// one non-Latin letter: already-Roman text (an English answer) sent to the rewrite comes back translated, not as said.
export function needsDisplay(language: unknown, script: unknown, text: unknown): text is string {
  return script === "roman" && isLanguage(language) && language !== "english" && typeof text === "string" && text.length <= MAX_CHARS && /(?!\p{Script=Latin})\p{L}/u.test(text);
}

// Roman letters for the card, or undefined: any failure leaves the native text showing, never an error.
export async function romanDisplay(req: Request, language: unknown, script: unknown, text: unknown, problemKey?: string): Promise<string | undefined> {
  if (!needsDisplay(language, script, text)) return undefined;
  // a slow conversion shows the native text instead of holding the final line
  const r = await Promise.race([transliterate(text, language, llmFromEnv()).catch(() => null), new Promise<null>((done) => setTimeout(done, TIMEOUT_MS))]);
  if (!r) return undefined;
  logCost("transliterate", req, r.cost, problemKey);
  return r.status === 200 ? r.data.text : undefined;
}
