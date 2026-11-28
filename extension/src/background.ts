// Calls Gemini and Sarvam directly with the user's own keys. Only this worker and the options page read
// the keys: they live in chrome.storage, which LeetCode's page can't reach, and go only to Google and Sarvam.
// Audio crosses the message channel as data URLs.
import { coach } from "../../web/lib/coach";
import { speak, transcribe } from "../../web/lib/sarvam";

declare const chrome: any;

const NO_GEMINI_KEY = "Add your Gemini API key: click the Nischay icon in Chrome's toolbar.";

// "Remember on this computer" keeps keys in storage.local; otherwise storage.session (memory only).
async function keys(): Promise<{ gemini?: string; sarvam?: string }> {
  const [s, l] = await Promise.all([chrome.storage.session.get(), chrome.storage.local.get()]);
  return { gemini: s.gemini || l.gemini, sarvam: s.sarvam || l.sarvam };
}

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
chrome.runtime.onInstalled.addListener((d: { reason: string }) => {
  if (d.reason === "install") chrome.runtime.openOptionsPage();
});

chrome.runtime.onMessage.addListener((msg: any, _sender: unknown, reply: (r: object) => void) => {
  handle(msg).then(reply, (e) => reply({ ok: false, status: 0, data: { error: String(e) } }));
  return true; // reply asynchronously
});

async function handle(msg: any) {
  const k = await keys();

  if (msg.type === "coach") {
    if (!k.gemini) return { ok: false, status: 503, data: { error: NO_GEMINI_KEY } };
    const r = await coach(msg.body, k.gemini);
    return { ok: r.status === 200, ...r };
  }

  // Without a Sarvam key the panel quietly falls back to the browser's own speech recognition and voice.
  if (msg.type === "transcribe") {
    if (!k.sarvam) return { ok: false, status: 503, data: {} };
    const r = await transcribe(await (await fetch(msg.audio)).blob(), msg.language, k.sarvam);
    return { ok: r.status === 200, ...r };
  }

  if (msg.type === "speak") {
    if (!k.sarvam) return { ok: false, status: 503 };
    const r = await speak(msg.text, k.sarvam);
    return r.audio ? { ok: true, status: 200, audio: `data:audio/mpeg;base64,${r.audio}` } : { ok: false, status: r.status };
  }

  return { ok: false, status: 400, data: { error: `unknown message ${msg.type}` } };
}
