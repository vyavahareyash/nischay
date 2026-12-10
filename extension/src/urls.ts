export function isProblemUrl(url?: string): boolean {
  if (!url) return false;
  let u: URL;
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

// Any regular web page can host the injected panel when the user clicks the toolbar button;
// Chrome's own pages and the Web Store forbid extension scripting.
export function isInjectableUrl(url?: string): boolean {
  if (!url) return false;
  let u: URL;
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
