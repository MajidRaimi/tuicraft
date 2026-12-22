import Link from "next/link";
import { AGENTS_DOC_HREF, SKILL_COMMAND } from "@/shared/site";
import { CommandStack } from "../install/command-stack";
import { Logo } from "../logos/logo";
import type { LogoKey } from "../logos/logos";
import { HeroPlayer } from "./hero-player";
import { loadHeroRuns } from "./hero-source";

const OPENS_IN: readonly { id: LogoKey; label: string }[] = [
  { id: "rex", label: "Rex" },
  { id: "tmux", label: "tmux" },
  { id: "ghostty", label: "Ghostty, through tmux" },
];

export function Hero() {
  const runs = loadHeroRuns();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-mark" aria-hidden="true" />
            Open source skill and CLI for coding agents
          </p>
          <h1 id="hero-title">
            The pane your agent was missing.
            <span className="cursor" aria-hidden="true" />
          </h1>
        </div>
        <div className="hero-side">
          <p className="lede">
            tuicraft gives your coding agent a live pane beside the session. It shows the plan it is
            following, the state it is watching and the decision it needs from you. Press <kbd>Y</kbd> or pick
            an option, and your answer reaches the session as your next message.
          </p>
          <div className="actions">
            <a className="btn" href="#install">
              Install tuicraft
            </a>
            <Link className="btn btn-quiet" href="/docs/getting-started/">
              Read the docs
            </Link>
          </div>
          <CommandStack commands={[SKILL_COMMAND]} label="Skill install command" />
          <p className="fine">
            Tested with Claude Code, OpenCode and Pi. The CLI runs with <code>bunx tuicraft</code> on Bun 1.3
            or newer, in Rex or tmux. <Link href={AGENTS_DOC_HREF}>See agents</Link>
          </p>
        </div>
      </div>
      <div className="wrap">
        <HeroPlayer runs={runs} />
        <div className="opens">
          <span className="opens-label">Opens beside your agent in</span>
          <ul className="opens-list">
            {OPENS_IN.map((item) => (
              <li key={item.id}>
                <span className="tile">
                  <Logo id={item.id} decorative />
                </span>
                {item.label}
              </li>
            ))}
          </ul>
          <a className="opens-more" href="#works-with">
            WezTerm, Kitty and Zellij in beta
          </a>
        </div>
      </div>
    </section>
  );
}
