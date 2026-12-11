// Nischay panel on LeetCode problem pages. Same coaching Session as the web app; this file only
// supplies the LeetCode-specific parts: reading the Problem, the editor bridge, and the API relay.
import { LANGUAGES, type Language, type Script } from "../../web/lib/languages";
import { actionsOf, bindSpaceKey, createSession, micLabel, stageOf, type Api, type Card, type Problem, type State } from "../../web/lib/session";
import { readerFor } from "./site";

declare const chrome: any;

type Reply = { ok: boolean; status: number; data?: any; audio?: string };
const send = (msg: object): Promise<Reply> => chrome.runtime.sendMessage(msg);

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

const api: Api = {
  // The worker forwards the reply's early spoken text as its own message while the call is in flight (#28)
  coach: (body, onSpeak) => {
    const early = (m: any) => m?.type === "coachSpeak" && onSpeak?.(m.text);
    chrome.runtime.onMessage.addListener(early);
    return (send({ type: "coach", body }) as Promise<Required<Reply>>).finally(() => chrome.runtime.onMessage.removeListener(early));
  },
  transcribe: async (audio, language, seconds, script) =>
    send({ type: "transcribe", audio: await toDataUrl(audio), language, seconds, script }) as Promise<Required<Reply>>,
  speak: async (text, language) => {
    const r = await send({ type: "speak", text, language });
    return r.ok && r.audio ? (await fetch(r.audio)).blob() : null;
  },
};

// Per site: the title is cheap and read on every page change; the statement is read only when needed.
const site = readerFor(window.location.hostname);

// Problem text is read when the student starts explaining, or when the title changes (page load / SPA navigation).
const readProblem = (): Problem => ({ title: site.title(), statement: site.statement() });

