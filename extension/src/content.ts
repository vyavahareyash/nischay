// Nischay panel on LeetCode problem pages. Same coaching Session as the web app; this file only
// supplies the LeetCode-specific parts: reading the Problem, the editor bridge, and the API relay.
import { LANGUAGES, type Language } from "../../web/lib/languages";
import { bindSpaceKey, createSession, stageOf, type Api, type Card, type Problem, type State } from "../../web/lib/session";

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
  transcribe: async (audio, language, seconds) =>
    send({ type: "transcribe", audio: await toDataUrl(audio), language, seconds }) as Promise<Required<Reply>>,
  speak: async (text, language) => {
    const r = await send({ type: "speak", text, language });
    return r.ok && r.audio ? (await fetch(r.audio)).blob() : null;
  },
};

// Per site: the title is cheap and read on every page change; the statement is read only when needed.
const site = (() => {
  const hostname = window.location.hostname;
  if (hostname.includes("leetcode.com"))
    return {
      title: () =>
        document.querySelector('[data-e2e-locator="question-title"]')?.textContent?.trim() ||
        document.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim(),
      statement: () =>
        (
          document.querySelector('[data-track-load="description_content"]')?.textContent ||
          document.querySelector("[data-qd-rendered-description]")?.textContent ||
          ""
        ).trim(),
    };
  if (hostname.includes("hackerrank.com"))
    return {
      title: () =>
        document.querySelector(".challenge-page-label, h1.ui-icon-label")?.textContent?.trim() ||
        document.title.replace(/\s*\|\s*HackerRank\s*$/i, "").trim(),
      statement: () => document.querySelector(".challenge-body-html, .challenge_problem_statement")?.textContent?.trim() || "",
    };
  // CodeChef: the only other site in the manifest's matches
  return {
    title: () =>
      document.querySelector("h1[class*='problem-title'], h1")?.textContent?.trim() ||
      document.title.replace(/\s*\|\s*CodeChef\s*$/i, "").trim(),
    statement: () => document.querySelector("#problem-statement, div[class*='problem-statement']")?.textContent?.trim() || "",
  };
})();

// Problem text is read when the student starts explaining, or when the title changes (page load / SPA navigation).
const readProblem = (): Problem => ({ title: site.title(), statement: site.statement() });

