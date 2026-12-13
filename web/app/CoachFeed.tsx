"use client";

import { useEffect, useRef } from "react";
import { LANGUAGES } from "@/lib/languages";
import { actionsOf, micLabel, type Session, type State } from "@/lib/session";

// Stroke icons, the panel's set (extension/src/content.ts)
export const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
const MIC = "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v3";
const VOLUME = "M11 5 6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07";
const PAUSE = "M9 5v14M15 5v14";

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

// The cards feed, action buttons and mic bar, shared by the coding page and /interview.
export default function CoachFeed({ s, session }: { s: State; session: Session | null }) {
  const feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    feed.current?.scrollTo({ top: feed.current.scrollHeight });
  }, [s.cards, s.talking, s.busy, s.phase]); // phase: the action buttons shrink the feed

  const stop = () => session?.micUp();
  const mark = LANGUAGES[s.language].mark;
  const listen = (text: string, english?: boolean) => (
    <button className="speak" disabled={s.voiceLoading === text} onClick={() => session?.say(text, english)}>
      <Icon d={VOLUME} />
      {s.voiceLoading === text ? s.ui.voiceLoading : s.ui.listen}
    </button>
  );

  return (
    <>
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
                      <strong className="approach-name">{j + 1}. {a.name}</strong>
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
            {c.speakable && (c.say ?? c.text).trim() && listen(c.say ?? c.text, c.english)}
            {c.extra && (
              <>
                <p>{c.extra.text}</p>
                {listen(c.extra.text, true)}
              </>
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
          <button key={a.run} onClick={() => session?.[a.run]()}>
            {a.label}
          </button>
        ))}
      </div>

      <div className="bar">
        <button
          className={`mic ${s.listening ? "on" : s.speaking ? "speaking" : ""}`}
          aria-pressed={s.listening}
          disabled={s.busy && !(s.handsFree && s.speaking) /* Hands-free: a press while the reply's voice plays interrupts it */}
          onPointerDown={() => session?.micDown()}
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
          <button className="pause" aria-label={s.ui.pause} title={s.ui.pause} onClick={() => session?.pauseHandsFree()}>
            <Icon d={PAUSE} />
          </button>
        )}
      </div>
    </>
  );
}
