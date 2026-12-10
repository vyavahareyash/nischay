import { isProblemUrl } from "./urls";

declare const chrome: any;

// If the user clicked the toolbar button on a problem tab that was already open before install/reload,
// inject the panel now and close the popup; otherwise reveal the quick-links popup.
(async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined && isProblemUrl(tab.url)) {
      try {
        await chrome.tabs.sendMessage(tab.id, { type: "toggle" });
      } catch {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["main-world.js"], world: "MAIN" });
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
        await chrome.tabs.sendMessage(tab.id, { type: "open" }).catch(() => {});
      }
      window.close();
      return;
    }
  } catch {}
  document.body.hidden = false;
})();
