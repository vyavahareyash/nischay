"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { problem } from "@/lib/problem";
import { LANGUAGES, type Language, type Script } from "@/lib/languages";
import { actionsOf, bindSpaceKey, createSession, fetchApi, initialState, micLabel, stageOf, type Session } from "@/lib/session";

const Editor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

// Stroke icons, the panel's set (extension/src/content.ts)
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
const MIC = "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v3";
const VOLUME = "M11 5 6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07";
const PAUSE = "M9 5v14M15 5v14";
const SETTINGS ="M20 7h-9M14 17H5M20 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z";
const RESTART = "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5";

// WhatsApp-style dots: someone is speaking or thinking. Visual only: the status line below the feed announces it.
const Typing = ({ who, mark }: { who: "you" | "nischay"; mark: string }) => (
  <div className={`card ${who} typing`} aria-hidden="true" data-mark={who === "you" ? mark : undefined}>
    <span className="dots">
      <i />
      <i />
      <i />
    </span>
  </div>
);

const sanitizeHint = (hint: string) =>
  hint
    .replace(/```[a-zA-Z0-9_+-]*(?=\s*[\r\n])/g, "")
    .replace(/```/g, "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:(?:\/\/+|--+|#+)\s*)+/, "")
    .replace(/^hint\s*:\s*/i, "")
    .replace(/^(?:(?:\/\/+|--+|#+)\s*)+/, "")
    .trim()
    .slice(0, 160)
    .trim();

export default function Home() {
  const [s, setS] = useState(initialState);
  const [keySet, setKeySet] = useState(true);
  const [settings, setSettings] = useState(false);
  const [dark, setDark] = useState(false);
  const [code, setCode] = useState(problem.starter);
  const [demoError, setDemoError] = useState("");
  const codeRef = useRef(problem.starter);
  const demoErrorRef = useRef("");
  const session = useRef<Session | null>(null);
  const feed = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let installId = "";
    try {
      installId = localStorage.getItem("nischay.installId") || "";
      if (!installId) {
        installId = crypto.randomUUID();
        localStorage.setItem("nischay.installId", installId);
      }
    } catch {
      installId = crypto.randomUUID();
    }
    const ses = createSession({
      api: fetchApi("", { "X-Nischay-Install": installId }), // persisted per browser so reloads resume the session
      problem: () => ({ title: problem.title, statement: problem.statement }), // web demo's visible Problem (Two Sum)
      writePseudocode: (steps) => {
        const next = `${steps.map((x, i) => `# ${i + 1}. ${x}`).join("\n")}\n\n${problem.starter}`;
        codeRef.current = next;
        setCode(next);
      },
      readCodeContext: async () => ({ code: codeRef.current, error: demoErrorRef.current }),
      insertCodeHint: (hint, targetLine) => {
        const clean = sanitizeHint(hint);
        if (!clean) return;
        const lines = codeRef.current.split("\n");
        const n = targetLine == null ? NaN : Number(targetLine);
        const lineNum = Number.isInteger(n) && n >= 1 && n <= lines.length ? n : 1;
        const indent = (lines[lineNum - 1]?.match(/^[ \t]*/) || [""])[0];
        lines.splice(lineNum - 1, 0, `${indent}# Hint: ${clean}`);
        const next = lines.join("\n");
        codeRef.current = next;
        setCode(next);
      },
      onChange: setS,
    });
    session.current = ses;
    setS(ses.state); // the saved language, if any
    const unbind = bindSpaceKey(ses);
    return () => {
      unbind();
      ses.dispose();
    };
  }, []);

  useEffect(() => {
    // Monaco has its own themes: follow the OS like the CSS does
    const m = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => setDark(m.matches);
    follow();
    m.addEventListener("change", follow);
    return () => m.removeEventListener("change", follow);
  }, []);

  useEffect(() => {
    fetch("/api/coach").then((r) => r.json()).then((d) => setKeySet(d.keySet)).catch(() => {});
  }, []);

  useEffect(() => {
    feed.current?.scrollTo({ top: feed.current.scrollHeight });
  }, [s.cards, s.talking, s.busy, s.phase]); // phase: the action buttons shrink the feed

  const resetEditor = () => {
    codeRef.current = problem.starter;
    setCode(problem.starter);
    demoErrorRef.current = "";
    setDemoError("");
  };
  const restart = () => {
    session.current?.restart();
    resetEditor();
  };
  const stop = () => session.current?.micUp();
  const mark = LANGUAGES[s.language].mark;
  const listen = (text: string, english?: boolean) => (
    <button className="speak" disabled={s.voiceLoading === text} onClick={() => session.current?.say(text, english)}>
      <Icon d={VOLUME} />
      {s.voiceLoading === text ? s.ui.voiceLoading : s.ui.listen}
    </button>
  );

  return (
    <main className="app">
      <section className="panel problem">
        <h1>{problem.title}</h1>
        <p>{problem.statement}</p>
        {problem.examples.map((x) => (
          <pre key={x}>{x}</pre>
        ))}
      </section>

      <section className="panel editor">
        <div className="editor-wrap">
          <Editor
            height="100%"
            defaultLanguage="python"
            value={code}
            onChange={(v) => {
              const next = v ?? "";
              codeRef.current = next;
              setCode(next);
            }}
            theme={dark ? "graphite-dark" : "light"}
            beforeMount={(monaco) =>
              monaco.editor.defineTheme("graphite-dark", { base: "vs-dark", inherit: true, rules: [], colors: { "editor.background": "#19191b" } })
            }
            options={{ minimap: { enabled: false }, fontSize: 13, wordWrap: "on" }}
          />
        </div>
        {s.phase === "code" && (
          <div className="demo-error">
            <label htmlFor="demo-error">Run error / test output (for demo)</label>
            <textarea
              id="demo-error"
              placeholder="Paste a traceback or test failure…"
              value={demoError}
              onChange={(e) => {
                demoErrorRef.current = e.target.value;
                setDemoError(e.target.value);
              }}
            />
          </div>
        )}
      </section>

      <section className="panel coach">
        <header>
          <strong>Nischay</strong>
          <label className="chip">
            <span className="mark" aria-hidden="true">
              {mark}
            </span>
            <select
              aria-label="Language"
              value={s.language}
              onChange={(e) => {
                session.current?.setLanguage(e.target.value as Language);
                resetEditor();
              }}
            >
              {Object.entries(LANGUAGES).map(([k, l]) => (
                <option key={k} value={k}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <span className="tools">
            <button
              className="icon"
              aria-label="Settings"
              aria-expanded={settings}
              aria-controls="settings-row"
              onClick={() => setSettings(!settings)}
            >
              <Icon d={SETTINGS} />
            </button>
            <button className="icon" aria-label={s.ui.startOver} title={s.ui.startOver} onClick={restart}>
              <Icon d={RESTART} />
            </button>
          </span>
        </header>
        <div className="settings" id="settings-row" hidden={!settings}>
          {s.language !== "english" && ( // English has no Script choice
            <label className="switch">
              <span>{s.ui.script}</span>
              <select
                aria-label={s.ui.script}
                value={s.script}
                onChange={(e) => {
                  session.current?.setScript(e.target.value as Script);
                  resetEditor();
                }}
              >
                <option value="native">{s.ui.native}</option>
                <option value="roman">{s.ui.roman}</option>
              </select>
            </label>
          )}
          <label className="switch">
            <span>{s.ui.handsFree}</span>
            <input type="checkbox" role="switch" checked={s.handsFree} onChange={(e) => session.current?.setHandsFree(e.target.checked)} />
          </label>
        </div>
        <ol className="stages">
          {s.ui.stages.map((label, i) => {
            const at = stageOf(s.phase);
            return (
              <li key={label} className={i < at ? "past" : i === at ? "now" : ""} aria-current={i === at ? "step" : undefined}>
                <span>{label}</span>
              </li>
            );
          })}
        </ol>
        {!keySet && <p className="banner">GEMINI_API_KEY not set. Voice input works, coaching is off.</p>}

        <div className="feed" ref={feed} aria-live="polite">
          {s.cards.map((c, i) => (
            // the language mark is drawn by CSS from data-mark, so it stays out of the card's text
            <div key={i} className={`card ${c.who}`} data-mark={c.who === "you" ? mark : undefined}>
              {c.title && <h3>{c.title}</h3>}
              {c.text && <p>{c.text}</p>}
              {!!c.steps?.length && (
                <ol className="steps">
                  {c.steps.map((x, j) => (
                    <li key={j}>{x}</li>
                  ))}
                </ol>
              )}
              {!!c.approaches?.length && (
                <ul className="approaches">
                  {c.approaches.map((a, j) => (
                    <li key={j} className="approach">
                      <div className="approach-head">
                        <strong className="approach-name">{a.name}</strong>
                        <span className="approach-badges">
                          <span className="badge">Time: {a.timeComplexity}</span>
                          <span className="badge">Space: {a.spaceComplexity}</span>
                        </span>
                      </div>
                      <p className="approach-intuition">{a.intuition}</p>
                      <p className="approach-tradeoff">{a.tradeoff}</p>
                    </li>
                  ))}
                </ul>
              )}
              {c.extra ? (
                <>
                  <p>{c.extra.text}</p>
                  {listen(c.extra.text, true)}
                </>
              ) : (
                c.speakable && (c.say ?? c.text).trim() && listen(c.say ?? c.text, c.english)
              )}
            </div>
          ))}
          {s.talking && <Typing who="you" mark={mark} />}
          {s.busy && <Typing who="nischay" mark={mark} />}
        </div>
        {/* always mounted, so screen readers announce the text changing (a region added already filled often isn't read) */}
        <p className="sr-only" role="status">
          {s.listening ? s.ui.listening : s.busy ? s.ui.thinking : ""}
        </p>

        <div className="actions">
          {actionsOf(s).map((a) => (
            <button key={a.run} onClick={() => session.current?.[a.run]()}>
              {a.label}
            </button>
          ))}
        </div>

        <div className="bar">
          <button
            className={`mic ${s.listening ? "on" : s.speaking ? "speaking" : ""}`}
            aria-pressed={s.listening}
            disabled={s.busy && !(s.handsFree && s.speaking) /* Hands-free: a press while the reply's voice plays interrupts it */}
            onPointerDown={() => session.current?.micDown()}
            onPointerUp={stop}
            onPointerLeave={stop}
            onPointerCancel={stop}
            onContextMenu={(e) => e.preventDefault()}
          >
            {s.listening || s.speaking ? (
              <span className="wave" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            ) : (
              <Icon d={MIC} />
            )}
            <span>{micLabel(s)}</span>
            <kbd>Space</kbd>
          </button>
          {s.handsFree && s.active && (
            <button className="pause" aria-label={s.ui.pause} title={s.ui.pause} onClick={() => session.current?.pauseHandsFree()}>
              <Icon d={PAUSE} />
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
