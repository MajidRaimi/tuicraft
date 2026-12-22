import {
  CLI_INSTALL_COMMAND,
  NPM_URL,
  PLUGIN_COMMANDS,
  REPO_URL,
  SITE_NAME,
  SITE_SUMMARY,
  SKILL_COMMAND,
  SKILLS_PAGE_URL,
} from "../site";
import type { LlmsSection } from "./llms-txt";
import { absoluteUrl } from "./schema";

const pluginSteps = PLUGIN_COMMANDS.map((command) => `\`${command}\``).join(", then ");

export const SITE_LLMS_INTRO = {
  title: SITE_NAME,
  summary: SITE_SUMMARY,
  details: [
    `Install the CLI with \`${CLI_INSTALL_COMMAND}\`, or run it without installing as \`bunx tuicraft\`. It needs Bun 1.3 or newer on macOS or Linux.`,
    `Install the agent skill with \`${SKILL_COMMAND}\`. In Claude Code you can install it as a plugin instead: ${pluginSteps}.`,
    "Terminals: Rex and tmux work today. WezTerm, Kitty and Zellij are in beta.",
    "Agents: Claude Code, OpenCode and Pi are tested end to end. Other agents the skills CLI supports should work but are not yet tested.",
    "tuicraft is MIT licensed and makes no network calls of its own.",
  ],
} as const;

export const SITE_LLMS_OPTIONAL: LlmsSection = {
  title: "Optional",
  links: [
    {
      title: "Full documentation",
      url: absoluteUrl("/llms-full.txt"),
      description: "every docs page in one markdown file",
    },
    { title: "Source code", url: REPO_URL, description: "the GitHub repository, issues and releases" },
    { title: "npm package", url: NPM_URL, description: "the tuicraft CLI on npm" },
    { title: "Agent skill", url: SKILLS_PAGE_URL, description: "the tuicraft skill on skills.sh" },
  ],
};
