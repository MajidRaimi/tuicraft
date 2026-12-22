import Link from "next/link";
import { AGENTS_DOC_HREF, CLI_CHECK_COMMAND, CLI_INSTALL_COMMAND, SKILLS_CLI_URL } from "@/shared/site";
import { CommandStack } from "./command-stack";
import { SkillPicker } from "./skill-picker";

const REQUIREMENTS = [
  "macOS or Linux",
  "Bun 1.3 or newer",
  "Rex or tmux",
  "An agent that runs shell commands",
] as const;

const ASKS = [
  "Plan this refactor and keep the plan open next to us.",
  "Open a dashboard of this repo's branches and recent commits.",
  "Show me the options for the cache layer side by side and let me pick.",
] as const;

export function Install() {
  return (
    <section className="install" id="install" aria-labelledby="install-title">
      <div className="wrap install-grid">
        <div className="install-head">
          <h2 id="install-title">Install the CLI, then the skill.</h2>
          <ul className="req" aria-label="Requirements">
            {REQUIREMENTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <ol className="install-steps">
          <li>
            <h3>Install the CLI from npm</h3>
            <p>
              The CLI is on npm as <code>tuicraft</code>. Install it globally, or let <code>bunx</code> run it
              without an install. Then check the terminal you are in.
            </p>
            <CommandStack commands={[CLI_INSTALL_COMMAND, CLI_CHECK_COMMAND]} label="CLI command" />
            <p className="under">
              <code>doctor</code> ends with <code>ready</code> when a sidecar can open in this terminal.
            </p>
          </li>
          <li>
            <h3>Add the skill to your agent</h3>
            <p>
              The skill tells your agent when to open an app, how to write one, and to wait for your answer.
              The open <a href={SKILLS_CLI_URL}>skills CLI</a> installs it for the agents you pick. Claude
              Code can load it as a plugin instead.
            </p>
            <SkillPicker />
            <p className="under">
              Claude Code, OpenCode and Pi are tested end to end. Codex, Gemini CLI, Amp, Cursor and others
              should work the same way, and are not tested yet.{" "}
              <Link href={AGENTS_DOC_HREF}>Agents guide</Link>
            </p>
          </li>
          <li>
            <h3>Ask for something</h3>
            <p>In your agent session, try one of these:</p>
            <ul className="asks">
              {ASKS.map((ask) => (
                <li key={ask}>{ask}</li>
              ))}
            </ul>
          </li>
        </ol>
      </div>
    </section>
  );
}