// ---- panel (shadow DOM so LeetCode's CSS can't reach it)
const host = document.createElement("div");
host.id = "nischay-root";
document.documentElement.append(host);
const root = host.attachShadow({ mode: "open" });
root.innerHTML = `
<style>
  :host { all: initial; }
  .panel { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 360px; max-height: 72vh;
    display: flex; flex-direction: column; background: #fff; color: #1d1d1b; border: 1px solid #e3e1da;
    border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.18); font: 14px/1.5 system-ui, -apple-system, sans-serif; }
  header { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid #e3e1da; }
  header strong { color: #d9480f; }
  header button { margin-left: auto; background: none; border: 0; color: #6b6a65; cursor: pointer; font: inherit; text-decoration: underline; }
  header button + button { margin-left: 4px; text-decoration: none; font-size: 18px; line-height: 1; }
  header label { font: 12px system-ui, sans-serif; color: #6b6a65; display: flex; align-items: center; gap: 3px; }
  select { font: 12px system-ui, sans-serif; border: 1px solid #e3e1da; border-radius: 99px; padding: 2px 8px; background: transparent; color: #6b6a65; }
  .stages { display: flex; list-style: none; margin: 0; padding: 8px 4px 6px; font-size: 11px; }
  .stages li { flex: 1; position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; color: #6b6a65; }
  .stages li::before { content: ""; position: relative; z-index: 1; width: 12px; height: 12px; box-sizing: border-box; border-radius: 50%;
    border: 2px solid #e3e1da; background: #fff; }
  .stages li + li::after { content: ""; position: absolute; top: 5px; right: 50%; width: 100%; height: 2px; background: #e3e1da; }
  .stages .past::before, .stages .now::before { background: #d9480f; border-color: #d9480f; }
  .stages .past::before { background: #d9480f center / 7px no-repeat
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 5.2l2 2L8 3' fill='none' stroke='white' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
  .stages .past + li::after { background: #d9480f; }
  .stages .now { color: inherit; font-weight: 600; }
  .stages .now::before { box-shadow: 0 0 0 3px rgba(217,72,15,.25); }
  .min .stages { display: none; }
  .feed { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; min-height: 120px; }
  .card { padding: 8px 12px; border-radius: 10px; max-width: 92%; white-space: pre-wrap; }
  .card h3 { margin: 0 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: #d9480f; }
  .card p { margin: 0; }
  .nischay { background: #f6f5f1; align-self: flex-start; }
  .you { background: #eef4ff; align-self: flex-end; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .dots { display: inline-flex; gap: 4px; padding: 4px 0; }
  .dots i { width: 7px; height: 7px; border-radius: 50%; background: currentColor; opacity: .3; animation: dot 1.2s infinite ease-in-out; }
  .dots i:nth-child(2) { animation-delay: .2s; }
  .dots i:nth-child(3) { animation-delay: .4s; }
  @keyframes dot { 30% { opacity: .9; transform: translateY(-3px); } }
  @media (prefers-reduced-motion: reduce) { .dots i { animation: none; opacity: .6; } }
  .error { background: #fdecea; align-self: stretch; max-width: 100%; }
  .speak { margin-top: 6px; padding: 4px 10px; border-radius: 6px; border: 1px solid #e3e1da; background: #fff; color: inherit; cursor: pointer; font: inherit; }
  .speak:disabled { opacity: .6; cursor: wait; }
  .code-block { margin: 8px 0 0; padding: 8px 10px; border-radius: 6px; border: 1px solid #e3e1da; background: #fff; overflow-x: auto; font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre; }
  .actions { display: flex; gap: 8px; padding: 0 12px; }
  .actions button { flex: 1; padding: 8px; border-radius: 8px; border: 1px solid #e3e1da; background: #fff; color: inherit; cursor: pointer; font: inherit; }
  .mic { margin: 10px auto 12px; width: 96px; height: 96px; border-radius: 50%; border: 0; background: #d9480f; color: #fff;
    font: 600 13px system-ui, sans-serif; cursor: pointer; user-select: none; touch-action: none; display: flex;
    flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
  .mic small { font-weight: 400; font-size: 11px; opacity: .85; }
  .mic.on { box-shadow: 0 0 0 8px rgba(217,72,15,.3); }
  .mic.speaking { box-shadow: 0 0 0 5px rgba(217,72,15,.15); }
  .mic:disabled { opacity: .5; cursor: wait; }
  button:focus-visible { outline: 2px solid #d9480f; outline-offset: 2px; }
  .min .feed, .min .actions, .min .mic { display: none; }
  @media (prefers-color-scheme: dark) {
    .panel { background: #1f1f1d; color: #ecebe6; border-color: #34332f; }
    header { border-color: #34332f; }
    .stages li::before { border-color: #34332f; background: #1f1f1d; } .stages li + li::after { background: #34332f; }
    .stages .past + li::after { background: #d9480f; }
    .nischay { background: #161614; } .you { background: #1f2a3d; } .error { background: #3d1f1f; }
    .actions button, .speak, .code-block { background: #1f1f1d; border-color: #34332f; }
  }
</style>
<section class="panel" aria-label="Nischay voice coach">
  <header><strong>Nischay</strong><select id="language" aria-label="Language"></select>
    <label><input type="checkbox" id="hands-free"><span></span></label>
    <button id="restart"></button><button id="min" aria-label="Minimise">–</button></header>
  <ol class="stages"></ol>
  <div class="feed" aria-live="polite"></div>
  <p class="sr-only" role="status"></p>
  <div class="actions"></div>
  <button class="mic" aria-pressed="false"></button>
</section>`;

const $ = <T extends Element>(sel: string) => root.querySelector(sel) as T;
const panel = $<HTMLElement>(".panel");
const feed = $<HTMLElement>(".feed");
const status = $<HTMLElement>("[role=status]"); // always mounted, so screen readers announce its text changing
const actions = $<HTMLElement>(".actions");
const mic = $<HTMLButtonElement>(".mic");

const languageSelect = $<HTMLSelectElement>("#language");
languageSelect.append(
  ...Object.entries(LANGUAGES).map(([k, l]) => Object.assign(document.createElement("option"), { value: k, textContent: l.label })),
);
languageSelect.onchange = () => session.setLanguage(languageSelect.value as Language);
const handsFree = $<HTMLInputElement>("#hands-free");
handsFree.onchange = () => session.setHandsFree(handsFree.checked);

