import { Reveal } from "@/shared/ui/reveal";
import { ProblemStory } from "./problem-story";

interface TranscriptLine {
  text: string;
  pick?: "plan" | "fail" | "ask";
}

const TRANSCRIPT: readonly TranscriptLine[] = [
  { text: "Reading the repository layout before I change anything." },
  { text: "The server entry point is src/server.ts." },
  { text: "1. Read the current auth flow", pick: "plan" },
  { text: "2. Add the OAuth provider behind a flag" },
  { text: "3. Migrate existing sessions" },
  { text: "Starting with step 1. Opening src/auth/session.ts." },
  { text: "The session cookie is signed with a key from env." },
  { text: "Updated src/auth/provider.ts." },
  { text: "Running the test suite to check nothing else moved." },
  { text: "✓ auth.test.ts > signs a session" },
  { text: "✓ auth.test.ts > rejects an expired token" },
  { text: "✕ cart.test.ts > applies the discount", pick: "fail" },
  { text: "The failure looks unrelated to this change, but I will" },
  { text: "look at it after the migration step." },
  { text: "Migrating sessions in small batches." },
  { text: "Phase 1 is done and the flag is off by default." },
  { text: "Phase 2 turns the flag on for every user. It is the" },
  { text: "step that cannot be undone without a migration." },
  { text: "Should I ship phase 2 now?", pick: "ask" },
];

const PICKED = TRANSCRIPT.filter((line) => line.pick);

export function Problem() {
  return (
    <ProblemStory labelledBy="problem-title">
      <div className="wrap problem-grid">
        <div className="problem-copy">
          <h2 id="problem-title">Everything your agent does ends up in one long scroll.</h2>
          <p>
            The plan was in its third message, and the test that failed scrolled off the top a while ago. The
            question it needs you to answer sits in the last sentence of a long reply, and you answer it by
            typing a paragraph back.
          </p>
          <p className="punch">You can read a transcript, but you cannot glance at one.</p>
          <p>So you either follow every line or look away and hope it went the way you meant.</p>
        </div>
        <Reveal as="figure" className="problem-figure">
          <figcaption className="problem-label">Illustration</figcaption>
          <div className="scroll-col" aria-hidden="true" data-story-column>
            <div className="scroll-track" data-story-track>
              {TRANSCRIPT.map((line) => (
                <p
                  key={line.text}
                  className={line.pick ? "hl" : undefined}
                  data-story-hot={line.pick ? true : undefined}
                >
                  {line.text}
                </p>
              ))}
            </div>
          </div>
          <div className="landing-pane" aria-hidden="true" data-story-pane>
            <span className="landing-bar">
              <i />
              <i />
              <i />
            </span>
            <ul className="landing-lines">
              {PICKED.map((line) => (
                <li key={line.text} data-pick={line.pick} data-story-slot>
                  {line.text}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </ProblemStory>
  );
}
