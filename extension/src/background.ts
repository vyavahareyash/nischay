// Relays the panel's coach, transcribe and speak calls to our hosted API, which holds the keys (ADR 0011).
// Content scripts are bound by LeetCode's CORS rules, so the calls go through this worker. Each carries a
// random install ID so the API can rate limit per install. Audio crosses the message channel as data URLs.
import { fetchApi } from "../../web/lib/session";
import { isInjectableUrl } from "./urls";

declare const chrome: any;
declare const API_BASE: string; // set at build time (build:extension --define)

// Memoized, so messages arriving together on a fresh install share one ID
let idPromise: Promise<string> | undefined;
const installId = () =>
  (idPromise ??= (async () => {
    const { installId } = await chrome.storage.local.get("installId");
    if (installId) return installId as string;
    const id = crypto.randomUUID();
    await chrome.storage.local.set({ installId: id });
    return id;
  })());

// Versions before ADR 0011 stored the Student's own Gemini and Sarvam keys; the UI to remove them is gone.
chrome.runtime.onInstalled.addListener((d: { reason: string }) => {
  if (d.reason === "update") {
    chrome.storage.local.remove(["gemini", "sarvam"]);
    chrome.storage.session.clear();
  }
});

// Reset to the quick-links popup whenever a tab navigates; problem tabs clear it on mount ("ready")
// so clicking the toolbar button toggles the panel directly with no popup flash.
chrome.tabs.onUpdated.addListener((tabId: number, info: { status?: string }) => {
  if (info.status === "loading") chrome.action.setPopup({ tabId, popup: "popup.html" }).catch(() => {});
});

chrome.action.onClicked.addListener(async (tab: { id?: number; url?: string }) => {
  if (tab.id === undefined) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "toggle" });
  } catch {
    if (!isInjectableUrl(tab.url)) return;
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["main-world.js"], world: "MAIN" }).catch(() => {});
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] }).catch(() => {});
    await chrome.tabs.sendMessage(tab.id, { type: "open" }).catch(() => {});
  }
});

const toDataUrl = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return `data:${blob.type || "audio/mpeg"};base64,${btoa(s)}`;
};

chrome.runtime.onMessage.addListener((msg: any, sender: { tab?: { id: number } }, reply: (r: object) => void) => {
  if (msg?.type === "ready") {
    if (sender.tab?.id !== undefined) chrome.action.setPopup({ tabId: sender.tab.id, popup: "" }).catch(() => {});
    reply({ ok: true });
    return false;
  }
  handle(msg, sender.tab?.id).then(reply, (e) => reply({ ok: false, status: 0, data: { error: String(e) } }));
  return true; // reply asynchronously
});

async function handle(msg: any, tab?: number) {
  const api = fetchApi(API_BASE, { "X-Nischay-Install": await installId() });
  if (msg.type === "coach")
    return api.coach(msg.body, (text) => tab !== undefined && chrome.tabs.sendMessage(tab, { type: "coachSpeak", text }).catch(() => {})); // tab closed: nothing to say
  if (msg.type === "transcribe") return api.transcribe(await (await fetch(msg.audio)).blob(), msg.language, msg.seconds, msg.script);
  if (msg.type === "speak") {
    const blob = await api.speak(msg.text, msg.language);
    return blob ? { ok: true, status: 200, audio: await toDataUrl(blob) } : { ok: false, status: 502 };
  }
  return { ok: false, status: 400, data: { error: `unknown message ${msg.type}` } };
}
