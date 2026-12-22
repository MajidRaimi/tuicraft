export const SITE_URL = "https://tuicraft.xyz";
export const REPO_URL = "https://github.com/MajidRaimi/tuicraft";
export const SITE_NAME = "tuicraft";
export const SITE_TITLE = "tuicraft: a live pane next to your coding agent";
export const SKILLS_CLI_URL = "https://skills.sh";
export const AGENTS_DOC_HREF = "/docs/agents/";
export const NPM_URL = "https://www.npmjs.com/package/tuicraft";
export const CLI_VERSION = "0.1.0";
export const SITE_TAGLINE = "Live apps beside your coding agent.";
export const SITE_DESCRIPTION =
  "Your coding agent opens a live app beside the session: the plan, the checks, the decision it needs. For Claude Code, OpenCode, Pi and more, in Rex or tmux.";

export const PLUGIN_COMMANDS = [
  "/plugin marketplace add MajidRaimi/tuicraft",
  "/plugin install tuicraft@tuicraft",
] as const;

export const CLI_INSTALL_COMMAND = "bun add -g tuicraft";

export const CLI_CHECK_COMMAND = "bunx tuicraft doctor";

export const SKILL_COMMAND = "npx skills add MajidRaimi/tuicraft";

export const SECURITY_POLICY_URL = `${REPO_URL}/blob/main/SECURITY.md`;

export const NAV_LINKS = [
  { href: "/docs/getting-started/", label: "Docs" },
  { href: "/examples/", label: "Examples" },
] as const;
