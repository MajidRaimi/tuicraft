export type AgentId = "opencode" | "pi";

export interface AgentProfile {
  id: AgentId;
  label: string;
  binary: string;
  args: readonly string[];
  appendSystemPrompt?: string;
  skillsAgent: string;
  busy: RegExp;
  ready: RegExp;
  trustPrompt?: RegExp;
  trustChoice?: RegExp;
  dropRows: readonly RegExp[];
  blankInLine: readonly RegExp[];
  sidebar?: { minPaneWidth: number; fromColumn: number };
  noise: RegExp;
}

export const FORBIDDEN_TEXT: readonly RegExp[] = [/\.cache\//, /~\//];

const SHARED_NOISE = String.raw`[⠀-⣿✻✳✢✶✽✺◐◓◑◒●■⬝]|\(\d+s[^)]*\)|\b\d+(?:\.\d+)?m?s\b|[A-Z][a-z]+ing…`;

export const PROFILES: Readonly<Record<AgentId, AgentProfile>> = {
  opencode: {
    id: "opencode",
    label: "OpenCode",
    binary: "opencode",
    args: ["--standalone", "--auto"],
    skillsAgent: "opencode",
    busy: /esc interrupt/,
    ready: /ctrl\+p commands/,
    dropRows: [/~\//],
    blankInLine: [
      /(?<=\b(?:Build|Plan)(?: auto)?) · .*$/g,
      /\d+(?:\.\d+)?K \(\d+%\)(?: · \d+(?:\.\d+)?% cache)?/g,
      /\d+(?:\.\d+)?% cached?/g,
      /\/update to install v[\d.]+/g,
    ],
    sidebar: { minPaneWidth: 190, fromColumn: 157 },
    noise: new RegExp(SHARED_NOISE, "g"),
  },
  pi: {
    id: "pi",
    label: "Pi",
    binary: "pi",
    args: ["--offline"],
    appendSystemPrompt: "Write replies without em dashes.",
    skillsAgent: "pi",
    busy: /Working ─/,
    ready: /\/storefront \(/,
    trustPrompt: /Trust project folder\?/,
    trustChoice: /→ Trust \(this session only\)/,
    dropRows: [
      /↑\d|\d%\/\d|\(auto\)/,
      /\[Skill warnings\]|description exceeds \d+ characters/,
      /~\//,
    ],
    blankInLine: [],
    noise: new RegExp(`${SHARED_NOISE}|Elapsed [\\d.]+s`, "g"),
  },
};

export function profileFor(id: string): AgentProfile {
  if (id === "opencode" || id === "pi") return PROFILES[id];
  throw new Error(`unknown agent "${id}", use opencode or pi`);
}
