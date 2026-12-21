export interface FaqEntry {
  question: string;
  answer: string;
}

export const FAQ: readonly FaqEntry[] = [
  {
    question: "Is tuicraft on npm?",
    answer:
      "Not yet. It is coming soon, and then bunx tuicraft will run it. Until then, clone the repository, run bun install, and use bun packages/tuicraft/src/cli.ts.",
  },
  {
    question: "Which agents does it work with?",
    answer:
      "Anything that runs in a terminal pane. Answers are typed into the agent's pane like keyboard input, so Claude Code, Codex, other coding agents and plain shells all receive them. The skill installs as a Claude Code plugin, and the same skill folder works in other harnesses that read Agent Skills.",
  },
  {
    question: "I am not in tmux or Rex. Can I still use it?",
    answer:
      "Start tmux in whatever terminal you use, then start your agent inside it. Outside a supported terminal, tuicraft open exits with an error instead of opening anything, because it has no pane to split and no way to type answers back.",
  },
  {
    question: "Does tuicraft send anything over the network?",
    answer:
      "No. tuicraft makes no network calls of its own. Network traffic only comes from http sources and from commands in your apps, and every one of those is listed on the trust screen before it runs.",
  },
  {
    question: "Can I write apps by hand?",
    answer:
      "Yes. An app is a YAML or JSON file. Run tuicraft new <name> for a starter in .tuicraft/apps/, edit it, and run tuicraft open <name>. Validation errors name the exact block and prop, for example layout[2].table.columns.",
  },
  {
    question: "How do I stop the agent from opening apps on its own?",
    answer:
      "Set TUICRAFT_TRIGGER=on-request in your shell profile or in Claude Code's settings.json under env. The agent then opens apps only when you ask.",
  },
  {
    question: "Can two agents share one sidecar?",
    answer:
      "No. Each agent pane gets its own sidecar, and pushes from one pane only reach the apps in that pane's sidecar.",
  },
];
