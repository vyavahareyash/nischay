const PROBLEM_PATHS: [string, RegExp][] = [
  ["leetcode.com", /^\/problems\/[^/]+/],
  ["hackerrank.com", /^\/(challenges|contests\/[^/]+\/challenges)\/[^/]+/],
  ["codechef.com", /^\/([^/]+\/)?problems\/[^/]+/],
  ["geeksforgeeks.org", /^\/problems\/[^/]+/],
  ["codeforces.com", /^\/(problemset\/problem|contest\/[^/]+\/problem|gym\/[^/]+\/problem)\/[^/]+/],
  ["atcoder.jp", /^\/contests\/[^/]+\/tasks\/[^/]+/],
  ["neetcode.io", /^\/problems\/[^/]+/],
  ["interviewbit.com", /^\/problems\/[^/]+/],
];

export function isProblemUrl(url?: string): boolean {
  if (!url) return false;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  return PROBLEM_PATHS.some(
    ([domain, path]) => (u.hostname === domain || u.hostname.endsWith(`.${domain}`)) && path.test(u.pathname),
  );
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