if (!document.getElementById("nischay-root")) {
// ---- panel (shadow DOM so LeetCode's CSS can't reach it)
const host = document.createElement("div");
host.id = "nischay-root";
document.documentElement.append(host);
const root = host.attachShadow({ mode: "open" });
// Graphite neutrals, one terracotta accent. Dark follows the OS, and LeetCode's own dark theme (html.dark).
const DARK =
  "--bg:#19191b;--raised:#232325;--line:rgba(237,237,237,.08);--line2:rgba(237,237,237,.16);--t1:#ededed;--t2:#a1a1a6;--t3:#85858b;--acc-text:#ee7a46;--prim:#ededed;--on-prim:#141415;--err:#3a1d1d;--shadow:0 16px 40px rgba(0,0,0,.5)";
root.innerHTML = `
<style>
  :host { all: initial; --bg:#fff; --raised:#f4f4f5; --line:rgba(23,23,23,.08); --line2:rgba(23,23,23,.16); --t1:#171717; --t2:#525252;
    --t3:#737373; --acc:#c2410c; --acc-text:#c2410c; --prim:#171717; --on-prim:#fff; --err:#fdecec;
    --shadow:0 12px 32px rgba(0,0,0,.12), 0 1px 2px rgba(0,0,0,.06); --ease:cubic-bezier(.22,1,.36,1); }
  @media (prefers-color-scheme: dark) { :host { ${DARK} } }
  :host-context(html.dark) { ${DARK} }
  .panel { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 360px; max-height: 72vh; box-sizing: border-box;
    display: flex; flex-direction: column; background: var(--bg); color: var(--t1); border: 1px solid var(--line); border-radius: 16px;
    box-shadow: var(--shadow); font: 14px/20px system-ui, -apple-system, "Segoe UI", sans-serif; overflow: hidden; }
  button, select { font: inherit; color: inherit; }
  button { cursor: pointer; }
  button:focus-visible, select:focus-visible, input:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
  svg { width: 16px; height: 16px; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  header { height: 48px; flex-shrink: 0; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 8px 0 16px;
    border-bottom: 1px solid var(--line); }
  header strong { font-size: 15px; font-weight: 500; }
  .chip { height: 28px; display: inline-flex; align-items: center; gap: 4px; padding-left: 8px; border: 1px solid var(--line);
    border-radius: 6px; background: var(--raised); color: var(--t2); font-size: 13px; }
  .mark { color: var(--acc-text); font-weight: 500; }
  .chip select { height: 100%; border: 0; background: transparent; padding: 0 4px; font-size: 13px; color: var(--t2); cursor: pointer; }
  .tools { margin-left: auto; display: flex; gap: 2px; color: var(--t3); }
  .icon { width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: 8px; background: transparent; padding: 0;
    transition: background-color .15s var(--ease), color .15s var(--ease); }
  .icon:hover, .icon[aria-expanded="true"] { background: var(--raised); color: var(--t1); }
  .settings { display: flex; align-items: center; gap: 16px; padding: 8px 16px; border-bottom: 1px solid var(--line); font-size: 13px; color: var(--t2); }
  [hidden] { display: none !important; }
  .settings select { height: 28px; border: 1px solid var(--line); border-radius: 6px; background: var(--raised); padding: 0 6px; font-size: 13px; }
  .stages { flex-shrink: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; list-style: none; margin: 0;
    padding: 12px 16px 8px; font-size: 12px; line-height: 16px; color: var(--t3); }
  .stages li { display: flex; flex-direction: column; gap: 6px; }
  .stages li::before { content: ""; height: 2px; border-radius: 1px; background: var(--line2); }
  .stages .past, .stages .now { color: var(--t2); }
  .stages .now { color: var(--t1); }
  .stages .past::before, .stages .now::before { background: var(--acc); }
  .stages span { display: flex; align-items: center; gap: 4px; }
  .stages .past span::before { content: ""; width: 12px; height: 12px; background: currentColor;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center / 12px no-repeat; }
  .feed { flex: 1; overflow-y: auto; padding: 8px 16px 16px; display: flex; flex-direction: column; gap: 16px; min-height: 120px; }
  .card { max-width: 92%; white-space: pre-wrap; display: flex; flex-direction: column; gap: 8px; }
  .card h3 { margin: 0; font-size: 13px; line-height: 20px; font-weight: 400; color: var(--t2); }
  .card p { margin: 0; }
  .nischay { align-self: flex-start; }
  .nischay:has(h3) { align-self: stretch; max-width: none; padding: 12px; border: 1px solid var(--line); border-radius: 12px; }
  .you { align-self: flex-end; max-width: 85%; flex-direction: row; align-items: flex-start; }
  .you > p, .you > .dots { padding: 8px 12px; border-radius: 12px 12px 4px 12px; background: var(--raised); }
  .you::after { content: attr(data-mark); flex-shrink: 0; width: 24px; height: 24px; box-sizing: border-box; display: grid; place-items: center;
    border: 1px solid var(--line); border-radius: 6px; font-size: 12px; font-weight: 500; color: var(--acc-text); }
  .error { align-self: stretch; max-width: none; padding: 8px 12px; border-radius: 8px; background: var(--err); }
  .steps { margin: 0; padding: 8px 12px; list-style: none; counter-reset: step; border-radius: 6px; background: var(--raised);
    font: 12px/20px ui-monospace, SFMono-Regular, Menlo, monospace; white-space: normal; }
  .steps li { display: flex; gap: 12px; counter-increment: step; }
  .steps li::before { content: counter(step); color: var(--t3); font-variant-numeric: tabular-nums; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .dots { display: inline-flex; gap: 4px; align-items: center; height: 20px; }
  .dots i { width: 6px; height: 6px; border-radius: 3px; background: var(--t3); opacity: .4; animation: dot 1.2s infinite var(--ease); }
  .dots i:nth-child(2) { animation-delay: .2s; }
  .dots i:nth-child(3) { animation-delay: .4s; }
  @keyframes dot { 30% { opacity: 1; } }
  .speak { align-self: flex-start; height: 28px; display: inline-flex; align-items: center; gap: 6px; padding: 0 8px; border-radius: 6px;
    border: 1px solid var(--line); background: transparent; color: var(--t2); font-size: 13px; white-space: nowrap; }
  .speak svg { width: 14px; height: 14px; }
  .speak:disabled { opacity: .6; cursor: wait; }
  .actions { display: flex; gap: 8px; padding: 0 16px 12px; }
  .actions:empty { display: none; }
  .actions button { flex: 1; height: 36px; border-radius: 8px; border: 1px solid var(--line2); background: transparent; color: var(--t1); }
  .actions button:first-child { border-color: var(--prim); background: var(--prim); color: var(--on-prim); font-weight: 500; }
  .bar { flex-shrink: 0; display: flex; align-items: center; gap: 12px; padding: 12px 16px 16px; border-top: 1px solid var(--line); }
  .switch { flex-shrink: 0; display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--t2); cursor: pointer; }
  .switch input { appearance: none; position: relative; flex-shrink: 0; width: 28px; height: 16px; margin: 0; border-radius: 8px; background: var(--t3);
    cursor: pointer; transition: background-color .15s var(--ease); }
  .switch input::before { content: ""; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 6px; background: #fff;
    transition: transform .15s var(--ease); }
  .switch input:checked { background: var(--acc); }
  .switch input:checked::before { transform: translateX(12px); }
  .mic { flex: 1; min-width: 0; height: 48px; display: flex; align-items: center; gap: 12px; padding: 0 16px; border: 0; border-radius: 10px;
    background: var(--acc); color: #fff; font-size: 15px; font-weight: 500; user-select: none; touch-action: none;
    transition: background-color .15s var(--ease), transform .12s var(--ease); }
  .mic:active { transform: scale(.98); }
  .mic.on { background: #a8380a; }
  .mic.speaking { background: var(--raised); color: var(--t1); }
  .mic:disabled { opacity: .6; cursor: wait; }
  .mic kbd { margin-left: auto; height: 22px; display: inline-flex; align-items: center; padding: 0 6px; border-radius: 4px;
    border: 1px solid currentColor; border-bottom-width: 2px; opacity: .7; font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; }
  .wave { display: flex; align-items: center; gap: 3px; height: 18px; }
  .wave i { width: 3px; height: 100%; border-radius: 2px; background: currentColor; animation: wave .9s infinite var(--ease); }
  .wave i:nth-child(2) { animation-delay: .15s; } .wave i:nth-child(3) { animation-delay: .3s; }
  .wave i:nth-child(4) { animation-delay: .45s; } .wave i:nth-child(5) { animation-delay: .6s; }
  @keyframes wave { 0%, 100% { transform: scaleY(.3); } 50% { transform: scaleY(1); } }
  @media (prefers-reduced-motion: reduce) { .dots i, .wave i { animation: none; opacity: .7; } }
  header { cursor: grab; user-select: none; touch-action: none; }
  .panel.dock { inset: 0 0 0 auto; max-height: none; border-width: 0 0 0 1px; border-radius: 0; box-shadow: none; }
  .dock header { cursor: default; }
  .dock #dock, .dock #min, .panel:not(.dock) #float, .panel:not(.dock) .grip { display: none; }
  .grip { position: absolute; left: 0; top: 0; bottom: 0; width: 8px; z-index: 1; cursor: col-resize; touch-action: none;
    display: flex; align-items: center; justify-content: center; }
  .grip::before { content: ""; width: 4px; height: 32px; border-radius: 2px; background: var(--line2); }
  .grip:focus-visible { outline: 2px solid var(--acc); outline-offset: -2px; }
  .pill { position: fixed; right: 24px; bottom: 24px; z-index: 2147483647; height: 44px; display: flex; align-items: center; gap: 10px;
    padding: 0 16px 0 8px; border: 1px solid var(--line); border-radius: 22px; background: var(--bg); color: var(--t1);
    box-shadow: var(--shadow); font: 500 14px/20px system-ui, -apple-system, "Segoe UI", sans-serif; }
  .pill > span:first-child { width: 28px; height: 28px; border-radius: 14px; display: grid; place-items: center; background: var(--acc); color: #fff; }
  .pill .mark { font-weight: 400; color: var(--t3); }
</style>
<section class="panel" aria-label="Nischay voice coach">
  <div class="grip" role="separator" aria-orientation="vertical" aria-label="Resize panel" aria-valuemin="320" aria-valuemax="720" tabindex="0"></div>
  <header><strong>Nischay</strong>
    <label class="chip"><span class="mark" aria-hidden="true"></span><select id="language" aria-label="Language"></select></label>
    <span class="tools">
      <button class="icon" id="settings" aria-label="Settings" aria-expanded="false" aria-controls="settings-row"><svg viewBox="0 0 24 24"><path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg></button>
      <button class="icon" id="restart"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg></button>
      <button class="icon" id="dock" aria-label="Dock as side panel"><svg viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/></svg></button>
      <button class="icon" id="min" aria-label="Minimise"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>
      <button class="icon" id="float" aria-label="Float as card"><svg viewBox="0 0 24 24"><path d="M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4"/><rect width="10" height="7" x="12" y="13" rx="2"/></svg></button>
      <button class="icon" id="close" aria-label="Close" title="Close (the Nischay toolbar button brings it back)"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    </span></header>
  <div class="settings" id="settings-row" hidden><label class="switch" id="script-field"><span></span><select id="script"></select></label><label class="switch"><span id="hands-free-label"></span><input type="checkbox" role="switch" id="hands-free"></label></div>
  <ol class="stages"></ol>
  <div class="feed" aria-live="polite"></div>
  <p class="sr-only" role="status"></p>
  <div class="actions"></div>
  <div class="bar"><button class="mic" aria-pressed="false"></button></div>
</section>
<button class="pill" aria-label="Open Nischay" hidden><span><svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg></span>Nischay<span class="mark" aria-hidden="true"></span></button>`;

const $ = <T extends Element>(sel: string) => root.querySelector(sel) as T;
const panel = $<HTMLElement>(".panel");
const feed = $<HTMLElement>(".feed");
const status = $<HTMLElement>("[role=status]"); // always mounted, so screen readers announce its text changing
const actions = $<HTMLElement>(".actions");
const mic = $<HTMLButtonElement>(".mic");

// Static icon markup only, never page or coach text
const svg = (paths: string) => {
  const t = document.createElement("template");
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  return t.content.firstChild as SVGElement;
};
const MIC_ICON = '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>';
const PAUSE_ICON = '<path d="M9 5v14M15 5v14"/>';
const VOLUME_ICON ='<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>';

const languageSelect = $<HTMLSelectElement>("#language");
languageSelect.append(
  ...Object.entries(LANGUAGES).map(([k, l]) => Object.assign(document.createElement("option"), { value: k, textContent: l.label })),
);
languageSelect.onchange = () => session.setLanguage(languageSelect.value as Language);
const scriptSelect = $<HTMLSelectElement>("#script");
scriptSelect.append(...(["native", "roman"] as const).map((value) => Object.assign(document.createElement("option"), { value })));
scriptSelect.onchange = () => session.setScript(scriptSelect.value as Script);
const handsFree = $<HTMLInputElement>("#hands-free");
handsFree.onchange = () => session.setHandsFree(handsFree.checked);
const settingsButton = $<HTMLButtonElement>("#settings");
settingsButton.onclick = () => {
  const row = $<HTMLElement>("#settings-row");
  row.hidden = !row.hidden;
  settingsButton.setAttribute("aria-expanded", String(!row.hidden));
};

function cardEl(c: Card, s: State) {
  const el = document.createElement("div");
  el.className = `card ${c.who}`;
  if (c.who === "you") el.dataset.mark = LANGUAGES[s.language].mark; // drawn by CSS, so it stays out of the card's text
  if (c.title) el.append(Object.assign(document.createElement("h3"), { textContent: c.title }));
  el.append(Object.assign(document.createElement("p"), { textContent: c.text }));
  if (c.steps?.length) {
    const ol = Object.assign(document.createElement("ol"), { className: "steps" });
    ol.append(...c.steps.map((step) => Object.assign(document.createElement("li"), { textContent: step })));
    el.append(ol);
  }
  if (c.extra) el.append(Object.assign(document.createElement("p"), { textContent: c.extra.text }), listen(c.extra.text, s, true));
  return el;
}

function listen(text: string, s: State, english?: boolean) {
  const loading = s.voiceLoading === text;
  const b = button(loading ? s.ui.voiceLoading : s.ui.listen, () => session.say(text, english));
  b.className = "speak";
  b.prepend(svg(VOLUME_ICON));
  b.disabled = loading;
  return b;
}

// WhatsApp-style dots instead of live text, which rewrites itself (#40). Visual only: the status line announces it.
function typingEl(who: Card["who"], s: State) {
  const el = Object.assign(document.createElement("div"), { className: `card ${who} typing` });
  el.setAttribute("aria-hidden", "true");
  if (who === "you") el.dataset.mark = LANGUAGES[s.language].mark;
  const dots = Object.assign(document.createElement("span"), { className: "dots" });
  dots.append(...[0, 1, 2].map(() => document.createElement("i")));
  el.append(dots);
  return el;
}

function button(label: string, onClick: () => void) {
  return Object.assign(document.createElement("button"), { textContent: label, onclick: onClick });
}

function render(s: State) {
  const at = stageOf(s.phase);
  $<HTMLElement>(".stages").replaceChildren(
    ...s.ui.stages.map((label, i) => {
      const li = Object.assign(document.createElement("li"), { className: i < at ? "past" : i === at ? "now" : "" });
      li.append(Object.assign(document.createElement("span"), { textContent: label }));
      if (i === at) li.setAttribute("aria-current", "step");
      return li;
    }),
  );
  feed.replaceChildren(
    ...s.cards.map((c) => cardEl(c, s)),
    ...(s.talking ? [typingEl("you", s)] : []),
    ...(s.busy ? [typingEl("nischay", s)] : []),
  );
  status.textContent = s.listening ? s.ui.listening : s.busy ? s.ui.thinking : "";
  actions.replaceChildren(...actionsOf(s).map((a) => button(a.label, () => session[a.run]())));
  feed.scrollTop = feed.scrollHeight; // after the actions render: they shrink the feed
  languageSelect.value = s.language;
  for (const m of root.querySelectorAll(".mark")) m.textContent = LANGUAGES[s.language].mark; // header chip and pill
  $<HTMLElement>("#script-field").hidden = s.language === "english"; // English has no Script choice
  $<HTMLElement>("#script-field > span").textContent = s.ui.script;
  scriptSelect.setAttribute("aria-label", s.ui.script);
  for (const o of scriptSelect.options) o.textContent = s.ui[o.value as Script];
  scriptSelect.value = s.script;
  handsFree.checked = s.handsFree;
  $<HTMLElement>("#hands-free-label").textContent = s.ui.handsFree;
  $<HTMLButtonElement>("#restart").setAttribute("aria-label", s.ui.startOver);
  $<HTMLButtonElement>("#restart").title = s.ui.startOver;
  mic.classList.toggle("on", s.listening);
  mic.classList.toggle("speaking", s.speaking && !s.listening);
  mic.setAttribute("aria-pressed", String(s.handsFree ? s.active : s.listening));
  mic.disabled = s.busy && !s.active; // running Hands-free: a press while thinking pauses it
  const wave = Object.assign(document.createElement("span"), { className: "wave" });
  wave.setAttribute("aria-hidden", "true");
  wave.append(...[0, 1, 2, 3, 4].map(() => document.createElement("i")));
  mic.replaceChildren(
    s.handsFree && s.active ? svg(PAUSE_ICON) : s.listening || s.speaking ? wave : svg(MIC_ICON),
    Object.assign(document.createElement("span"), { textContent: micLabel(s) }),
    Object.assign(document.createElement("kbd"), { textContent: "Space" }),
  );
}

const session = createSession({
  api,
  problem: readProblem,
  writePseudocode: (steps, title) => window.postMessage({ nischay: "pseudocode", steps, title }, "*"),
  onChange: render,
});

window.addEventListener("message", (e) => {
  if (e.source === window && e.data?.nischay === "pseudocode-failed")
    session.note({ who: "error", text: session.state.ui.editorMissing });
});

const IGNORE_MUTATION = "#nischay-root, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor";
const isPageMutation = (m: MutationRecord) => {
  const el = m.target instanceof Element ? m.target : m.target.parentElement;
  return !el?.closest(IGNORE_MUTATION);
};

let lastTitle = "";
const checkProblem = () => {
  const title = site.title(); // cheap: runs on every DOM change, including each editor keystroke
  if (title && title !== lastTitle) {
    lastTitle = title;
    session.updateProblem(readProblem());
  }
};
checkProblem();
const observer = new MutationObserver((mutations) => {
  if (!mutations.some(isPageMutation)) return;
  checkProblem();
  if (layout.mode === "dock" && !layout.closed) scheduleReclamp();
});
observer.observe(document.body || document.documentElement, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["class", "style", "hidden"],
});
const withoutObserving = <T>(fn: () => T): T => {
  // Flush pending page mutations first so checkProblem doesn't drop a title change, then discard our own style writes.
  if (observer.takeRecords().some(isPageMutation)) checkProblem();
  try {
    return fn();
  } finally {
    observer.takeRecords();
  }
};

