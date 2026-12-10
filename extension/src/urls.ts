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
