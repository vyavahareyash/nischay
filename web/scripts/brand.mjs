// Builds Nischay's brand assets from one mark, the language dial: one seat per language, the student's at the top.
// Writes extension/icons/*.png, web/app/icon.svg, .github/banner.svg and .github/social-preview.png.
// Run from web/: npm run brand (fetches font subsets from Google Fonts; renders PNGs with Playwright's Chromium).
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const at = (p) => new URL(`../../${p}`, import.meta.url);
const ORANGE = "#d9480f", INK = "#1d1d1b", WHITE = "#fff";

// Each seat is the first letter of the language's own name, in its own script. Order matches web/lib/languages.ts.
const SEATS = ["हि", "த", "తె", "ಕ", "म", "বা", "E"];
// The word itself in each script (Hindi and Marathi share Devanagari).
const WORD = ["निश्चय", "நிச்சயம்", "నిశ్చయం", "ನಿಶ್ಚಯ", "নিশ্চয়", "nischay"];
// The same Two Sum approach, spoken three ways; sel is the speaker's seat.
const SPOKEN = [
  { sel: 0, who: "YOU · HINGLISH", l1: "Pehle ek hashmap banayenge, phir har number ke liye", l2: "check karenge ki target minus number map mein hai ya nahi." },
  { sel: 1, who: "YOU · TAMIL + ENGLISH", l1: "Mudhalla oru hashmap vechukalam, apram ovvoru number-kum", l2: "target minus number map-la irukka nu check pannuvom." },
  { sel: 5, who: "YOU · BENGALI + ENGLISH", l1: "Prothome ekta hashmap banabo, tarpor protita number-er jonno", l2: "check korbo target minus number map-e ache kina." },
];
const CODE = [
  ["class Solution:", 0], ["    def twoSum(self, nums, target):", 0],
  ["        # Your approach, from what you said", 1], ["        # 1. map = {} (number -> index)", 1],
  ["        # 2. for each x: need = target - x", 1], ["        # 3. if need in map: return both", 1],
  ["        # 4. else: map[x] = i", 1], ["        # Time O(n) · Space O(n)", 1], ["        ", 0],
];
const TAGLINE = ["Think in your language.", "Interview in English."];
const CAPTION = "A voice coach for coding interviews · 7 languages";
const SOCIAL = ["From I think to ", "I'm sure", ".", "A voice coach for coding interviews, in your language."];

const f = (n) => n.toFixed(1);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SCRIPT_FONTS = "Noto Sans Devanagari, Noto Sans Tamil, Noto Sans Telugu, Noto Sans Kannada, Noto Sans Bengali, Inter, sans-serif";
// A CSS rule on text beats the font-family attribute, so the stack the rule sets must carry the embedded script fonts too.
const STACK = `Inter, "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Telugu", "Noto Sans Kannada", "Noto Sans Bengali", -apple-system, "Segoe UI", sans-serif`;

// Large mark (48 px and up): letters on the dial, the selected seat in a filled circle. viewBox 0 0 128 128.
function dial(sel, { disc = ORANGE, fg = WHITE } = {}) {
  const n = SEATS.length;
  let s = `<circle cx="64" cy="64" r="56" fill="${disc}"/>`;
  SEATS.forEach((g, j) => {
    const i = (j - sel + n) % n, a = (i / n) * 2 * Math.PI - Math.PI / 2, x = 64 + 37 * Math.cos(a), y = 64 + 37 * Math.sin(a);
    s += i === 0
      ? `<circle cx="${f(x)}" cy="${f(y)}" r="17" fill="${fg}"/><text x="${f(x)}" y="${f(y + 7)}" text-anchor="middle" font-family="${SCRIPT_FONTS}" font-weight="700" font-size="19" fill="${disc}">${g}</text>`
      : `<text x="${f(x)}" y="${f(y + 5)}" text-anchor="middle" font-family="${SCRIPT_FONTS}" font-weight="700" font-size="14" fill="${fg}" fill-opacity=".6">${g}</text>`;
  });
  return s + `<circle cx="64" cy="64" r="5" fill="${fg}"/>`;
}

// Small mark (16 and 32 px), where letters can't survive: one big dot for the selected seat, small dots for the rest.
function dots() {
  const n = SEATS.length;
  let s = `<circle cx="64" cy="64" r="60" fill="${ORANGE}"/>`;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2, x = 64 + 34 * Math.cos(a), y = 64 + 34 * Math.sin(a);
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${i ? 9 : 18}" fill="${WHITE}"${i ? ' fill-opacity=".7"' : ""}/>`;
  }
  return s;
}