const stop = () => session.micUp();
mic.addEventListener("pointerdown", () => session.micDown());
mic.addEventListener("pointerup", stop);
mic.addEventListener("pointerleave", stop);
mic.addEventListener("pointercancel", stop);
mic.addEventListener("contextmenu", (e) => e.preventDefault());
$<HTMLButtonElement>("#restart").onclick = session.restart;

// ---- layout (#51, #68): defaults to a docked non-overlapping right partition; can switch to a floating card or pill.
// Saved in the page's localStorage, like the session's settings.
// closed: nothing on the page, not even the pill, until the toolbar button; the mode is kept for then.
type Layout = { mode: "float" | "dock" | "min"; closed?: boolean; x?: number; y?: number; w: number };
const LAYOUT = "nischay.layout";
const layout: Layout = { mode: "dock", w: 400 };
try {
  const saved = JSON.parse(localStorage.getItem(LAYOUT) || "{}"); // the page owns this storage: check every field
  if (["float", "dock", "min"].includes(saved.mode)) layout.mode = saved.mode;
  layout.closed = saved.closed === true;
  for (const k of ["x", "y", "w"] as const) if (Number.isFinite(saved[k])) layout[k] = saved[k];
} catch {} // a bad value just means the default layout
const save = () => {
  try {
    localStorage.setItem(LAYOUT, JSON.stringify(layout));
  } catch {} // private window etc.: the layout just isn't remembered
};
const docEl = document.documentElement;
const origHtml = {
  width: docEl.style.width,
  maxWidth: docEl.style.maxWidth,
  minWidth: docEl.style.minWidth,
  overflowX: docEl.style.overflowX,
};
const origBody = document.body
  ? { width: document.body.style.width, maxWidth: document.body.style.maxWidth, minWidth: document.body.style.minWidth }
  : null;
