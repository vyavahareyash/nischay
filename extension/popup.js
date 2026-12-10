(() => {
  // ../extension/src/urls.ts
  function isInjectableUrl(url) {
    if (!url) return false;
    let u;
    try {
      u = new URL(url);
    } catch {
      return false;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    if (u.hostname === "chromewebstore.google.com") return false;
    if (u.hostname === "chrome.google.com" && u.pathname.startsWith("/webstore")) return false;
    return true;
  }

  // ../extension/src/popup.ts
  (async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id !== void 0 && isInjectableUrl(tab.url)) {
        try {
          await chrome.tabs.sendMessage(tab.id, { type: "toggle" });
          window.close();
          return;
        } catch {
          try {
            await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["main-world.js"], world: "MAIN" });
            await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
            await chrome.tabs.sendMessage(tab.id, { type: "open" }).catch(() => {
            });
            window.close();
            return;
          } catch {
          }
        }
      }
    } catch {
    }
    document.body.hidden = false;
  })();
})();
