export const SITE_URL = "https://tuicraft.xyz";
export const REPO_URL = "https://github.com/MajidRaimi/tuicraft";
export const SITE_NAME = "tuicraft";
export const SITE_TITLE = "tuicraft: a live pane next to your coding agent";
export const SITE_TAGLINE = "Live apps beside your coding agent.";
export const SITE_DESCRIPTION =
  "Your agent opens a live app beside the session: the plan, the checks, the decision it needs. Answer from the pane. Open source skill and CLI for Rex and tmux.";

export const PLUGIN_COMMANDS = [
  "/plugin marketplace add MajidRaimi/tuicraft",
  "/plugin install tuicraft@tuicraft",
] as const;

export const CLI_COMMANDS = ["bunx tuicraft doctor"] as const;

export const SECURITY_POLICY_URL = `${REPO_URL}/blob/main/SECURITY.md`;

export const NAV_LINKS = [
  { href: "/docs/getting-started/", label: "Docs" },
  { href: "/examples/", label: "Examples" },
] as const;