const INLINE_PROPS = ["max-width", "right", "min-width"] as const;
type Inline = Record<(typeof INLINE_PROPS)[number], [string, string]>;
const clamped = new Map<HTMLElement, { was: Inline; set: Inline }>();
const SKIP_CLAMP = "#nischay-root, pre, code, table, svg, .view-lines, .lines-content, .ace_content, .CodeMirror-code, .cm-content";
const setImportant = (el: HTMLElement, prop: string, val: string) => el.style.setProperty(prop, val, "important");
const snapshotInline = (el: HTMLElement): Inline =>
  Object.fromEntries(INLINE_PROPS.map((p) => [p, [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]])) as Inline;
const restoreClamped = () => {
  for (const [el, { was, set }] of clamped) {
    // only undo what we wrote: the page may have set its own value since
    for (const p of INLINE_PROPS) {
      if ((set[p][0] !== was[p][0] || set[p][1] !== was[p][1]) && el.style.getPropertyValue(p) === set[p][0]) {
        el.style.setProperty(p, was[p][0], was[p][1]);
      }
    }
  }
  clamped.clear();
};
const clampPartition = (dockW: number) =>
  withoutObserving(() => {
    restoreClamped();
    const vw = window.innerWidth;
    const avail = Math.max(0, vw - dockW);
    setImportant(docEl, "width", `calc(100% - ${dockW}px)`);
    setImportant(docEl, "max-width", `calc(100% - ${dockW}px)`);
    setImportant(docEl, "min-width", "0");
    setImportant(docEl, "overflow-x", "clip");
    if (document.body) {
      setImportant(document.body, "width", "100%");
      setImportant(document.body, "max-width", "100%");
      setImportant(document.body, "min-width", "0");
    }
    if (!document.body) return avail;

    // Constrain 100vw and position:fixed page shells into the left partition.
    // Multiple top-down passes (reads batched before writes in each pass) ensure outer shells shrink
    // before measuring inner flex/split panes (#ed), and detect over-constrained fixed elements (#left-fixed).
    const triedRight = new Map<HTMLElement, { prevRightRect: number; origLeft: number; origRightCss: number }>();
    const done = new Set<HTMLElement>();

    for (let pass = 0; pass < 8; pass++) {
      type Task = { el: HTMLElement; kind: "shiftRight" | "clampMax" | "revertRight"; left: number; rightCss: number };
      const todo: Task[] = [];
      const passRoots = new Set<HTMLElement>();
      const hasQueuedAncestor = (el: HTMLElement) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (passRoots.has(p)) return true;
        }
        return false;
      };

      for (const node of document.body.querySelectorAll("*")) {
        const el = node as HTMLElement;
        if (!el.style || done.has(el) || el.closest(SKIP_CLAMP) || hasQueuedAncestor(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;

        const prior = triedRight.get(el);
        if (prior) {
          done.add(el);
          if (r.right <= avail + 1) {
            // Right-anchored element wider than avail shifted off the left edge: cap width to keep it inside [0..avail].
            if (prior.origLeft >= 0 && r.left < 0) {
              passRoots.add(el);
              todo.push({ el, kind: "clampMax", left: 0, rightCss: Math.max(0, prior.origRightCss) });
            }
            continue;
          }
          passRoots.add(el);
          if (r.left >= avail) {
            // Fixed element pinned off-screen via `left` + `width`: restore `right` and leave it un-squeezed.
            todo.push({ el, kind: "revertRight", left: r.left, rightCss: 0 });
          } else if (Math.abs(r.right - prior.prevRightRect) < 0.5) {
            // `left` + `width` over-constrained `right` so shifting `right` had no effect: revert `right` and clamp width.
            todo.push({ el, kind: "revertRight", left: r.left, rightCss: 0 });
            todo.push({ el, kind: "clampMax", left: r.left, rightCss: 0 });
          } else {
            todo.push({ el, kind: "clampMax", left: r.left, rightCss: Math.max(0, prior.origRightCss) });
          }
          continue;
        }

        if (r.right <= avail + 1) continue;
        const cs = getComputedStyle(el);
        const fixed = cs.position === "fixed";
        // Non-fixed left >= avail: parked off-screen (drawer, menu); squeezing it would leave it empty when it slides in.
        if (!fixed && (r.left >= avail || cs.overflowX === "auto" || cs.overflowX === "scroll")) continue;
        // Fixed elements parked completely past the viewport right edge stay untouched until visible.
        if (fixed && r.left >= vw) continue;

        passRoots.add(el);
        const rightCss = cs.right === "auto" ? NaN : parseFloat(cs.right);
        if (fixed && !isNaN(rightCss)) {
          triedRight.set(el, { prevRightRect: r.right, origLeft: r.left, origRightCss: rightCss });
          todo.push({ el, kind: "shiftRight", left: r.left, rightCss });
        } else {
          done.add(el);
          todo.push({ el, kind: "clampMax", left: r.left, rightCss: 0 });
        }
      }

      if (!todo.length) break;
      for (const { el, kind, left, rightCss } of todo) {
        const was = clamped.get(el)?.was ?? snapshotInline(el);
        if (kind === "shiftRight") {
          setImportant(el, "right", `${Math.max(0, rightCss) + dockW}px`);
        } else if (kind === "revertRight") {
          el.style.setProperty("right", was.right[0], was.right[1]);
        } else {
          setImportant(el, "max-width", `${Math.max(0, avail - Math.max(0, left) - rightCss)}px`);
          setImportant(el, "min-width", "0");
        }
        clamped.set(el, { was, set: snapshotInline(el) });
      }
    }
    return avail;
  });
