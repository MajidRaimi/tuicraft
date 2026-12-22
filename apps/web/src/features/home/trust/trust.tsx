import Link from "next/link";
import { GateLens } from "../machine/gate-lens";

const FACTS = [
  {
    title: "No network calls of its own.",
    body: (
      <>
        The only traffic comes from the <code>http</code> sources and commands you approved.
      </>
    ),
  },
  {
    title: "Your answers go to one pane.",
    body: (
      <>
        Answers are typed into the agent's pane by its id, never into whichever pane has focus. If the
        terminal cannot reach that pane, the send fails and the footer says so.
      </>
    ),
  },
  {
    title: "Text is cleaned before it is typed.",
    body: (
      <>
        Control characters and terminal escape sequences are removed first, so a value cannot press Enter or
        run a second command.
      </>
    ),
  },
] as const;

export function Trust() {
  return (
    <section className="trust" id="trust" aria-labelledby="trust-title">
      <div className="wrap trust-grid">
        <div className="trust-lead">
          <h2 id="trust-title">Nothing runs until you say yes.</h2>
          <p className="body-lg">
            An app can run commands, follow logs, fetch URLs and type into your agent's pane. Before it does
            any of that, the sidecar shows you the full list and waits for <kbd>Y</kbd>.
          </p>
          <GateLens />
          <p className="muted-note">
            tuicraft is not a sandbox. Approving an app runs its commands as you, like any script you run
            yourself, so read the screen before you press <kbd>Y</kbd>, especially for apps you did not write.
          </p>
        </div>
        <div className="trust-facts">
          <dl className="facts">
            <div className="fact fact-lead">
              <dt>You approve once, and any change asks again.</dt>
              <dd>
                The approval is a SHA-256 fingerprint of exactly those items. If one character of a command,
                URL or send text changes, you are asked again. Layout, titles and pushed data sit outside the
                fingerprint, so the agent can keep the app current without sending you back to the trust
                screen.
              </dd>
            </div>
            {FACTS.map((fact) => (
              <div key={fact.title} className="fact">
                <dt>{fact.title}</dt>
                <dd>{fact.body}</dd>
              </div>
            ))}
          </dl>
          <Link className="text-link" href="/docs/trust-and-security/">
            Read the security model
          </Link>
        </div>
      </div>
    </section>
  );
}
