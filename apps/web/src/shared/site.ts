export const SITE_URL = "https://tuicraft.xyz";
export const REPO_URL = "https://github.com/MajidRaimi/tuicraft";
export const SITE_NAME = "tuicraft";
export const SITE_TAGLINE = "Build any live terminal app and open it next to your agent session.";
export const SITE_DESCRIPTION =
  "tuicraft renders YAML apps bound to live commands, files, URLs and logs in a pane beside your coding agent, in Rex or tmux. Two-way blocks type your answer back into the agent.";

export const PLUGIN_COMMANDS = [
  "/plugin marketplace add MajidRaimi/tuicraft",
  "/plugin install tuicraft@tuicraft",
];

export const SOURCE_INSTALL_COMMANDS = [
  "git clone https://github.com/MajidRaimi/tuicraft",
  "cd tuicraft",
  "bun install",
  'alias tuicraft="bun $PWD/packages/tuicraft/src/cli.ts"',
  "tuicraft doctor",
];

export const NAV_LINKS = [
  { href: "/docs/getting-started/", label: "Docs" },
  { href: "/examples/", label: "Examples" },
] as const;