const restorePartition = () =>
  withoutObserving(() => {
    restoreClamped();
    docEl.style.width = origHtml.width;
    docEl.style.maxWidth = origHtml.maxWidth;
    docEl.style.minWidth = origHtml.minWidth;
    docEl.style.overflowX = origHtml.overflowX;
    if (document.body && origBody) {
      document.body.style.width = origBody.width;
      document.body.style.maxWidth = origBody.maxWidth;
      document.body.style.minWidth = origBody.minWidth;
    }
  });
let reclampTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleReclamp() {
  // throttled, not debounced: a page that changes its DOM every <200 ms would otherwise never be re-clamped
  if (reclampTimer) return;
  reclampTimer = setTimeout(() => {
    reclampTimer = undefined;
    if (layout.mode === "dock" && !layout.closed) clampPartition(dockWidth());
  }, 200);
}
let lastPartitionKey = "";
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const MIN_DOCK = 320;
const MAX_DOCK = 720;
const dockBounds = () => {
  // On narrow viewports, leave at least 40% of the viewport for the page so documentElement never collapses to 0.
  const max = Math.max(1, Math.min(MAX_DOCK, Math.floor(window.innerWidth * 0.6)));
  return { min: Math.min(MIN_DOCK, max), max };
};
const dockWidth = () => {
  const { min, max } = dockBounds();
  return clamp(layout.w, min, max);
};
const pill = $<HTMLButtonElement>(".pill");
const grip = $<HTMLElement>(".grip");

