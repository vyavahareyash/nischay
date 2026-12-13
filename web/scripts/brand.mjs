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
const HEADLINE = ["From I think to ", "I'm sure", "."];
const TAGLINE = ["Think in your language.", "Interview in English."];
const CAPTION = "Coding and project interviews · 7 languages";
const SOCIAL = [...HEADLINE, "Think in your language. Interview in English."];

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

// Small/app icon mark (favicon + extension icons): curly braces + mic on brand orange squircle.
function micMark() {
  return `<rect width="128" height="128" rx="28" fill="${ORANGE}"/>` +
    `<path d="M40 30Q26 30 26 44v12q0 8-8 8 8 0 8 8v12q0 14 14 14M88 30q14 0 14 14v12q0 8 8 8-8 0-8 8v12q0 14-14 14" fill="none" stroke="${WHITE}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<rect x="53" y="32" width="22" height="36" rx="11" fill="${WHITE}"/>` +
    `<path d="M44 58a20 20 0 0 0 40 0M64 78v14M51 92h26" fill="none" stroke="${WHITE}" stroke-width="9" stroke-linecap="round"/>`;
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

// README "How it works": the four steps, each a small mock of that screen plus a two-line caption.
// Captions are split by hand so each line fits the card (15 px Inter, about 380 px wide).
const STEPS = [
  ["<b>Just talk.</b> Explain your approach out loud,", "in any language mix."],
  ["It restates what it heard. Say <b>Haan</b>, or say what to", "fix. A gap in your logic gets one question back."],
  ["Your approach lands in the code editor as", "pseudocode comments."],
  ["Hear the interview-English version, say it back,", "and get a score with one strength and one fix."],
];
const RESTATED = ["Ek hashmap mein har number ka index", "rakhoge, aur target minus number", "dhoondhoge."];
const BUTTONS = ["Add to Chrome", "Try the web demo"];
// The README's sections, each opened by one seat of the dial (Marathi's म has no section of its own).
// The third value is the letter's script font, as an index into `scripts` below (English uses Inter).
const DIVIDERS = [["hi", "हि", 0], ["ta", "த", 1], ["te", "తె", 2], ["kn", "ಕ", 3], ["bn", "বা", 4], ["en", "E"]];

const latin = [...TAGLINE, CAPTION, ...SOCIAL, ...SPOKEN.flatMap((s) => [s.l1, s.l2]), ...STEPS.flat(), ...RESTATED,
  "Just talk", "Nahi", "Your score", "/5", "Clear one-pass idea", "State the complexity"].join("").replace(/<\/?b>/g, "");
const pick = (re) => [...SEATS, ...WORD].join("").replace(re, "");
const [brico, inter400, inter600, inter700, ...scripts] = await Promise.all([
  fontFace("Bricolage Grotesque", 700, "Nischay"),
  fontFace("Inter", 400, latin),
  fontFace("Inter", 600, BUTTONS.join("") + "Maine yeh samjha1234"),
  fontFace("Inter", 700, "E" + SOCIAL[1] + "nischay4HaanJust talk."),
  fontFace("Noto Sans Devanagari", 700, pick(/[^ऀ-ॿ]/g)),
  fontFace("Noto Sans Tamil", 700, pick(/[^஀-௿]/g)),
  fontFace("Noto Sans Telugu", 700, pick(/[^ఀ-౿]/g)),
  fontFace("Noto Sans Kannada", 700, pick(/[^ಀ-೿]/g)),
  fontFace("Noto Sans Bengali", 700, pick(/[^ঀ-৿]/g)),
]);
const fonts = brico + inter400 + inter700 + scripts.join("");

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
  return svg(960, 460, `<title>Nischay: from I think to I'm sure</title>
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
  <text x="64" y="290" font-size="27" fill="#fff">${HEADLINE[0]}<tspan font-weight="700">${esc(HEADLINE[1])}</tspan>${HEADLINE[2]}</text>
  <text x="64" y="324" font-size="19" fill="#fff" fill-opacity=".9">${TAGLINE[0]}</text>
  <text x="64" y="348" font-size="19" fill="#fff" fill-opacity=".9">${TAGLINE[1]}</text>
  <text x="64" y="386" class="mono" font-size="13" fill="#fff" fill-opacity=".85">${CAPTION}</text>
  <g filter="url(#lift)">
    <rect x="500" y="40" width="420" height="256" rx="14" fill="#fff"/>
    <path d="M500 54a14 14 0 0 1 14-14h392a14 14 0 0 1 14 14v18H500z" fill="#f3f2ee"/>
    <circle cx="520" cy="56" r="4" fill="#e3e1da"/><circle cx="534" cy="56" r="4" fill="#e3e1da"/><circle cx="548" cy="56" r="4" fill="#e3e1da"/>
    <text x="570" y="60" class="mono" font-size="11" fill="#6b6a65">Python3 · 1. Two Sum</text>
    <rect x="500" y="122" width="420" height="132" fill="${ORANGE}" fill-opacity=".08"/>
    ${code}
    <rect class="caret" x="${540 + 8 * 7.2}" y="${100 + 8 * 22 - 12}" width="2" height="15" fill="${INK}"/>
  </g>
  ${frames}`, ' role="img" aria-label="Nischay. A student explains the Two Sum approach out loud in Hinglish, then Tamil and English, then Bengali and English. Each time the same pseudocode appears in the code editor, and the Nischay dial turns to that language. From I think to I’m sure. Think in your language. Interview in English."');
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

// GitHub swaps light and dark images with <picture>, so the step cards come in both palettes.
const LIGHT = { tile: "#f6f5f1", card: "#ffffff", line: "#e3e1da", ink: "#1d1d1b", ink2: "#6b6a65", brand: "#d9480f", muted: "#8a8984" };
const DARK = { tile: "#1c1f24", card: "#262a30", line: "#3a3f47", ink: "#ecebe6", ink2: "#a3a29c", brand: "#ff7a3d", muted: "#8b929b" };

// Each card is drawn in a 280 x 150 box.
function cards(p) {
  const frame = `<rect x="10" y="10" width="260" height="130" rx="12" fill="${p.card}" stroke="${p.line}"/>`;
  const bars = [[118, 66, 18], [128, 56, 38], [138, 62, 26], [148, 50, 50], [158, 60, 30], [168, 68, 14], [178, 58, 34], [188, 64, 22]];
  return [
    `${frame}<g transform="translate(24 -8)"><circle cx="70" cy="75" r="30" fill="${p.brand}"/>
      <rect x="63" y="58" width="14" height="24" rx="7" fill="#fff"/><path d="M57 74a13 13 0 0 0 26 0M70 87v6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g fill="${p.brand}" opacity=".75">${bars.map(([x, y, h]) => `<rect x="${x}" y="${y}" width="5" height="${h}" rx="2.5"/>`).join("")}</g></g>
      <text x="140" y="126" font-size="11" fill="${p.ink2}" text-anchor="middle">Just talk</text>`,
    `${frame}<text x="28" y="36" font-size="12" font-weight="600" fill="${p.ink}">Maine yeh samjha</text>
      ${RESTATED.map((t, i) => `<text x="28" y="${56 + i * 15}" font-size="11" fill="${p.ink2}">${t}</text>`).join("")}
      <rect x="28" y="100" width="70" height="26" rx="13" fill="${p.brand}"/><text x="63" y="117" font-size="12" font-weight="700" fill="#fff" text-anchor="middle">Haan</text>
      <rect x="106" y="100" width="70" height="26" rx="13" fill="none" stroke="${p.line}"/><text x="141" y="117" font-size="12" fill="${p.ink}" text-anchor="middle">Nahi</text>`,
    `${frame}<path d="M10.5 22A11.5 11.5 0 0 1 22 10.5h236A11.5 11.5 0 0 1 269.5 22v12h-259z" fill="${p.tile}"/>
      <line x1="10.5" y1="34" x2="269.5" y2="34" stroke="${p.line}"/>
      <text x="24" y="26" font-size="10" fill="${p.ink2}" class="m">Python3 · Two Sum</text>
      <rect x="22" y="46" width="236" height="80" rx="4" fill="${p.brand}" fill-opacity=".1"/><rect x="22" y="46" width="2.5" height="80" fill="${p.brand}"/>
      ${["# 1. map = {} (number -&gt; index)", "# 2. for each x: need = target - x", "# 3. if need in map: return both", "# 4. else: map[x] = i"]
        .map((t, i) => `<text class="m" x="32" y="${63 + i * 18}" font-size="10" fill="${p.ink2}">${t}</text>`).join("")}`,
    `${frame}<text x="28" y="38" font-size="11" fill="${p.ink2}">Your score</text>
      <text x="28" y="88" font-size="38" font-weight="700" fill="${p.ink}">4<tspan font-size="18" fill="${p.ink2}">/5</tspan></text>
      <circle cx="108" cy="62" r="4" fill="#2da44e"/><text x="118" y="66" font-size="11" fill="${p.ink}">Clear one-pass idea</text>
      <circle cx="108" cy="84" r="4" fill="${p.brand}"/><text x="118" y="88" font-size="11" fill="${p.ink}">State the complexity</text>
      <rect x="28" y="110" width="224" height="6" rx="3" fill="${p.tile}"/><rect x="28" y="110" width="179" height="6" rx="3" fill="${p.brand}"/>`,
  ];
}

// 880 x 620: a 2 x 2 grid of tiles, card on top, numbered caption below.
function steps(p) {
  const tiles = cards(p).map((card, i) => {
    const x = (i % 2) * 450, y = Math.floor(i / 2) * 320;
    const caption = STEPS[i].map((line, l) => `<text x="${x + 38}" y="${y + 254 + l * 23}" font-size="15" fill="${p.ink}">${line.replace(/<b>(.*?)<\/b>/g, '<tspan font-weight="700">$1</tspan>')}</text>`).join("");
    return `<rect x="${x}" y="${y}" width="430" height="300" rx="14" fill="${p.tile}"/>
      <svg x="${x + 14}" y="${y + 14}" width="402" height="215.4" viewBox="0 0 280 150">${card}</svg>
      <text x="${x + 18}" y="${y + 254}" font-size="15" font-weight="600" fill="${p.muted}">${i + 1}</text>${caption}`;
  }).join("");
  return svg(880, 620, `<style>${inter400 + inter600 + inter700} text { font-family: ${STACK}; } .m { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }</style>${tiles}`,
    ` role="img" aria-label="${STEPS.map((s, i) => `${i + 1}. ${s.join(" ").replace(/<\/?b>/g, "")}`).join(" ")}"`);
}

// 880 x 24: one seat of the dial, then a dotted rule like a row of kolam dots. Orange reads on light and dark.
const divider = (g, script) => svg(880, 24, `<style>${script === undefined ? inter700 : scripts[script]} text { font-family: ${STACK}; }</style>
  <text x="0" y="18" font-size="16" font-weight="700" fill="${ORANGE}">${g}</text>
  <g fill="${ORANGE}" fill-opacity=".55">${Array.from({ length: 70 }, (_, i) => `<circle cx="${40 + i * 12}" cy="12" r="1.6"/>`).join("")}</g>`, ' aria-hidden="true"');

// The README's two calls to action. Filled orange and outlined white both read on GitHub's light and dark pages.
function button(label, primary) {
  const w = primary ? 180 : 172, fg = primary ? "#fff" : INK;
  const chrome = `<g transform="translate(16 12)" fill="none" stroke="${fg}" stroke-width="1.8"><circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="3.2" fill="${fg}"/><path d="M10 6.8h7.4M7.2 11.6 3.6 5.4M12.8 11.6 9.1 17.9"/></g>`;
  return svg(w, 44, `<style>${inter600}</style>
    <rect x=".5" y=".5" width="${w - 1}" height="43" rx="12" fill="${primary ? ORANGE : "#fff"}" stroke="${primary ? ORANGE : "#d1d9e0"}"/>
    ${primary ? chrome : ""}
    <text x="${primary ? 46 : w / 2}" y="27.5" font-family="Inter, sans-serif" font-size="15" font-weight="600" fill="${fg}"${primary ? "" : ' text-anchor="middle"'}>${label}</text>`,
    ` role="img" aria-label="${label}"`);
}

const icon = (size) => svg(size, size, micMark()).replace(`viewBox="0 0 ${size} ${size}"`, 'viewBox="0 0 128 128"');

await mkdir(at("extension/icons"), { recursive: true });
await mkdir(at(".github"), { recursive: true });
const bannerSvg = banner();
await writeFile(at(".github/banner.svg"), bannerSvg);
await writeFile(at("web/app/icon.svg"), svg(128, 128, micMark()) + "\n");
await writeFile(at(".github/steps-light.svg"), steps(LIGHT));
await writeFile(at(".github/steps-dark.svg"), steps(DARK));
for (const [name, g, script] of DIVIDERS) await writeFile(at(`.github/divider-${name}.svg`), divider(g, script));
await writeFile(at(".github/button-install.svg"), button(BUTTONS[0], true));
await writeFile(at(".github/button-demo.svg"), button(BUTTONS[1], false));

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
