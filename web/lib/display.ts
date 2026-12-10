import { isLanguage } from "./languages";
import { transliterate } from "./voice";
import { logCost } from "./cost";

const MAX_CHARS = 2000;
const TIMEOUT_MS = 2500;

// Pure: does this text need a Roman display copy? Roman script, a non-English Language Mix, and a sane length.
export function needsDisplay(language: unknown, script: unknown, text: unknown): text is string {
  return script === "roman" && isLanguage(language) && language !== "english" && typeof text === "string" && !!text.trim() && text.length <= MAX_CHARS;
}

// Roman letters for the card, or undefined: any failure leaves the native text showing, never an error.
export async function romanDisplay(req: Request, language: unknown, script: unknown, text: unknown): Promise<string | undefined> {
  if (!needsDisplay(language, script, text)) return undefined;
  const keys = { gemini: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || undefined };
  // a slow conversion shows the native text instead of holding the final line
  const r = await Promise.race([transliterate(text, language, keys).catch(() => null), new Promise<null>((done) => setTimeout(done, TIMEOUT_MS))]);
  if (!r) return undefined;
  logCost("transliterate", req, r.cost);
  return r.status === 200 ? r.data.text : undefined;
}
