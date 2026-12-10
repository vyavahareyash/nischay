// Machine-transliterates the native-script UI sets to Roman letters with Sarvam /transliterate and prints UI_ROMAN as TypeScript.
// Usage (from web/): npm run romanize-ui > /tmp/ui-roman.ts   (needs SARVAM_API_KEY; npm script reads ../.env)
import { LANGUAGES, uiFor, type Language, type Ui } from "../lib/languages";

const LATIN = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]*$/u;

async function roman(text: string, from: string): Promise<string> {
  if (LATIN.test(text)) return text; // English labels like "Hold to speak" stay as they are
  const r = await fetch("https://api.sarvam.ai/transliterate", {
    method: "POST",
    headers: { "api-subscription-key": process.env.SARVAM_API_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ input: text, source_language_code: from, target_language_code: "en-IN" }),
  });
  if (!r.ok) throw new Error(`transliterate ${from} ${r.status}: ${await r.text()}`);
  return ((await r.json()) as { transliterated_text: string }).transliterated_text;
}

// Hinglish's Roman set is hand-written (UI_HINGLISH_ROMAN); the others are generated.
const out: string[] = [];
for (const l of Object.keys(LANGUAGES) as Language[]) {
  if (l === "english" || l === "hinglish") continue;
  const ui = uiFor(l, "native"), from = LANGUAGES[l].stt;
  const rows: string[] = [];
  for (const [k, v] of Object.entries(ui) as [keyof Ui, Ui[keyof Ui]][]) {
    const val = Array.isArray(v) ? v : await roman(v, from);
    rows.push(`    ${k}: ${JSON.stringify(val)},`);
  }
  out.push(`  ${l}: {\n${rows.join("\n")}\n  },`);
}
console.log(`const UI_ROMAN: Partial<Record<Language, Ui>> = {\n  hinglish: UI_HINGLISH_ROMAN,\n${out.join("\n")}\n};`);
