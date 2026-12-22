import Link from "next/link";
import type { ReactNode } from "react";
import { AGENTS_DOC_HREF, SKILLS_CLI_URL } from "@/shared/site";
import { Logo } from "../logos/logo";
import type { LogoKey } from "../logos/logos";

type Status = "Works" | "Through tmux" | "Beta" | "Tested";

interface Card {
  id: LogoKey;
  name: string;
  status: Status;
  body: ReactNode;
}

const TESTED_AGENTS: readonly Card[] = [
  {
    id: "claudeSpark",
    name: "Claude Code",
    status: "Tested",
    body: (
      <>
        Install the skill with the skills CLI, or load it as a plugin from the marketplace in two commands
        typed into a Claude Code session.
      </>
    ),
  },
  {
    id: "openCode",
    name: "OpenCode",
    status: "Tested",
    body: (
      <>
        Reads the skill from <code>.agents/skills</code>, where <code>npx skills add</code> puts it with{" "}
        <code>-a opencode</code>.
      </>
    ),
  },
  {
    id: "pi",
    name: "Pi",
    status: "Tested",
    body: (
      <>
        The agent from <a href="https://pi.dev">pi.dev</a>. Reads the skill from <code>.agents/skills</code>,
        where <code>npx skills add</code> puts it with <code>-a pi</code>.
      </>
    ),
  },
];

const FEATURED: readonly Card[] = [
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

const SKILLS_CLI_AGENTS = [
  "Codex",
  "Gemini CLI",
  "Amp",
  "Cursor",
  "GitHub Copilot",
  "Goose",
  "Cline",
  "Zed",
] as const;

function StatusChip({ status }: { status: Status }) {
  const tone = status === "Works" || status === "Tested" ? "ok" : status === "Beta" ? "beta" : "via";
  return <span className={`status status-${tone}`}>{status}</span>;
}

function FeatureCard({ card }: { card: Card }) {
  return (
    <article className="term-card">
      <div className="tc-head">
        <span className="tile tile-lg">
          <Logo id={card.id} decorative />
        </span>
        <h3>{card.name}</h3>
        <StatusChip status={card.status} />
      </div>
      <p>{card.body}</p>
    </article>
  );
}

function SkillsCliAgents() {
  return (
    <article className="agent-card agent-cli">
      <div className="tc-head">
        <h3>Every other agent the skills CLI supports</h3>
      </div>
      <ul className="agent-names">
        {SKILLS_CLI_AGENTS.map((name) => (
          <li key={name}>{name}</li>
        ))}
        <li className="agent-more">and more</li>
      </ul>
      <p>
        These should work for the same reason the tested ones do: tuicraft is driven by shell commands, and
        your answers arrive as typed input. They are not tested yet, and reports are welcome.
      </p>
      <p className="agent-links">
        <a href={SKILLS_CLI_URL}>skills.sh</a>
        <Link href={AGENTS_DOC_HREF}>Agents guide</Link>
      </p>
    </article>
  );
}

export function WorksWith() {
  return (
    <section className="works" id="works-with" aria-labelledby="works-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="works-title">Works with your agent, in a terminal it can split.</h2>
          <p className="section-intro">
            tuicraft is not tied to one agent. The skill tells the agent to run shell commands, and your
            answers are typed into its pane. Any agent that runs in a terminal and accepts typed input can use
            it.
          </p>
        </div>
        <div className="works-group">
          <p className="agents-label">Agents</p>
          <p className="group-note">
            Tested end to end: each one read the skill, opened a plan with an approve block, received the
            approval typed into its prompt, and made the change.
          </p>
          <div className="terms">
            {TESTED_AGENTS.map((agent) => (
              <FeatureCard key={agent.id} card={agent} />
            ))}
          </div>
          <SkillsCliAgents />
        </div>
        <div className="works-group">
          <p className="agents-label">Terminals</p>
          <p className="group-note">
            tuicraft needs two things from your terminal: a way to open a split next to the agent, and a way
            to type into that pane by its id.
          </p>
          <div className="terms">
            {FEATURED.map((terminal) => (
              <FeatureCard key={terminal.id} card={terminal} />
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
        </div>
        <p className="fallback">
          Somewhere else? <code>bunx tuicraft doctor</code> tells you what it found, and{" "}
          <code>tmux new -s work</code> gets you a supported terminal in any emulator.
        </p>
      </div>
    </section>
  );
}
