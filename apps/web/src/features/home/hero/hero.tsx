import Link from "next/link";
import { PLUGIN_COMMANDS } from "@/shared/site";
import { CommandChip } from "@/shared/ui/command-chip";
import { Logo } from "../logos/logo";
import type { LogoKey } from "../logos/logos";
import { HeroPlayer } from "./hero-player";
import { loadHeroReel } from "./hero-source";

const OPENS_IN: readonly { id: LogoKey; label: string }[] = [
  { id: "rex", label: "Rex" },
  { id: "tmux", label: "tmux" },
  { id: "ghostty", label: "Ghostty, through tmux" },
];

export function Hero() {
  const reel = loadHeroReel();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-mark" aria-hidden="true" />
            Open source skill and CLI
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
            <Link className="btn" href="#install">
              Add it to Claude Code
            </Link>
            <Link className="btn btn-quiet" href="/docs/getting-started/">
              Read the docs
            </Link>
          </div>
          <CommandChip commands={PLUGIN_COMMANDS} label="Plugin install commands" />
          <p className="fine">Open source, MIT. Needs Bun 1.3 or newer and Rex or tmux.</p>
        </div>
      </div>
      <div className="wrap">
        <HeroPlayer
          reel={reel}
          caption={
            <>
              Recorded in tmux from a real {reel.agentLabel} run: {reel.agentLabel} on the left, the tuicraft
              sidecar on the right. Long waits are shortened; the frames and their order are real. It starts
              and ends on the last frame, with every step done.
            </>
          }
        />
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