function applyLayout() {
  const dock = layout.mode === "dock" && !layout.closed;
  panel.hidden = layout.mode === "min" || !!layout.closed;
  pill.hidden = layout.mode !== "min" || !!layout.closed;
  panel.classList.toggle("dock", dock);
  layout.w = clamp(layout.w, MIN_DOCK, MAX_DOCK);
  const { min, max } = dockBounds();
  const dockW = clamp(layout.w, min, max);
  grip.setAttribute("aria-valuemin", String(min));
  grip.setAttribute("aria-valuemax", String(max));
  grip.setAttribute("aria-valuenow", String(dockW));
  panel.style.width = dock ? `${dockW}px` : "";
  const avail = dock ? clampPartition(dockW) : (restorePartition(), window.innerWidth);
  const partitionKey = dock ? `dock:${avail}` : "free";
  if (partitionKey !== lastPartitionKey && (dock || lastPartitionKey)) window.dispatchEvent(new Event("resize"));
  lastPartitionKey = partitionKey;
  panel.style.inset = "";
  if (layout.mode === "float" && !layout.closed && layout.x != null && layout.y != null) {
    const r = panel.getBoundingClientRect();
    layout.x = clamp(layout.x, 0, document.documentElement.clientWidth - r.width);
    layout.y = clamp(layout.y, 0, window.innerHeight - r.height);
    panel.style.inset = `${layout.y}px auto auto ${layout.x}px`;
  }
}