const svg = (w, h, body, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${extra}>${body}</svg>`;
const nested = (sel, x, y, size, opts) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 128 128">${dial(sel, opts)}</svg>`;

// Google Fonts returns a subset with only the given characters, so each embedded font stays a few KB.
async function fontFace(family, weight, text) {
  const q = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}&text=${encodeURIComponent(text)}`;
  const css = await (await fetch(q, { headers: { "User-Agent": "Mozilla/5.0 AppleWebKit/537.36 Chrome/120.0 Safari/537.36" } })).text();
  const url = css.match(/url\((https:[^)]+)\)/)?.[1];
  if (!url) throw new Error(`Google Fonts has no ${family} ${weight}: ${css.slice(0, 200)}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Font download failed (${res.status}) for ${family}`);
  const data = Buffer.from(await res.arrayBuffer()).toString("base64");
  return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
}

const latin = [...TAGLINE, CAPTION, ...SOCIAL, ...SPOKEN.flatMap((s) => [s.l1, s.l2])].join("");
const pick = (re) => [...SEATS, ...WORD].join("").replace(re, "");
const fonts = (await Promise.all([
  fontFace("Bricolage Grotesque", 700, "Nischay"),
  fontFace("Inter", 400, latin),
  fontFace("Inter", 700, "E" + SOCIAL[1] + "nischay"),
  fontFace("Noto Sans Devanagari", 700, pick(/[^ऀ-ॿ]/g)),
  fontFace("Noto Sans Tamil", 700, pick(/[^஀-௿]/g)),
  fontFace("Noto Sans Telugu", 700, pick(/[^ఀ-౿]/g)),
  fontFace("Noto Sans Kannada", 700, pick(/[^ಀ-೿]/g)),
  fontFace("Noto Sans Bengali", 700, pick(/[^ঀ-৿]/g)),
])).join("");

const BG = (id, step, r) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2541c"/><stop offset="1" stop-color="#c13d0a"/></linearGradient>
  <pattern id="${id}-dots" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><circle cx="${step / 2}" cy="${step / 2}" r="${r}" fill="#fff" fill-opacity=".16"/></pattern>`;

// README banner, 960 x 460: one 12 s loop. The same approach is spoken three ways; the pseudocode never changes,
// and the dial turns to whoever is speaking.
function banner() {
  const frames = SPOKEN.map((s, k) => `<g class="s${k}">
    ${nested(s.sel, 64, 86, 76, { disc: WHITE, fg: ORANGE })}
    <rect x="476" y="330" width="452" height="96" rx="18" fill="${INK}"/>
    <path d="M520 425l-12 16 30-16z" fill="${INK}"/>
    <text x="500" y="358" class="mono" font-size="11.5" letter-spacing="1.2" fill="#ff9a66">${s.who}</text>
    <g fill="#ff9a66">${[0, 1, 2, 3, 4].map((b) => `<rect class="bar b${b}" x="${872 + b * 8}" y="346" width="4" height="16" rx="2"/>`).join("")}</g>
    <text x="496" y="386" font-size="13.5" fill="#fff"${s.l1.length > 56 ? ' textLength="416" lengthAdjust="spacingAndGlyphs"' : ""}>${esc(s.l1)}</text>
    <text x="496" y="408" font-size="13.5" fill="#fff">${esc(s.l2)}</text>
  </g>`).join("");
  const code = CODE.map(([t, c], i) =>
    `<text x="516" y="${100 + i * 22}" class="mono" font-size="11.5" fill="#b0aea7">${i + 1}</text>` +
    `<text x="540" y="${100 + i * 22}" class="mono" font-size="12" fill="${c ? "#8a3a12" : INK}" xml:space="preserve">${esc(t)}</text>`).join("");
  return svg(960, 460, `<title>Nischay: think in your language, interview in English</title>
  <defs>${BG("bg", 24, 1.6)}
    <filter id="lift" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#5a1a00" flood-opacity=".35"/></filter>
  </defs>
  <style>${fonts}
    text { font-family: ${STACK}; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .word { font-family: "Bricolage Grotesque", Inter, sans-serif; }
    .s0, .s1, .s2 { animation: 12s linear infinite; }
    .s0 { animation-name: k0; } .s1 { animation-name: k1; opacity: 0; } .s2 { animation-name: k2; opacity: 0; }
    @keyframes k0 { 0%,30% {opacity:1} 33%,97% {opacity:0} 100% {opacity:1} }
    @keyframes k1 { 0%,30% {opacity:0} 33%,63% {opacity:1} 66%,100% {opacity:0} }
    @keyframes k2 { 0%,63% {opacity:0} 66%,97% {opacity:1} 100% {opacity:0} }
    .bar { transform-box: fill-box; transform-origin: center; animation: talk .9s ease-in-out infinite alternate; }
    .b1 { animation-delay: -.3s } .b2 { animation-delay: -.6s } .b3 { animation-delay: -.15s } .b4 { animation-delay: -.45s }
    @keyframes talk { from { transform: scaleY(.35) } to { transform: scaleY(1) } }
    .caret { animation: blink 1s steps(1) infinite; } @keyframes blink { 50% { opacity: 0 } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>
  <rect width="960" height="460" fill="url(#bg)"/><rect width="960" height="460" fill="url(#bg-dots)"/>
  <text x="62" y="244" class="word" font-size="66" font-weight="700" fill="#fff" letter-spacing="-1.5">Nischay</text>
  <text x="64" y="288" font-size="25" fill="#fff" fill-opacity=".95">${TAGLINE[0]}</text>
  <text x="64" y="320" font-size="25" fill="#fff" fill-opacity=".95">${TAGLINE[1]}</text>
  <text x="64" y="370" class="mono" font-size="13" fill="#fff" fill-opacity=".85">${CAPTION}</text>
  <g filter="url(#lift)">
    <rect x="500" y="40" width="420" height="256" rx="14" fill="#fff"/>
    <path d="M500 54a14 14 0 0 1 14-14h392a14 14 0 0 1 14 14v18H500z" fill="#f3f2ee"/>
    <circle cx="520" cy="56" r="4" fill="#e3e1da"/><circle cx="534" cy="56" r="4" fill="#e3e1da"/><circle cx="548" cy="56" r="4" fill="#e3e1da"/>
    <text x="570" y="60" class="mono" font-size="11" fill="#6b6a65">Python3 · 1. Two Sum</text>
    <rect x="500" y="122" width="420" height="132" fill="${ORANGE}" fill-opacity=".08"/>
    ${code}
    <rect class="caret" x="${540 + 8 * 7.2}" y="${100 + 8 * 22 - 12}" width="2" height="15" fill="${INK}"/>
  </g>
  ${frames}`, ' role="img" aria-label="Nischay. A student explains the Two Sum approach out loud in Hinglish, then Tamil and English, then Bengali and English. Each time the same pseudocode appears in the code editor, and the Nischay dial turns to that language. Think in your language. Interview in English."');
}

// Social preview, 1280 x 640: what a link to the repo shows. The name and its meaning, not the demo.
function social() {
  return svg(1280, 640, `<defs>${BG("sbg", 32, 2)}</defs><style>${fonts} text { font-family: ${STACK}; } .word { font-family: "Bricolage Grotesque", Inter, sans-serif; }</style>
  <rect width="1280" height="640" fill="url(#sbg)"/><rect width="1280" height="640" fill="url(#sbg-dots)"/>
  ${nested(0, 110, 160, 300, { disc: WHITE, fg: ORANGE })}
  <text x="490" y="290" class="word" font-size="128" font-weight="700" fill="#fff" letter-spacing="-3">Nischay</text>
  <text x="496" y="370" font-size="44" fill="#fff" fill-opacity=".95">${SOCIAL[0]}<tspan font-weight="700">${SOCIAL[1]}</tspan>${SOCIAL[2]}</text>
  <text x="496" y="420" font-size="26" fill="#fff" fill-opacity=".8">${SOCIAL[3]}</text>
  <text x="640" y="572" text-anchor="middle" font-family="${SCRIPT_FONTS}" font-weight="700" font-size="28" fill="#fff" fill-opacity=".7" xml:space="preserve">${WORD.join("   ·   ")}</text>`);
}

const icon = (size) => svg(size, size, size <= 32 ? dots() : `<style>${fonts}</style>${dial(0)}`).replace(`viewBox="0 0 ${size} ${size}"`, 'viewBox="0 0 128 128"');

await mkdir(at("extension/icons"), { recursive: true });
await mkdir(at(".github"), { recursive: true });
const bannerSvg = banner();
await writeFile(at(".github/banner.svg"), bannerSvg);
await writeFile(at("web/app/icon.svg"), svg(128, 128, dots()) + "\n");

const browser = await chromium.launch();
async function png(markup, w, h, path) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}svg{display:block}</style>${markup}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: at(path).pathname, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  await page.close();
}
for (const size of [16, 32, 48, 128]) await png(icon(size), size, size, `extension/icons/${size}.png`);
await png(social(), 1280, 640, ".github/social-preview.png");
await browser.close();
console.log(`banner.svg ${(bannerSvg.length / 1024).toFixed(0)} KB; icons, favicon and social preview written`);
