(() => {
  // ../extension/src/urls.ts
  function isProblemUrl(url) {
    if (!url) return false;
    let u;
    try {
      u = new URL(url);
    } catch {
      return false;
    }
    if (u.protocol !== "https:") return false;
    if (u.hostname === "leetcode.com") return u.pathname.startsWith("/problems/");
    if (u.hostname === "hackerrank.com" || u.hostname.endsWith(".hackerrank.com"))
      return /^\/challenges\//.test(u.pathname) || /^\/contests\/[^/]+\/challenges\//.test(u.pathname);
    if (u.hostname === "codechef.com" || u.hostname.endsWith(".codechef.com"))
      return /^\/problems\//.test(u.pathname) || /^\/[^/]+\/problems\//.test(u.pathname);
    return false;
  }

  // ../extension/src/popup.ts
  (async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id !== void 0 && isProblemUrl(tab.url)) {
        try {
          await chrome.tabs.sendMessage(tab.id, { type: "toggle" });
        } catch {
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["main-world.js"], world: "MAIN" });
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
          await chrome.tabs.sendMessage(tab.id, { type: "open" }).catch(() => {
          });
        }
        window.close();
        return;
      }
    } catch {
    }
    document.body.hidden = false;
  })();
})();
