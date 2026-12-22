export const SITE_URL = "https://tuicraft.xyz";
export const SITE_HOST = "tuicraft.xyz";
export const SITE_LANGUAGE = "en";
export const REPO_URL = "https://github.com/MajidRaimi/tuicraft";
export const SITE_NAME = "tuicraft";
export const SITE_TITLE = "tuicraft: a live TUI pane beside your coding agent in tmux";
export const SKILLS_CLI_URL = "https://skills.sh";
export const SKILLS_PAGE_URL = "https://www.skills.sh/majidraimi/tuicraft/tuicraft";
export const AGENTS_DOC_HREF = "/docs/agents/";
export const NPM_URL = "https://www.npmjs.com/package/tuicraft";
export const CLI_VERSION = "0.1.0";
export const SITE_TAGLINE = "Live apps beside your coding agent.";
export const SITE_DESCRIPTION =
  "Claude Code, OpenCode or Pi opens a live terminal app in a tmux or Rex pane beside the session: the plan, the checks, the decision it needs. Open source.";
export const SITE_SUMMARY =
  "tuicraft is a free, open-source CLI and agent skill. Your coding agent (tested with Claude Code, OpenCode and Pi) opens a small YAML app in a terminal pane beside its session, in tmux or Rex. The app shows live data such as a plan, CI checks, logs or a diff, and when you approve or choose in it, your answer is typed into the agent's prompt.";

export const LICENSE_URL = "https://opensource.org/licenses/MIT";
export const AUTHOR_NAME = "Majid Al-Raimi";
export const AUTHOR_URL = "https://github.com/MajidRaimi";

export const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "tuicraft: an agent session on the left and a live Auth rollout plan with approve and hold buttons in the pane beside it",
} as const;

export const PLUGIN_COMMANDS = [
  "/plugin marketplace add MajidRaimi/tuicraft",
  "/plugin install tuicraft@tuicraft",
] as const;

export const CLI_INSTALL_COMMAND = "bun add -g tuicraft";

export const CLI_CHECK_COMMAND = "bunx tuicraft doctor";

export const SKILL_COMMAND = "npx skills add MajidRaimi/tuicraft";

export function repoFileUrl(path: string): string {
  return `${REPO_URL}/blob/main/${path}`;
}

export const SECURITY_POLICY_URL = repoFileUrl("SECURITY.md");

export const NAV_LINKS = [
  { href: "/docs/getting-started/", label: "Docs" },
  { href: "/examples/", label: "Examples" },
] as const;
