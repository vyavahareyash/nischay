// Relays the panel's coach, transcribe and speak calls to our hosted API, which holds the keys (ADR 0011).
// Content scripts are bound by LeetCode's CORS rules, so the calls go through this worker. Each carries a
// random install ID so the API can rate limit per install. Audio crosses the message channel as data URLs.
import { fetchApi } from "../../web/lib/session";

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

const toDataUrl = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return `data:${blob.type || "audio/mpeg"};base64,${btoa(s)}`;
};

chrome.runtime.onMessage.addListener((msg: any, _sender: unknown, reply: (r: object) => void) => {
  handle(msg).then(reply, (e) => reply({ ok: false, status: 0, data: { error: String(e) } }));
  return true; // reply asynchronously
});

// Real-time speech-to-text: one port per Hands-free turn; the first message names the language, the rest carry PCM.
// The socket failing disconnects the port, which the panel treats as "fall back to HTTP".
chrome.runtime.onConnect.addListener((port: any) => {
  if (port.name !== "listen") return;
  let rt: Promise<ReturnType<NonNullable<ReturnType<typeof fetchApi>["listen"]>>> | undefined;
  let closed = false;
  const end = () => {
    if (!closed) port.disconnect();
    closed = true;
  };
  port.onMessage.addListener((m: { language?: any; pcm?: number[] }) => {
    if (m.language)
      rt = installId().then((id) =>
        fetchApi(API_BASE, { "X-Nischay-Install": id }).listen!(m.language, {
          partial: (t) => !closed && port.postMessage({ partial: t }),
          final: (t) => !closed && port.postMessage({ final: t }),
          error: end,
        }),
      );
    else if (m.pcm) rt?.then((s) => s.send(Int16Array.from(m.pcm!)));
  });
  port.onDisconnect.addListener(() => {
    closed = true;
    rt?.then((s) => s.close());
  });
});

async function handle(msg: any) {
  const api = fetchApi(API_BASE, { "X-Nischay-Install": await installId() });
  if (msg.type === "coach") return api.coach(msg.body);
  if (msg.type === "transcribe") return api.transcribe(await (await fetch(msg.audio)).blob(), msg.language, msg.seconds);
  if (msg.type === "speak") {
    const blob = await api.speak(msg.text, msg.language);
    return blob ? { ok: true, status: 200, audio: await toDataUrl(blob) } : { ok: false, status: 502 };
  }
  return { ok: false, status: 400, data: { error: `unknown message ${msg.type}` } };
}
