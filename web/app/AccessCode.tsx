"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { installId } from "@/lib/installId";
import { fetchApi, type Api } from "@/lib/session";

const KEY = "nischay.accessCode";
const ERRORS: Record<number, string> = {
  401: "That code didn't work. Check it and try again.",
  429: "Too many tries. Please wait a minute, then try again.",
};

// The Access Code (ADR 0016) on the web pages, as in the extension: asked for when the server needs one and none is
// saved, or after any 401 (changed or revoked); checked with the server on Save; kept in localStorage; sent with every call.
export function useAccessCode(onSaved?: () => void) {
  const headers = useRef<Record<string, string>>({}).current; // fetchApi reads it per call, so the code applies once saved
  const [keySet, setKeySet] = useState(true);
  const [required, setRequired] = useState(false);
  const [gate, setGate] = useState<"closed" | "open" | "change">("closed"); // change: from Settings, Cancel keeps the old code
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const api = useRef<Api | null>(null);
  if (!api.current) {
    const base = fetchApi("", headers);
    const refused = <T extends { status: number }>(r: T) => (r.status === 401 && (setError(""), setGate("open")), r);
    api.current = {
      ...base,
      coach: (b, s) => base.coach(b, s).then(refused),
      transcribe: (...a) => base.transcribe(...a).then(refused),
      loadSession: (k) => base.loadSession!(k).then(refused),
    };
  }

  // Declared before the page's own effects, so the headers are set before its first call
  useEffect(() => {
    headers["X-Nischay-Install"] = installId(); // persisted per browser so reloads resume the session
    let code = "";
    try {
      code = localStorage.getItem(KEY) ?? "";
    } catch {}
    if (code) headers["X-Nischay-Code"] = code;
    fetch("/api/coach")
      .then((r) => r.json())
      .then((d) => {
        setKeySet(d.keySet);
        setRequired(!!d.codeRequired);
        if (d.codeRequired && !code) setGate("open");
      })
      .catch(() => {});
  }, [headers]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const field = e.currentTarget.elements.namedItem("code") as HTMLInputElement;
    const code = field.value.trim();
    if (!code) return field.focus();
    setChecking(true);
    // Checked before saving: a transcribe with no audio is refused (400) by a server that took the code, before any
    // provider call, so it costs nothing. 401 is a wrong code, 429 too many tries; it counts against the rate limit.
    const status = await fetch("/api/transcribe", { method: "POST", headers: { ...headers, "X-Nischay-Code": code } }).then(
      (r) => r.status,
      () => 0,
    );
    setChecking(false);
    if (status === 0 || status === 401 || status === 429 || status >= 500)
      return setError(ERRORS[status] ?? "Couldn't check the code right now. Please try again.");
    headers["X-Nischay-Code"] = code;
    try {
      localStorage.setItem(KEY, code);
    } catch {} // blocked storage: the code works until the page reloads
    setGate("closed");
    onSaved?.();
  }

  const close = () => (setError(""), setGate("closed"));
  const form =
    gate === "closed" ? null : (
      <form className="gate" onSubmit={save}>
        <label htmlFor="access-code">Access Code</label>
        <p>Enter the Access Code you were given to start practising.</p>
        <span>
          <input id="access-code" name="code" autoComplete="off" spellCheck={false} autoFocus />
          <button disabled={checking}>Save</button>
          {gate === "change" && (
            <button type="button" className="cancel" onClick={close}>
              Cancel
            </button>
          )}
        </span>
        {error && (
          <p className="gate-error" role="alert">
            {error}
          </p>
        )}
      </form>
    );
  const change = required ? (
    <button type="button" className="link" onClick={() => (setError(""), setGate("change"))}>
      Change Access Code
    </button>
  ) : null;

  return { api: api.current, keySet, locked: gate !== "closed", gate: form, change };
}
