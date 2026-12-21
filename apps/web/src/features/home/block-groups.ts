export interface BlockGroup {
  name: string;
  description: string;
  members: readonly string[];
}

export const BLOCK_GROUPS: readonly BlockGroup[] = [
  {
    name: "Content",
    description: "Text, tables, numbers and code.",
    members: ["heading", "text", "callout", "table", "stats", "code", "diff"],
  },
  {
    name: "Progress",
    description: "Work that moves while you watch.",
    members: ["steps", "progress", "sparkline", "log"],
  },
  {
    name: "Graphs",
    description: "Trees, org charts and flows on a character grid.",
    members: ["tree", "flow"],
  },
  {
    name: "Two-way",
    description: "Your answer is typed into the agent's pane.",
    members: ["approve", "choose", "multiselect", "input", "checklist"],
  },
  {
    name: "Layout",
    description: "Containers that reflow by width.",
    members: ["columns", "rows", "card", "tabs"],
  },
  { name: "Escape hatch", description: "Your own OpenTUI React component.", members: ["custom"] },
];

export const SOURCE_DESCRIPTIONS: Record<string, string> = {
  cmd: "a shell command, run once or on a timer",
  push: "a value the agent sets with tuicraft push",
  file: "a file, re-read when it changes",
  http: "a URL, fetched once or on a timer",
  stream: "a long-running command, one line at a time",
};

export class UngroupedBlockError extends Error {
  override name = "UngroupedBlockError";
}

export function assertGrouped(blocks: readonly string[], containers: readonly string[]): void {
  const grouped = new Set(BLOCK_GROUPS.flatMap((group) => group.members));
  const missing = [...blocks, ...containers].filter((block) => !grouped.has(block));
  if (missing.length > 0)
    throw new UngroupedBlockError(`add these blocks to BLOCK_GROUPS: ${missing.join(", ")}`);
}
