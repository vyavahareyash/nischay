import Link from "next/link";

export default function Landing() {
  return (
    <main className="app solo">
      <section className="panel setup">
        <h1>Nischay</h1>
        <p>
          Explain your thinking in Hinglish or another Indian language mix, the way you think it. Nischay coaches you to say the
          same thing in clear interview English.
        </p>
        <nav className="paths" aria-label="Practice">
          <Link className="path" href="/coding">
            <strong>Coding practice</strong>
            <span>Talk through a coding problem (Two Sum), from your approach to the pseudocode.</span>
          </Link>
          <Link className="path" href="/interview">
            <strong>Project interview</strong>
            <span>Describe a project you built and practise the questions an interviewer would ask.</span>
          </Link>
        </nav>
      </section>
    </main>
  );
}
