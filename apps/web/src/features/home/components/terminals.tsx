import { IconAppWindow, IconCircleCheck, IconLoader2, IconRobot, IconTerminal2 } from "@tabler/icons-react";
import Link from "next/link";
import { Section } from "@/shared/ui/section";

const TERMINALS = [
  { name: "Rex", status: "works", note: "Splits with rex split, types with rex send." },
  { name: "tmux", status: "works", note: "Splits with split-window, types with send-keys by pane id." },
  { name: "WezTerm", status: "in progress", note: "Adapter written, not yet verified end to end." },
  { name: "Kitty", status: "in progress", note: "Adapter written. Needs remote control turned on." },
  { name: "Zellij", status: "in progress", note: "Adapter written. Needs Zellij 0.44 or newer." },
] as const;

const AGENTS = [
  {
    name: "Claude Code",
    note: "Install the plugin and the agent learns the spec, opens apps when they help, and pushes updates as it works.",
  },
  {
    name: "Codex and other agents",
    note: "Answers are typed into the agent's pane like keyboard input, so any agent in a terminal pane receives them. The same skill folder works in harnesses that read Agent Skills.",
  },
] as const;

export function Terminals() {
  return (
    <Section
      id="terminals"
      title="It opens where your agent already runs"
      intro="tuicraft needs a terminal that can open a split and type into a pane by id. It never types into whichever pane happens to be focused."
      className="py-20"
    >
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <IconTerminal2 size={18} stroke={1.75} aria-hidden />
            Terminals and multiplexers
          </h3>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {TERMINALS.map((terminal) => (
              <li
                key={terminal.name}
                className="grid grid-cols-[6.5rem_1fr] gap-4 py-3.5 sm:grid-cols-[6.5rem_8.5rem_1fr]"
              >
                <span className="font-bold">{terminal.name}</span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs ${terminal.status === "works" ? "text-ink" : "text-muted"}`}
                >
                  {terminal.status === "works" ? (
                    <IconCircleCheck size={15} stroke={2} className="text-spark" aria-hidden />
                  ) : (
                    <IconLoader2 size={15} stroke={1.75} aria-hidden />
                  )}
                  {terminal.status === "works" ? "Works today" : "In progress"}
                </span>
                <span className="col-span-2 text-sm leading-relaxed text-soft sm:col-span-1">
                  {terminal.note}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            In any other terminal, start tmux first and run the agent inside it.{" "}
            <Link
              href="/docs/terminals/"
              className="text-ink underline decoration-spark decoration-[1.5px] underline-offset-4"
            >
              Terminal details
            </Link>
          </p>
        </div>
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <IconRobot size={18} stroke={1.75} aria-hidden />
            Agents
          </h3>
          <ul className="mt-4 space-y-6">
            {AGENTS.map((agent) => (
              <li key={agent.name} className="grid grid-cols-[1.5rem_1fr] gap-3">
                <IconAppWindow size={18} stroke={1.75} className="mt-0.5 text-muted" aria-hidden />
                <div>
                  <p className="font-bold">{agent.name}</p>
                  <p className="mt-1 text-sm leading-relaxed text-soft">{agent.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
