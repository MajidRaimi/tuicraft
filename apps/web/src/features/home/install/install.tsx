import { CLI_COMMANDS, PLUGIN_COMMANDS } from "@/shared/site";
import { CommandChip } from "@/shared/ui/command-chip";

const REQUIREMENTS = ["macOS or Linux", "Bun 1.3 or newer", "Rex or tmux"] as const;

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
          <h2 id="install-title">Install the skill, then the CLI.</h2>
          <ul className="req" aria-label="Requirements">
            {REQUIREMENTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <ol className="install-steps">
          <li>
            <h3>Add the skill to Claude Code</h3>
            <CommandChip commands={PLUGIN_COMMANDS} label="Plugin install commands" />
            <p className="under">
              Using another agent? Point it at <code>plugin/skills/tuicraft</code> in the repo.
            </p>
          </li>
          <li>
            <h3>Run the CLI with Bun</h3>
            <p>
              The CLI is on npm as <code>tuicraft</code>, and <code>bunx</code> runs it without a global
              install. It needs Bun 1.3 or newer.
            </p>
            <CommandChip commands={CLI_COMMANDS} label="CLI check command" />
            <p className="under">
              <code>doctor</code> ends with <code>ready</code> when a sidecar can open in this terminal.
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
