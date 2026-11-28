// Saves the user's keys to storage.local ("remember") or storage.session (memory only), never both.
const $ = (id) => document.getElementById(id);
const { local, session } = chrome.storage;

async function load() {
  const [s, l] = await Promise.all([session.get(), local.get()]);
  const saved = s.gemini || s.sarvam ? s : l;
  $("gemini").value = saved.gemini ?? "";
  $("sarvam").value = saved.sarvam ?? "";
  $("remember").checked = saved === l;
}

$("form").onsubmit = async (e) => {
  e.preventDefault();
  const gemini = $("gemini").value.trim();
  const sarvam = $("sarvam").value.trim();
  if (!gemini) return ($("status").textContent = "Add a Gemini key to use Nischay.");
  await Promise.all([local.clear(), session.clear()]);
  await ($("remember").checked ? local : session).set(sarvam ? { gemini, sarvam } : { gemini });
  $("status").textContent = "Saved.";
};

$("remove").onclick = async () => {
  await Promise.all([local.clear(), session.clear()]);
  $("gemini").value = $("sarvam").value = "";
  $("status").textContent = "Keys removed from this browser.";
};

load();
