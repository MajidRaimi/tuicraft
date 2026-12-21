import { IconInfoCircle } from "@tabler/icons-react";
import Link from "next/link";
import { PLUGIN_COMMANDS, SOURCE_INSTALL_COMMANDS } from "@/shared/site";
import { CommandLine } from "@/shared/ui/command-line";
import { Section } from "@/shared/ui/section";

export function Install() {
  return (
    <Section
      id="install"
      title="Install"
      intro="You need Bun 1.3 or newer, and a session inside Rex or tmux."
      className="py-20"
    >
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h3 className="font-bold">The Claude Code plugin</h3>
          <p className="mt-2 text-sm leading-relaxed text-soft">
            Run these in a Claude Code session. The plugin adds the tuicraft skill, which teaches the agent
            the app format and when to open one.
          </p>
          <div className="mt-5">
            <div className="space-y-2">
              {PLUGIN_COMMANDS.map((command) => (
                <CommandLine key={command} commands={[command]} prompt="" />
              ))}
            </div>
          </div>
        </div>
        <div>
          <h3 className="font-bold">The CLI</h3>
          <p className="mt-2 text-sm leading-relaxed text-soft">
            Run it from a clone for now. The alias makes the commands on this site work as written, and
            tuicraft doctor reports the terminal it found and the pane where answers will be typed.
          </p>
          <div className="mt-5">
            <CommandLine commands={SOURCE_INSTALL_COMMANDS} />
          </div>
          <p className="mt-4 flex gap-2 text-sm leading-relaxed text-muted">
            <IconInfoCircle size={18} stroke={1.75} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              The npm package is coming soon. Once it is published,{" "}
              <code className="text-ink">bunx tuicraft</code> will run it without a clone.
            </span>
          </p>
        </div>
      </div>
      <p className="mt-12 text-sm leading-relaxed text-soft">
        Next:{" "}
        <Link
          href="/docs/getting-started/"
          className="font-medium text-ink underline decoration-spark decoration-[1.5px] underline-offset-4"
        >
          open your first app in 30 seconds
        </Link>
        .
      </p>
    </Section>
  );
}
