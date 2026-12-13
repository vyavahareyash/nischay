"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sanitizeEditorHint } from "@/lib/helperPrompts";
import { problem } from "@/lib/problem";
import { LANGUAGES, type Language, type Script } from "@/lib/languages";
import { bindSpaceKey, createSession, initialState, stageOf, type Session } from "@/lib/session";
import CoachFeed, { Icon } from "../CoachFeed";
import { useAccessCode } from "../AccessCode";

const Editor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

const SETTINGS ="M20 7h-9M14 17H5M20 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z";
const RESTART = "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5";

export default function Home() {
  const session = useRef<Session | null>(null);
  const access = useAccessCode(() => session.current?.hydrate()); // first: its effect sets the headers before the first call
  const [s, setS] = useState(initialState);
  const [settings, setSettings] = useState(false);
  const [dark, setDark] = useState(false);
  const [code, setCode] = useState(problem.starter);
  const [demoError, setDemoError] = useState("");
  const codeRef = useRef(problem.starter);
  const demoErrorRef = useRef("");

  useEffect(() => {
    const ses = createSession({
      api: access.api,
      problem: () => ({ title: problem.title, statement: problem.statement }), // web demo's visible Problem (Two Sum)
      writePseudocode: (steps) => {
        const next = `${steps.map((x, i) => `# ${i + 1}. ${x}`).join("\n")}\n\n${problem.starter}`;
        codeRef.current = next;
        setCode(next);
      },
      readCodeContext: async () => ({ code: codeRef.current, error: demoErrorRef.current }),
      insertCodeHint: (hint, targetLine) => {
        const clean = sanitizeEditorHint(hint);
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
  }, [access.api]); // stable: made once

  useEffect(() => {
    // Monaco has its own themes: follow the OS like the CSS does
    const m = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => setDark(m.matches);
    follow();
    m.addEventListener("change", follow);
    return () => m.removeEventListener("change", follow);
  }, []);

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
  const mark = LANGUAGES[s.language].mark;

  return (
    <main className="app">
      <section className="panel problem">
        <h1>{problem.title}</h1>
        <p>{problem.statement}</p>
        {problem.examples.map((x) => (
          <pre key={x}>{x}</pre>
        ))}
        <p>
          <Link href="/interview">Practise a project interview</Link>
        </p>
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
          {access.change}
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
        {!access.keySet && <p className="banner">GEMINI_API_KEY not set. Voice input works, coaching is off.</p>}

        {access.gate ?? <CoachFeed s={s} session={session.current} />}
      </section>
    </main>
  );
}
