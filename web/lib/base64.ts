// Shared binary <-> base64 / data URL helpers for Node (server routes) and browser/service-worker contexts.

const CHUNK = 0x8000;

/** Encode bytes to standard base64 without byte-by-byte string concatenation. */
export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK)));
  }
  return btoa(parts.join(""));
}

/** Decode a data: URL directly into a Blob without fetch() (safe under strict connect-src CSP). */
export function dataUrlToBlob(url: string): Blob | null {
  if (!/^data:/i.test(url)) return null;
  const comma = url.indexOf(",");
  if (comma < 0) return null;
  const meta = url.slice(5, comma);
  const payload = url.slice(comma + 1);
  const isBase64 = /(?:^|;)base64$/i.test(meta);
  const type = isBase64 ? meta.replace(/(?:^|;)base64$/i, "") : meta;
  try {
    if (isBase64) {
      const bin = atob(payload);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type });
    }
    return new Blob([decodeURIComponent(payload)], { type });
  } catch {
    return null;
  }
}
