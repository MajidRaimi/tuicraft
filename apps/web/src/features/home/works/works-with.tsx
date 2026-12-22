import type { ReactNode } from "react";
import { Logo } from "../logos/logo";
import type { LogoKey } from "../logos/logos";

type Status = "Works" | "Through tmux" | "Beta" | "Plugin" | "CLI";

interface Terminal {
  id: LogoKey;
  name: string;
  status: Status;
  body: ReactNode;
}

const FEATURED: readonly Terminal[] = [
  {
    id: "rex",
    name: "Rex",
    status: "Works",
    body: (
      <>
        Opens the sidecar with Rex's own split and types answers with <code>rex send</code>. Rex is a terminal
        from the team behind Ghostty, and it is built on libghostty. Rex users also get the session tree
        example: every Rex project and its agent sessions as a live tree, each marked working, waiting on you,
        done or failed.
      </>
    ),
  },
  {
    id: "tmux",
    name: "tmux",
    status: "Works",
    body: (
      <>
        <code>tmux split-window</code> opens the pane and <code>tmux send-keys</code> types into it.
        End-to-end tests run inside real tmux in CI on Linux and macOS.
      </>
    ),
  },
  {
    id: "ghostty",
    name: "Ghostty",
    status: "Through tmux",
    body: (
      <>
        There is no Ghostty adapter yet. Start tmux inside Ghostty, run your agent in it, and tuicraft works
        there.
      </>
    ),
  },
];

const BETA: readonly { id: LogoKey; name: string }[] = [
  { id: "wezterm", name: "WezTerm" },
  { id: "kitty", name: "Kitty" },
  { id: "zellij", name: "Zellij" },
];

const CLI_AGENTS: readonly { id: LogoKey; name: string; wordmark: boolean }[] = [
  { id: "codex", name: "Codex", wordmark: true },
  { id: "geminiCli", name: "Gemini CLI", wordmark: false },
  { id: "openCode", name: "OpenCode", wordmark: false },
  { id: "amp", name: "Amp", wordmark: true },
  { id: "cursor", name: "Cursor", wordmark: false },
];

function StatusChip({ status }: { status: Status }) {
  const tone = status === "Works" || status === "Plugin" ? "ok" : status === "Beta" ? "beta" : "via";
  return <span className={`status status-${tone}`}>{status}</span>;
}

export function WorksWith() {
  return (
    <section className="works" id="works-with" aria-labelledby="works-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="works-title">Opens beside your agent in Rex and tmux today.</h2>
          <p className="section-intro">
            tuicraft needs two things from your terminal: a way to open a split next to the agent, and a way
            to type into that pane by its id.
          </p>
        </div>
        <div className="terms">
          {FEATURED.map((terminal) => (
            <article key={terminal.id} className="term-card">
              <div className="tc-head">
                <span className="tile tile-lg">
                  <Logo id={terminal.id} decorative />
                </span>
                <h3>{terminal.name}</h3>
                <StatusChip status={terminal.status} />
              </div>
              <p>{terminal.body}</p>
            </article>
          ))}
          <div className="term-beta">
            <ul className="beta-list">
              {BETA.map((terminal) => (
                <li key={terminal.id}>
                  <span className="tile">
                    <Logo id={terminal.id} decorative />
                  </span>
                  <span className="beta-name">{terminal.name}</span>
                  <StatusChip status="Beta" />
                </li>
              ))}
            </ul>
            <p>
              Written from each terminal's official docs and unit tested, but not yet run against the real
              apps. Kitty needs remote control turned on, and Zellij needs 0.44 or newer. Reports welcome.
            </p>
          </div>
        </div>
        <div className="agents">
          <p className="agents-label">Agents</p>
          <article className="agent-card agent-lead">
            <div className="tc-head">
              <span className="claude-lockup">
                <Logo id="claudeCode" />
              </span>
              <StatusChip status="Plugin" />
            </div>
            <p>
              Install the skill from the plugin marketplace in two commands. It tells the agent when to open
              an app, how to write one, and to wait for your answer.
            </p>
          </article>
          <article className="agent-card agent-cli">
            <div className="tc-head">
              <h3>Any agent that runs shell commands</h3>
              <StatusChip status="CLI" />
            </div>
            <ul className="agent-logos">
              {CLI_AGENTS.map((agent) => (
                <li key={agent.id} data-wordmark={agent.wordmark || undefined}>
                  <Logo id={agent.id} decorative={!agent.wordmark} />
                  {agent.wordmark ? null : <span>{agent.name}</span>}
                </li>
              ))}
            </ul>
            <p>
              The CLI is plain shell commands, and answers arrive as typed input, so any terminal agent can
              open apps and receive answers. The skill folder uses the Agent Skills format for harnesses that
              read it. We have not tested every agent.
            </p>
          </article>
        </div>
        <p className="fallback">
          Somewhere else? <code>bunx tuicraft doctor</code> tells you what it found, and{" "}
          <code>tmux new -s work</code> gets you a supported terminal in any emulator.
        </p>
      </div>
    </section>
  );
}
