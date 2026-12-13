"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { problem } from "@/lib/problem";
import { LANGUAGES, type Language, type Script } from "@/lib/languages";
import { bindSpaceKey, createSession, fetchApi, initialState, stageOf, type Session } from "@/lib/session";
import { installId } from "@/lib/installId";
import CoachFeed, { Icon } from "./CoachFeed";

const Editor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

const SETTINGS ="M20 7h-9M14 17H5M20 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z";
const RESTART = "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5";

export default function Home() {
  const [s, setS] = useState(initialState);
  const [keySet, setKeySet] = useState(true);
  const [settings, setSettings] = useState(false);
  const [dark, setDark] = useState(false);
  const [code, setCode] = useState(problem.starter);
  const session = useRef<Session | null>(null);

  useEffect(() => {
    const ses = createSession({
      api: fetchApi("", { "X-Nischay-Install": installId() }), // persisted per browser so reloads resume the session
      problem: () => ({ title: problem.title, statement: problem.statement }), // web demo's visible Problem (Two Sum)
      writePseudocode: (steps) =>
        setCode(`${steps.map((x, i) => `# ${i + 1}. ${x}`).join("\n")}\n\n${problem.starter}`),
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

  const restart = () => {
    session.current?.restart();
    setCode(problem.starter);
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
        <Editor
          height="100%"
          defaultLanguage="python"
          value={code}
          onChange={(v) => setCode(v ?? "")}
          theme={dark ? "graphite-dark" : "light"}
          beforeMount={(monaco) =>
            monaco.editor.defineTheme("graphite-dark", { base: "vs-dark", inherit: true, rules: [], colors: { "editor.background": "#19191b" } })
          }
          options={{ minimap: { enabled: false }, fontSize: 13, wordWrap: "on" }}
        />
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
                setCode(problem.starter);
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
                  setCode(problem.starter);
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

        <CoachFeed s={s} session={session.current} />
      </section>
    </main>
  );
}
