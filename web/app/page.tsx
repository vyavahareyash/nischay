import Link from "next/link";
import { Bricolage_Grotesque } from "next/font/google";

// The README banner's wordmark face (.github/banner.svg)
const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700", "800"] });

export default function Landing() {
  return (
    <main className="landing">
      <header className="hero">
        <div className="wrap">
          <h1 className={display.className}>Nischay</h1>
          <p className={`tagline ${display.className}`}>
            From I think to <strong>I&apos;m sure</strong>.
          </p>
          <p className="sub">Think in your language. Interview in English.</p>
          <p className="word">निश्चय · நிச்சயம் · నిశ్చయం · ನಿಶ್ಚಯ · নিশ্চয় · nischay</p>
          <p className="meaning">
            Explain your approach out loud in Hinglish, Tanglish or any mix. Nischay restates what it heard, then shows you how to
            say it in interview English.
          </p>
        </div>
      </header>

      <div className="wrap">
        <div className="rule" aria-hidden="true">
          <span>हि</span>
        </div>
        <h2 className={display.className}>What do you want to practise?</h2>

        <nav className="paths" aria-label="Practice">
          <Link className="path" href="/coding">
            <span className="what">
              <strong className={display.className}>Coding practice</strong>
              <span>Talk through Two Sum. Your approach lands in the editor as pseudocode, then you say it back in English.</span>
            </span>
            <pre className="peek" aria-hidden="true">
              {"# 1. map = {} (number -> index)\n# 2. for each x: need = target - x\n# 3. need in map? return both"}
            </pre>
          </Link>
          <Link className="path" href="/interview">
            <span className="what">
              <strong className={display.className}>Project interview</strong>
              <span>Describe a project you built, then answer the follow-up questions an interviewer would ask.</span>
            </span>
            <span className="peek quote" aria-hidden="true">
              Why did you choose Postgres here, and what would break first at ten times the traffic?
            </span>
          </Link>
        </nav>

        <p className="foot">
          Free and <a href="https://github.com/vyavahareyash/nischay">open source</a>. Works in Chrome and Edge.
        </p>
      </div>
    </main>
  );
}
