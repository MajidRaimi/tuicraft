import type { ReactNode } from "react";
import { PLUGIN_COMMANDS, SKILL_COMMAND } from "@/shared/site";
import type { LogoKey } from "../logos/logos";

export interface SkillOption {
  id: string;
  label: string;
  logo: LogoKey | null;
  title: string;
  commands: readonly string[];
  commandLabel: string;
  note: ReactNode;
}

export const SKILL_OPTIONS: readonly SkillOption[] = [
  {
    id: "any",
    label: "Any agent",
    logo: null,
    title: "Add the skill with the skills CLI",
    commands: [SKILL_COMMAND],
    commandLabel: "skills CLI command",
    note: (
      <>
        It asks which agents to install for. <code>-a &lt;agent&gt;</code> picks them, <code>-g</code>{" "}
        installs globally.
      </>
    ),
  },
  {
    id: "claude-code",
    label: "Claude Code",
    logo: "claudeSpark",
    title: "Add the plugin, inside Claude Code",
    commands: PLUGIN_COMMANDS,
    commandLabel: "Claude Code plugin command",
    note: (
      <>
        Type both in a Claude Code session. The skills CLI command under Any agent works for Claude Code too.
      </>
    ),
  },
  {
    id: "opencode",
    label: "OpenCode",
    logo: "openCode",
    title: "Add the skill for OpenCode",
    commands: [`${SKILL_COMMAND} -a opencode`],
    commandLabel: "OpenCode skill command",
    note: (
      <>
        OpenCode reads it from <code>.agents/skills</code>. Tested end to end.
      </>
    ),
  },
  {
    id: "pi",
    label: "Pi",
    logo: "pi",
    title: "Add the skill for Pi",
    commands: [`${SKILL_COMMAND} -a pi`],
    commandLabel: "Pi skill command",
    note: (
      <>
        Pi reads it from <code>.agents/skills</code>. Tested end to end.
      </>
    ),
  },
];