const setMode = (mode: Layout["mode"]) => {
  layout.mode = mode;
  if (mode === "min") session.pause(); // minimised: no Hands-free mic in the background
  applyLayout();
  save();
  // keep keyboard focus with the control that brings the panel back
  (mode === "min" ? pill : $<HTMLButtonElement>(mode === "dock" ? "#float" : "#dock")).focus();
};
$<HTMLButtonElement>("#dock").onclick = () => setMode("dock");
$<HTMLButtonElement>("#float").onclick = () => setMode("float");
$<HTMLButtonElement>("#min").onclick = () => setMode("min");
pill.onclick = () => setMode("float");
// Close: the panel and its pill go; the toolbar button (background.ts) toggles it back, as it was.
const setClosed = (closed: boolean) => {
  layout.closed = closed;
  if (closed) session.pause(); // no Hands-free mic behind a closed panel
  applyLayout();
  save();
  if (!closed) (layout.mode === "min" ? pill : mic).focus();
};
$<HTMLButtonElement>("#close").onclick = () => setClosed(true);
chrome.runtime.onMessage.addListener((m: any) => {
  if (m?.type === "toggle") setClosed(!layout.closed);
  if (m?.type === "open") setClosed(false);
});

// Pointer drags, captured so a fast move can't leave the element behind
function drag(el: HTMLElement, canStart: (e: PointerEvent) => boolean, move: (e: PointerEvent) => void) {
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !canStart(e)) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (m) => {
      move(m);
      applyLayout();
    };
    el.onpointerup = el.onpointercancel = () => {
      el.onpointermove = null;
      save();
    };
  });
}
let grab = { x: 0, y: 0 };
drag(
  $<HTMLElement>("header"),
  (e) => {
    if (layout.mode !== "float" || (e.target as Element).closest("button, select, label")) return false;
    const r = panel.getBoundingClientRect();
    grab = { x: e.clientX - r.left, y: e.clientY - r.top };
    return true;
  },
  (m) => ((layout.x = m.clientX - grab.x), (layout.y = m.clientY - grab.y)),
);
drag(grip, () => true, (m) => {
  const { min, max } = dockBounds();
  layout.w = clamp(window.innerWidth - m.clientX, min, max);
});
grip.onkeydown = (e) => {
  const step = ({ ArrowLeft: 16, ArrowRight: -16 } as Record<string, number>)[e.key];
  if (!step) return;
  e.preventDefault();
  const { min, max } = dockBounds();
  layout.w = clamp(dockWidth() + step, min, max);
  applyLayout();
  save();
};
window.addEventListener("resize", (e) => {
  if (e.isTrusted) applyLayout(); // keeps the card on screen and updates partition width; ignores our own resize ping
});
applyLayout();
bindSpaceKey(session);
render(session.state);
send({ type: "ready" }).catch(() => {});
}
