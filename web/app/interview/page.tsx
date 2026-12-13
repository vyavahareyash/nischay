"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { INTERVIEWERS, ROLES, type Interviewer, type InterviewReport } from "@/lib/interview";
import { LANGUAGES, isLanguage, type Language, type Script } from "@/lib/languages";
import { addReport, loadProjects, savePitch, type SavedProject } from "@/lib/projects";
import { bindSpaceKey, createSession, initialState, stageOf, type Session } from "@/lib/session";
import CoachFeed, { Icon } from "../CoachFeed";
import { useAccessCode } from "../AccessCode";

const SETTINGS = "M20 7h-9M14 17H5M20 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z";
const RESTART = "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5";
const STAGES = ["Story", "Language", "Depth"];
const NEW = "new";
const OTHER = "other";
const LANGUAGE_KEY = "nischay.language"; // the key the home page and the session use

type Config = { role: string; interviewer: Interviewer; projectId: string };

export default function InterviewPage() {
  const access = useAccessCode();
  const [s, setS] = useState(initialState);
  const [ses, setSes] = useState<Session | null>(null);
  const [settings, setSettings] = useState(false);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [projectId, setProjectId] = useState(NEW);
  const [roleChoice, setRoleChoice] = useState<string>(ROLES[0]);
  const [otherRole, setOtherRole] = useState("");
  const [interviewer, setInterviewer] = useState<Interviewer>("friendly");
  const [language, setLanguage] = useState<Language>("hinglish");
  const [title, setTitle] = useState("");
  const [lastOverall, setLastOverall] = useState<number | null>(null);
  // What the running session was started with, and the Pitch saved since: Start over restarts from them.
  const config = useRef<Config | null>(null);
  const saved = useRef<{ id: string; title: string; pitch: string; storyScore: number } | null>(null);
  const gen = useRef(0); // a replaced session's late updates are ignored

  useEffect(() => {
    setProjects(loadProjects());
    try {
      const l = localStorage.getItem(LANGUAGE_KEY);
      if (isLanguage(l)) setLanguage(l);
    } catch {}
  }, []);

  useEffect(() => {
    if (!ses) return;
    const unbind = bindSpaceKey(ses);
    return () => {
      unbind();
      ses.dispose();
    };
  }, [ses]);

  const role = roleChoice === OTHER ? otherRole.trim() : roleChoice;

  // retell: a saved Project goes back through Story; saved.current keeps its id, so the new Pitch updates the same entry.
  function begin(c: Config, retell = false) {
    const id = ++gen.current;
    config.current = c;
    const prev = saved.current;
    const next = createSession({
      api: access.api,
      problem: () => undefined,
      writePseudocode: () => {},
      interview: { role: c.role, interviewer: c.interviewer, saved: prev && !retell ? { pitch: prev.pitch, storyScore: prev.storyScore } : undefined },
      onChange: (st) => id === gen.current && setS(st),
      onPitch: (p) => {
        if (id !== gen.current) return;
        const pid = savePitch({ id: saved.current?.id, title: p.title, description: p.description, pitch: p.pitch, storyScore: p.storyScore });
        saved.current = { id: pid, title: p.title, pitch: p.pitch, storyScore: p.storyScore };
        setTitle(p.title);
      },
      onReport: (r) => {
        if (id !== gen.current) return;
        const pid = saved.current?.id;
        if (!pid) return;
        setLastOverall(loadProjects().find((x) => x.id === pid)?.reports.at(-1)?.overall ?? null);
        addReport(pid, r);
      },
    });
    setS(next.state);
    setSes(next);
  }

  function start(retell = false) {
    const p = projects.find((x) => x.id === projectId);
    saved.current = p ? { id: p.id, title: p.title, pitch: p.pitch, storyScore: p.storyScore } : null;
    setTitle(p?.title ?? "");
    setLastOverall(null);
    begin({ role, interviewer, projectId }, retell);
  }

  // A Project saved mid-session is a saved Project from here on, so it restarts at the Model Explanation.
  const startOver = () => config.current && begin(config.current);

  const newSession = () => {
    gen.current++;
    saved.current = null;
    setSes(null);
    setS(initialState);
    setProjects(loadProjects());
    setProjectId(NEW);
  };

  const report = s.report;
  if (!ses) {
    return (
      <main className="app solo">
        <section className="panel setup">
          <h1>Project interview</h1>
          <p>Describe a project you built, then practise the questions an interviewer would ask.</p>
          {!access.keySet && <p className="banner">GEMINI_API_KEY not set. Voice input works, coaching is off.</p>}
          {access.gate}
          <label>
            <span>Project</span>
            <select aria-label="Project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value={NEW}>New project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Role</span>
            <select aria-label="Role" value={roleChoice} onChange={(e) => setRoleChoice(e.target.value)}>
              {ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
              <option value={OTHER}>Other</option>
            </select>
          </label>
          {roleChoice === OTHER && <input aria-label="Your role" maxLength={60} value={otherRole} onChange={(e) => setOtherRole(e.target.value)} />}
          <label>
            <span>Interviewer</span>
            <select aria-label="Interviewer" value={interviewer} onChange={(e) => setInterviewer(e.target.value as Interviewer)}>
              {Object.entries(INTERVIEWERS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Language Mix</span>
            <select
              aria-label="Language Mix"
              value={language}
              onChange={(e) => {
                const l = e.target.value as Language;
                setLanguage(l);
                try {
                  localStorage.setItem(LANGUAGE_KEY, l);
                } catch {} // the choice just isn't remembered
              }}
            >
              {Object.entries(LANGUAGES).map(([k, l]) => (
                <option key={k} value={k}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <button className="start" disabled={!role || access.locked} onClick={() => start()}>
            Start
          </button>
          {projectId !== NEW && (
            <button disabled={!role || access.locked} onClick={() => start(true)}>
              Retell this project
            </button>
          )}
          {access.change}
          <p>
            <Link href="/">Back to the coding practice</Link>
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className={`app solo ${report ? "withReport" : ""}`}>
      <section className="panel coach">
        <header>
          <strong>Nischay</strong>
          <span className="chip">
            <span className="mark" aria-hidden="true">
              {LANGUAGES[s.language].mark}
            </span>
            <span>
              {config.current?.role} · {INTERVIEWERS[config.current?.interviewer ?? "friendly"]}
            </span>
          </span>
          <span className="tools">
            <button onClick={newSession}>New session</button>
            <button
              className="icon"
              aria-label="Settings"
              aria-expanded={settings}
              aria-controls="settings-row"
              onClick={() => setSettings(!settings)}
            >
              <Icon d={SETTINGS} />
            </button>
            <button className="icon" aria-label={s.ui.startOver} title={s.ui.startOver} onClick={startOver}>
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
                  ses.setScript(e.target.value as Script); // saves the choice; it restarts like the coding page does
                  startOver(); // the page's restart, so a Pitch saved this session isn't lost
                }}
              >
                <option value="native">{s.ui.native}</option>
                <option value="roman">{s.ui.roman}</option>
              </select>
            </label>
          )}
          <label className="switch">
            <span>{s.ui.handsFree}</span>
            <input type="checkbox" role="switch" checked={s.handsFree} onChange={(e) => ses.setHandsFree(e.target.checked)} />
          </label>
          {access.change}
        </div>
        <ol className="stages">
          {STAGES.map((label, i) => {
            const at = stageOf(s.phase);
            return (
              <li key={label} className={i < at ? "past" : i === at ? "now" : ""} aria-current={i === at ? "step" : undefined}>
                <span>{label}</span>
              </li>
            );
          })}
        </ol>
        {!access.keySet && <p className="banner">GEMINI_API_KEY not set. Voice input works, coaching is off.</p>}
        {access.gate ?? <CoachFeed s={s} session={ses} />}
      </section>

      {report && <Report r={report} title={title} last={lastOverall} />}
    </main>
  );
}

function Report({ r, title, last }: { r: InterviewReport; title: string; last: number | null }) {
  return (
    <section className="panel report" aria-label="Interview Report">
      <h2>Interview Report</h2>
      <p className="meta">
        {title ? `${title} · ` : ""}
        {r.role} · {INTERVIEWERS[r.interviewer]} · {r.date}
      </p>
      <h3>Your Pitch</h3>
      <p>{r.pitch}</p>
      <p className="meta">Pitch say-back {r.pitchScore}/5</p>
      <ol className="questions">
        {r.questions.map((q, i) => (
          <li key={i}>
            <strong>{q.question}</strong>
            <span className="meta">
              content {q.content}/5 · say-back {q.sayBack}/5
            </span>
            <span>Strength: {q.strength}</span>
            <span>Improve: {q.improve}</span>
          </li>
        ))}
      </ol>
      <p className="total">
        Story {r.story} · Language {r.language} · Depth {r.depth} → Overall {r.overall}
        {last !== null && <span className="meta"> (last time {last})</span>}
      </p>
      <p className="total">Work on: {r.workOn}</p>
    </section>
  );
}