function cardEl(c: Card, s: State) {
  const el = document.createElement("div");
  el.className = `card ${c.who}`;
  if (c.title) el.append(Object.assign(document.createElement("h3"), { textContent: c.title }));
  el.append(Object.assign(document.createElement("p"), { textContent: c.text }));
  if (c.code) {
    const pre = document.createElement("pre");
    pre.className = "code-block";
    pre.append(Object.assign(document.createElement("code"), { textContent: c.code }));
    el.append(pre);
  }
  if (c.speak) {
    const loading = s.voiceLoading === c.text;
    const b = button(loading ? s.ui.voiceLoading : s.ui.listen, () => session.say(c.text, c.english));
    b.className = "speak";
    b.disabled = loading;
    el.append(b);
  }
  return el;
}

// WhatsApp-style dots instead of live text, which rewrites itself (#40). Visual only: the status line announces it.
function typingEl(who: Card["who"]) {
  const el = Object.assign(document.createElement("div"), { className: `card ${who} typing` });
  el.setAttribute("aria-hidden", "true");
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
      const li = Object.assign(document.createElement("li"), {
        className: i < at ? "past" : i === at ? "now" : "",
        textContent: label,
      });
      if (i === at) li.setAttribute("aria-current", "step");
      return li;
    }),
  );
  feed.replaceChildren(
    ...s.cards.map((c) => cardEl(c, s)),
    ...(s.talking ? [typingEl("you")] : []),
    ...(s.busy ? [typingEl("nischay")] : []),
  );
  status.textContent = s.listening ? s.ui.listening : s.busy ? s.ui.thinking : "";
  feed.scrollTop = feed.scrollHeight;
  actions.replaceChildren(
    ...(s.phase === "confirm" && !s.busy
      ? [button(s.ui.confirmYes, session.accept), button(s.ui.confirmNo, session.reject)]
      : []),
    ...(s.phase === "gap" && !s.busy ? [button(s.ui.askHint, session.askHint)] : []),
    ...(s.phase === "repeat" && !s.busy
      ? [button(s.ui.goToCode, session.goToCode), button(s.ui.getCode, () => session.requestCode())]
      : []),
    ...(s.phase === "done" && !s.busy ? [button(s.ui.getCode, () => session.requestCode())] : []),
  );
  languageSelect.value = s.language;
  handsFree.checked = s.handsFree;
  $<HTMLElement>("#hands-free + span").textContent = s.ui.handsFree;
  $<HTMLButtonElement>("#restart").textContent = s.ui.startOver;
  mic.classList.toggle("on", s.listening);
  mic.classList.toggle("speaking", s.speaking && !s.listening);
  mic.setAttribute("aria-pressed", String(s.listening));
  mic.disabled = s.busy;
  mic.replaceChildren(
    s.listening ? s.ui.listening : s.speaking ? s.ui.speaking : s.busy ? "…" : s.handsFree ? s.ui.tap : s.ui.hold,
    Object.assign(document.createElement("small"), { textContent: s.handsFree ? s.ui.tapSpace : s.ui.holdSpace }),
  );
}

function getEditorLanguage(): Promise<string | undefined> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      window.removeEventListener("message", onMsg);
      resolve(undefined);
    }, 150);
    const onMsg = (e: MessageEvent) => {
      if (e.source === window && e.data?.nischay === "editor-language") {
        clearTimeout(timer);
        window.removeEventListener("message", onMsg);
        resolve(e.data.language || undefined);
      }
    };
    window.addEventListener("message", onMsg);
    window.postMessage({ nischay: "get-editor-language" }, "*");
  });
}

const session = createSession({
  api,
  problem: readProblem,
  editorLanguage: getEditorLanguage,
  writePseudocode: (steps, title) => window.postMessage({ nischay: "pseudocode", steps, title }, "*"),
  writeCode: (code, language, title) => window.postMessage({ nischay: "code", code, language, title }, "*"),
  onChange: render,
});

window.addEventListener("message", (e) => {
  if (e.source === window && e.data?.nischay === "pseudocode-failed")
    session.note({ who: "error", text: session.state.ui.editorMissing });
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
const observer = new MutationObserver(checkProblem);
observer.observe(document.body || document.documentElement, { childList: true, subtree: true });

const stop = () => session.micUp();
mic.addEventListener("pointerdown", () => session.micDown());
mic.addEventListener("pointerup", stop);
mic.addEventListener("pointerleave", stop);
mic.addEventListener("pointercancel", stop);
mic.addEventListener("contextmenu", (e) => e.preventDefault());
$<HTMLButtonElement>("#restart").onclick = session.restart;
$<HTMLButtonElement>("#min").onclick = () => {
  if (panel.classList.toggle("min")) session.pause(); // minimised: no Hands-free mic in the background
};
bindSpaceKey(session);
render(session.state);
