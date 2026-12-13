// Nischay panel on LeetCode problem pages. Same coaching Session as the web app; this file only
// supplies the LeetCode-specific parts: reading the Problem, the editor bridge, and the API relay.
import { LANGUAGES, type Language, type Script } from "../../web/lib/languages";
import { actionsOf, bindSpaceKey, createSession, micLabel, stageOf, type Api, type Card, type Problem, type State } from "../../web/lib/session";
import { readerFor } from "./site";

declare const chrome: any;
declare const API_BASE: string; // set at build time (build:extension --define)

type Reply = { ok: boolean; status: number; data?: any; audio?: string };
let askForCode = () => {}; // set once the panel exists
// Any 401 means the saved Access Code was changed or revoked (ADR 0016): ask for a new one
const send = (msg: object): Promise<Reply> =>
  chrome.runtime.sendMessage(msg).then((r: Reply) => (r?.status === 401 && (msg as { type?: string }).type !== "setCode" && askForCode(), r));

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
  transcribe: async (audio, language, seconds, script, problemKey) =>
    send({ type: "transcribe", audio: await toDataUrl(audio), language, seconds, script, problemKey }) as Promise<Required<Reply>>,
  speak: async (text, language, problemKey) => {
    const r = await send({ type: "speak", text, language, problemKey });
    return r.ok && r.audio ? (await fetch(r.audio)).blob() : null;
  },
  loadSession: async (problemKey) => {
    const r = await send({ type: "loadSession", problemKey });
    return { ok: Boolean(r?.ok), status: r?.status ?? 0, session: r?.data ?? null };
  },
  saveSession: async (problemKey, session) => {
    const r = await send({ type: "saveSession", problemKey, session });
    return { ok: Boolean(r?.ok), status: r?.status ?? 0 };
  },
  deleteSession: async (problemKey) => {
    const r = await send({ type: "deleteSession", problemKey });
    return { ok: Boolean(r?.ok), status: r?.status ?? 0 };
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
  .approaches { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; white-space: normal; }
  .approach { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 8px; background: var(--raised); border: 1px solid var(--line); }
  .approach-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
  .approach-name { font-size: 13px; font-weight: 600; color: var(--t1); }
  .approach-badges { display: inline-flex; flex-wrap: wrap; gap: 4px; }
  .badge { padding: 2px 6px; border-radius: 4px; border: 1px solid var(--line); background: var(--bg); color: var(--t2);
    font: 11px/16px ui-monospace, SFMono-Regular, Menlo, monospace; }
  .approach-intuition, .approach-tradeoff { margin: 0; font-size: 13px; line-height: 18px; color: var(--t2); }
  .approach-tradeoff { color: var(--t3); font-size: 12px; }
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
  .pause { flex-shrink: 0; width: 48px; height: 48px; display: grid; place-items: center; border: 1px solid var(--line2); border-radius: 10px;
    background: transparent; color: var(--t1); }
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
  .locked :is(.stages, .feed, .actions, .bar) { display: none; }
  .gate { display: flex; flex-direction: column; gap: 8px; padding: 16px; }
  .gate label { font-weight: 500; }
  .gate p { margin: 0; color: var(--t2); }
  .gate span { display: flex; gap: 8px; }
  .gate input { flex: 1; min-width: 0; height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid var(--line2); border-radius: 8px;
    background: var(--raised); color: var(--t1); font: 13px ui-monospace, SFMono-Regular, Menlo, monospace; }
  .gate button { height: 36px; padding: 0 16px; border: 0; border-radius: 8px; background: var(--prim); color: var(--on-prim); font-weight: 500; }
  .gate button:disabled { opacity: .6; cursor: wait; }
  .gate .cancel { border: 1px solid var(--line2); background: transparent; color: var(--t1); font-weight: 400; }
  .gate .gate-error { padding: 8px 12px; border-radius: 8px; background: var(--err); color: var(--t1); }
  .link { margin-left: auto; border: 0; background: none; padding: 0; color: var(--t2); font-size: 13px; text-decoration: underline; }
  .link + .link { margin-left: 0; }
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
  <div class="settings" id="settings-row" hidden><label class="switch" id="script-field"><span></span><select id="script"></select></label><label class="switch"><span id="hands-free-label"></span><input type="checkbox" role="switch" id="hands-free"></label><a class="link" href="${API_BASE}/interview" target="_blank" rel="noreferrer">Project interview</a><button type="button" class="link" id="change-code">Change Access Code</button></div>
  <form class="gate" hidden><label for="code">Access Code</label><p>Enter the Access Code you were given to start practising.</p>
    <span><input id="code" autocomplete="off" spellcheck="false"><button>Save</button><button type="button" class="cancel" hidden>Cancel</button></span>
    <p class="gate-error" role="alert" hidden></p></form>
  <ol class="stages"></ol>
  <div class="feed" aria-live="polite"></div>
  <p class="sr-only" role="status"></p>
  <div class="actions"></div>
  <div class="bar"><button class="mic" aria-pressed="false"></button><button class="pause" hidden><svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg></button></div>
</section>
<button class="pill" aria-label="Open Nischay" hidden><span><svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg></span>Nischay<span class="mark" aria-hidden="true"></span></button>`;

const $ = <T extends Element>(sel: string) => root.querySelector(sel) as T;
const panel = $<HTMLElement>(".panel");
const feed = $<HTMLElement>(".feed");
const status = $<HTMLElement>("[role=status]"); // always mounted, so screen readers announce its text changing
const actions = $<HTMLElement>(".actions");
const mic = $<HTMLButtonElement>(".mic");
const pauseBtn = $<HTMLButtonElement>(".pause");

// Static icon markup only, never page or coach text
const svg = (paths: string) => {
  const t = document.createElement("template");
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  return t.content.firstChild as SVGElement;
};
const MIC_ICON = '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>';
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
  if (c.text) el.append(Object.assign(document.createElement("p"), { textContent: c.text }));
  if (c.steps?.length) {
    const ol = Object.assign(document.createElement("ol"), { className: "steps" });
    ol.append(...c.steps.map((step) => Object.assign(document.createElement("li"), { textContent: step })));
    el.append(ol);
  }
  if (c.approaches?.length) {
    const ul = Object.assign(document.createElement("ul"), { className: "approaches" });
    c.approaches.forEach((a, i) => {
      const li = Object.assign(document.createElement("li"), { className: "approach" });
      const head = Object.assign(document.createElement("div"), { className: "approach-head" });
      head.append(Object.assign(document.createElement("strong"), { className: "approach-name", textContent: `${i + 1}. ${a.name}` }));
      const badges = Object.assign(document.createElement("span"), { className: "approach-badges" });
      badges.append(
        Object.assign(document.createElement("span"), { className: "badge", textContent: `Time: ${a.timeComplexity}` }),
        Object.assign(document.createElement("span"), { className: "badge", textContent: `Space: ${a.spaceComplexity}` }),
      );
      head.append(badges);
      li.append(
        head,
        Object.assign(document.createElement("p"), { className: "approach-intuition", textContent: a.intuition }),
        Object.assign(document.createElement("p"), { className: "approach-tradeoff", textContent: a.tradeoff }),
      );
      ul.append(li);
    });
    el.append(ul);
  }
  if (c.speakable && (c.say ?? c.text).trim()) el.append(listen(c.say ?? c.text, s, c.english));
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
  mic.setAttribute("aria-pressed", String(s.listening));
  mic.disabled = s.busy && !(s.handsFree && s.speaking); // Hands-free: a press while the reply's voice plays interrupts it
  pauseBtn.hidden = !(s.handsFree && s.active);
  pauseBtn.setAttribute("aria-label", s.ui.pause);
  pauseBtn.title = s.ui.pause;
  const wave = Object.assign(document.createElement("span"), { className: "wave" });
  wave.setAttribute("aria-hidden", "true");
  wave.append(...[0, 1, 2, 3, 4].map(() => document.createElement("i")));
  mic.replaceChildren(
    s.listening || s.speaking ? wave : svg(MIC_ICON),
    Object.assign(document.createElement("span"), { textContent: micLabel(s) }),
    Object.assign(document.createElement("kbd"), { textContent: "Space" }),
  );
}

let readSeq = 0;
const readCodeFromPage = (): Promise<{ code: string; lang: string }> =>
  new Promise((resolve) => {
    const id = `rc_${++readSeq}`;
    const done = (val: { code: string; lang: string }) => {
      clearTimeout(timer);
      window.removeEventListener("message", onMsg);
      resolve(val);
    };
    const timer = setTimeout(() => done({ code: "", lang: "" }), 500);
    const onMsg = (e: MessageEvent) => {
      if (e.source === window && e.data?.nischay === "code-read" && e.data?.id === id) {
        done({
          code: typeof e.data.code === "string" ? e.data.code : "",
          lang: typeof e.data.lang === "string" ? e.data.lang : "",
        });
      }
    };
    window.addEventListener("message", onMsg);
    window.postMessage({ nischay: "read-code", id }, "*");
  });

const readCodeContext = async () => {
  const [{ code }, st] = await Promise.all([readCodeFromPage(), Promise.resolve(site.status())]);
  return { code, error: st.error, accepted: st.accepted };
};

const session = createSession({
  api,
  problem: readProblem,
  writePseudocode: (steps, title, fromHydrate) => window.postMessage({ nischay: "pseudocode", steps, title, fromHydrate }, "*"),
  readCodeContext,
  insertCodeHint: (hint, targetLine) => window.postMessage({ nischay: "code-hint", hint, targetLine }, "*"),
  onChange: render,
  autoHydrate: false,
});

window.addEventListener("message", (e) => {
  if (e.source !== window || !e.data?.nischay) return;
  if (e.data.nischay === "pseudocode-failed" && !e.data?.fromHydrate)
    session.note({ who: "error", text: session.state.ui.editorMissing });
  if (e.data.nischay === "code-hint-failed")
    session.note({ who: "error", text: session.state.ui.codeHintFailed });
});

let lastTitle = "";
const checkProblem = () => {
  const title = site.title(); // cheap: runs on every DOM change, including each editor keystroke
  if (title && title !== lastTitle) {
    lastTitle = title;
    session.updateProblem(readProblem());
  }
};
checkProblem();
let outcomeTimer: ReturnType<typeof setTimeout> | undefined;
const scheduleOutcomeCheck = () => {
  if (outcomeTimer) clearTimeout(outcomeTimer);
  outcomeTimer = setTimeout(() => {
    outcomeTimer = undefined;
    if (session.state.phase !== "code") return;
    if (session.state.busy) return scheduleOutcomeCheck();
    if (site.status().accepted) void session.notifyCodeOutcome({ accepted: true });
  }, 200);
};
const MUTATION_IGNORE = "#nischay-root, .view-lines, .CodeMirror-code, .ace_content, .cm-content";
const observer = new MutationObserver((mutations) => {
  checkProblem();
  const external = mutations.some((m) => {
    const el = m.target instanceof Element ? m.target : m.target.parentElement;
    return !el?.closest(MUTATION_IGNORE);
  });
  if (session.state.phase === "code" && external) scheduleOutcomeCheck();
  if (layout.mode === "dock" && !layout.closed && external) scheduleReclamp();
});
observer.observe(document.body || document.documentElement, { childList: true, subtree: true });

const stop = () => session.micUp();
mic.addEventListener("pointerdown", () => session.micDown());
mic.addEventListener("pointerup", stop);
mic.addEventListener("pointerleave", stop);
mic.addEventListener("pointercancel", stop);
mic.addEventListener("contextmenu", (e) => e.preventDefault());
pauseBtn.onclick = session.pauseHandsFree;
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
type Inline = { maxWidth: string; right: string; minWidth: string };
const clamped = new Map<HTMLElement, { was: Inline; set: Inline }>();
const SKIP_CLAMP = "#nischay-root, pre, code, table, svg, .view-lines, .lines-content, .ace_content, .CodeMirror-code, .cm-content";
const restoreClamped = () => {
  for (const [el, { was, set }] of clamped) {
    // only undo what we wrote: the page may have set its own value since
    if (el.style.maxWidth === set.maxWidth) el.style.maxWidth = was.maxWidth;
    if (el.style.right === set.right) el.style.right = was.right;
    if (el.style.minWidth === set.minWidth) el.style.minWidth = was.minWidth;
  }
  clamped.clear();
};
const clampPartition = (dockW: number) => {
  restoreClamped();
  const avail = Math.max(0, window.innerWidth - dockW);
  docEl.style.setProperty("width", `calc(100% - ${dockW}px)`, "important");
  docEl.style.setProperty("max-width", `calc(100% - ${dockW}px)`, "important");
  docEl.style.setProperty("min-width", "0", "important");
  docEl.style.setProperty("overflow-x", "clip", "important");
  if (document.body) {
    document.body.style.setProperty("width", "100%", "important");
    document.body.style.setProperty("max-width", "100%", "important");
    document.body.style.setProperty("min-width", "0", "important");
  }
  if (!document.body) return avail;
  // Constrain 100vw and position:fixed page shells (e.g. HackerRank/LeetCode IDE views) into the left partition.
  // Read everything first, then write: interleaving forces a layout per element.
  const todo: { el: HTMLElement; fixed: boolean; left: number; width: number; right: number }[] = [];
  for (const node of document.body.querySelectorAll("*")) {
    const el = node as HTMLElement;
    if (!el.style || el.closest(SKIP_CLAMP)) continue;
    const r = el.getBoundingClientRect();
    // left >= avail: parked off-screen (drawer, menu); squeezing it would leave it empty when it slides in
    if (r.width === 0 || r.height === 0 || r.right <= avail + 1 || r.left >= avail) continue;
    const cs = getComputedStyle(el);
    const fixed = cs.position === "fixed";
    if (!fixed && (cs.overflowX === "auto" || cs.overflowX === "scroll")) continue;
    todo.push({ el, fixed, left: r.left, width: r.width, right: cs.right === "auto" ? NaN : parseFloat(cs.right) || 0 });
  }
  for (const { el, fixed, left, width, right } of todo) {
    const was = { maxWidth: el.style.maxWidth, right: el.style.right, minWidth: el.style.minWidth };
    if (fixed && left <= 2 && !isNaN(right)) {
      el.style.setProperty("right", `${dockW}px`, "important");
      el.style.setProperty("max-width", `${avail}px`, "important");
      el.style.setProperty("min-width", "0", "important");
    } else if (fixed && !isNaN(right) && width < avail) {
      el.style.setProperty("right", `${right + dockW}px`, "important");
    } else {
      el.style.setProperty("max-width", `${Math.max(0, avail - Math.max(0, left))}px`, "important");
      el.style.setProperty("min-width", "0", "important");
    }
    clamped.set(el, { was, set: { maxWidth: el.style.maxWidth, right: el.style.right, minWidth: el.style.minWidth } });
  }
  return avail;
};
const restorePartition = () => {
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
};
let reclampTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleReclamp() {
  // throttled, not debounced: a page that changes its DOM every <200 ms would otherwise never be re-clamped
  if (reclampTimer) return;
  reclampTimer = setTimeout(() => {
    reclampTimer = undefined;
    if (layout.mode === "dock" && !layout.closed) clampPartition(layout.w);
  }, 200);
}
let lastPartitionKey = "";
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const pill = $<HTMLButtonElement>(".pill");
const grip = $<HTMLElement>(".grip");

function applyLayout() {
  const dock = layout.mode === "dock" && !layout.closed;
  panel.hidden = layout.mode === "min" || !!layout.closed;
  pill.hidden = layout.mode !== "min" || !!layout.closed;
  panel.classList.toggle("dock", dock);
  layout.w = clamp(layout.w, 320, 720);
  grip.setAttribute("aria-valuenow", String(layout.w));
  panel.style.width = dock ? `${layout.w}px` : "";
  const avail = dock ? clampPartition(layout.w) : (restorePartition(), window.innerWidth);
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
drag(grip, () => true, (m) => (layout.w = document.documentElement.clientWidth - m.clientX));
grip.onkeydown = (e) => {
  const step = ({ ArrowLeft: 16, ArrowRight: -16 } as Record<string, number>)[e.key];
  if (!step) return;
  e.preventDefault();
  layout.w += step;
  applyLayout();
  save();
};
window.addEventListener("resize", (e) => {
  if (e.isTrusted) applyLayout(); // keeps the card on screen and updates partition width; ignores our own resize ping
});
applyLayout();
bindSpaceKey(session);
render(session.state);

// ---- Access Code (ADR 0016): asked for on first open and after a 401, then kept by the worker
const gate = $<HTMLFormElement>(".gate");
const codeField = $<HTMLInputElement>("#code");
const saveButton = $<HTMLButtonElement>(".gate button");
const cancelButton = $<HTMLButtonElement>(".gate .cancel");
const codeError = $<HTMLElement>(".gate-error");
const CODE_ERRORS: Record<number, string> = {
  401: "That code didn't work. Check it and try again.",
  429: "Too many tries. Please wait a minute, then try again.",
};
// cancellable: opened from Settings while a working code is saved, so the Student can keep it
const lock = (locked: boolean, cancellable = false) => {
  panel.classList.toggle("locked", locked);
  gate.hidden = !locked;
  cancelButton.hidden = !cancellable;
  codeError.hidden = true;
  codeField.value = "";
  if (!locked) codeField.blur(); // else Space still counts as typing in the hidden field, and the mic won't start
};
askForCode = () => lock(true);
$<HTMLButtonElement>("#change-code").onclick = () => (lock(true, true), codeField.focus());
cancelButton.onclick = () => lock(false);
gate.onsubmit = async (e) => {
  e.preventDefault();
  if (!codeField.value.trim()) return codeField.focus();
  saveButton.disabled = true;
  const r = await send({ type: "setCode", code: codeField.value }).catch(() => ({ ok: false, status: 0 }) as Reply);
  saveButton.disabled = false;
  if (r.ok) {
    lock(false);
    session.hydrate();
    return;
  }
  codeError.textContent = CODE_ERRORS[r.status] ?? "Couldn't check the code right now. Please try again.";
  codeError.hidden = false;
};
send({ type: "code" }).then((r) => {
  const unlocked = Boolean(r?.data?.saved);
  lock(!unlocked);
  if (unlocked) session.hydrate();
}, () => {});
send({ type: "ready" }).catch(() => {});
}
