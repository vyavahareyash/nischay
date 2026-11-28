// Relays the panel's API calls to the Nischay server. The service worker isn't bound by LeetCode's
// CORS/CSP, and keys stay on the server. Audio crosses the message channel as data URLs.
const SERVER = "http://localhost:3000"; // to use a deployed server, change this and host_permissions

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  relay(msg).then(reply, (e) => reply({ ok: false, status: 0, data: { error: String(e) } }));
  return true; // reply asynchronously
});

const result = async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) });

async function relay(msg) {
  if (msg.type === "coach")
    return result(
      await fetch(`${SERVER}/api/coach`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(msg.body),
      }),
    );

  if (msg.type === "transcribe") {
    const body = new FormData();
    body.append("audio", await (await fetch(msg.audio)).blob());
    if (msg.language) body.append("language", msg.language);
    return result(await fetch(`${SERVER}/api/transcribe`, { method: "POST", body }));
  }

  if (msg.type === "speak") {
    const r = await fetch(`${SERVER}/api/speak`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: msg.text }),
    });
    if (!r.ok) return { ok: false, status: r.status };
    const bytes = new Uint8Array(await r.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { ok: true, status: 200, audio: `data:audio/mpeg;base64,${btoa(bin)}` };
  }

  return { ok: false, status: 400, data: { error: `unknown message ${msg.type}` } };
}
