import { isInjectableUrl } from "./urls";

declare const chrome: any;

// Clicking the toolbar icon on any web page injects/toggles the Nischay panel and closes the popup;
// restricted pages (chrome://, Chrome Web Store) reveal the quick-links popup instead.
(async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined && isInjectableUrl(tab.url)) {
      try {
        await chrome.tabs.sendMessage(tab.id, { type: "toggle" });
        window.close();
        return;
      } catch {
        try {
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["main-world.js"], world: "MAIN" });
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
          await chrome.tabs.sendMessage(tab.id, { type: "open" }).catch(() => {});
          window.close();
          return;
        } catch {}
      }
    }
  } catch {}
  document.body.hidden = false;
})();
