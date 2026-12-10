"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { problem } from "@/lib/problem";
import { LANGUAGES, type Language, type Script } from "@/lib/languages";
import { bindSpaceKey, createSession, fetchApi, initialState, stageOf, type Session } from "@/lib/session";

const Editor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

// WhatsApp-style dots: someone is speaking or thinking. Visual only: the status line below the feed announces it.
const Typing = ({ who }: { who: "you" | "nischay" }) => (
  <div className={`card ${who} typing`} aria-hidden="true">
    <span className="dots">
      <i />
      <i />
      <i />
    </span>
  </div>
);

export default function Home() {
  const [s, setS] = useState(initialState);
  const [keySet, setKeySet] = useState(true);
  const [code, setCode] = useState(problem.starter);
  const session = useRef<Session | null>(null);
  const feed = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ses = createSession({
      api: fetchApi("", { "X-Nischay-Install": crypto.randomUUID() }), // per page load, so the cost log groups a demo session (ADR 0013)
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
    fetch("/api/coach").then((r) => r.json()).then((d) => setKeySet(d.keySet)).catch(() => {});
  }, []);

  useEffect(() => {
    feed.current?.scrollTo({ top: feed.current.scrollHeight });
  }, [s.cards, s.talking, s.busy]);

  const restart = () => {
    session.current?.restart();
    setCode(problem.starter);
  };
  const stop = () => session.current?.micUp();
  const listen = (text: string, english?: boolean) => (
    <button className="speak" disabled={s.voiceLoading === text} onClick={() => session.current?.say(text, english)}>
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
        <Editor
          height="100%"
          defaultLanguage="python"
          value={code}
          onChange={(v) => setCode(v ?? "")}
          options={{ minimap: { enabled: false }, fontSize: 14, wordWrap: "on" }}
        />
      </section>

      <section className="panel coach">
        <header>
          <strong>Nischay</strong>
          <select
            className="chip"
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
          {s.language !== "english" && (
            <select
              className="chip"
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
          )}
          <label className="chip">
            <input type="checkbox" checked={s.handsFree} onChange={(e) => session.current?.setHandsFree(e.target.checked)} />{" "}
            {s.ui.handsFree}
          </label>
          <button className="link" onClick={restart}>
            {s.ui.startOver}
          </button>
        </header>
        <ol className="stages">
          {s.ui.stages.map((label, i) => {
            const at = stageOf(s.phase);
            return (
              <li key={label} className={i < at ? "past" : i === at ? "now" : ""} aria-current={i === at ? "step" : undefined}>
                {label}
              </li>
            );
          })}
        </ol>
        {!keySet &&<p className="banner">GEMINI_API_KEY not set. Voice input works, coaching is off.</p>}

        <div className="feed" ref={feed} aria-live="polite">
          {s.cards.map((c, i) => (
            <div key={i} className={`card ${c.who}`}>
              {c.title && <h3>{c.title}</h3>}
              <p>{c.text}</p>
              {c.speak && listen(c.say ?? c.text, c.english)}
              {c.extra && (
                <>
                  <p>{c.extra.text}</p>
                  {listen(c.extra.text, true)}
                </>
              )}
            </div>
          ))}
          {s.talking && <Typing who="you" />}
          {s.busy && <Typing who="nischay" />}
        </div>
        {/* always mounted, so screen readers announce the text changing (a region added already filled often isn't read) */}
        <p className="sr-only" role="status">
          {s.listening ? s.ui.listening : s.busy ? s.ui.thinking : ""}
        </p>

        <div className="actions">
          {s.phase === "confirm" && !s.busy && (
            <>
              <button onClick={() => session.current?.accept()}>{s.ui.confirmYes}</button>
              <button onClick={() => session.current?.reject()}>{s.ui.confirmNo}</button>
            </>
          )}
          {s.phase === "gap" && !s.busy && <button onClick={() => session.current?.askHint()}>{s.ui.askHint}</button>}
        </div>

        <button
          className={`mic ${s.listening ? "on" : s.speaking ? "speaking" : ""}`}
          aria-pressed={s.listening}
          disabled={s.busy}
          onPointerDown={() => session.current?.micDown()}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onContextMenu={(e) => e.preventDefault()}
        >
          {s.listening ? s.ui.listening : s.speaking ? s.ui.speaking : s.busy ? "…" : s.handsFree ? s.ui.tap : s.ui.hold}
          <small>{s.handsFree ? s.ui.tapSpace : s.ui.holdSpace}</small>
        </button>
      </section>
    </main>
  );
}
