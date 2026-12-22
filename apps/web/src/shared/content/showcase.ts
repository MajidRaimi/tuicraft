export interface ShowcaseEntry {
  name: string;
  label: string;
  summary: string;
  needs: string;
  frames: string;
  frame: number;
  open: readonly string[];
}

const FROM_ROOT = (name: string) => [`tuicraft open packages/tuicraft/examples/${name}.yaml`];

export const SHOWCASE: readonly ShowcaseEntry[] = [
  {
    name: "plan",
    label: "Live plan",
    summary:
      "The skill asks the agent to tick steps off with tuicraft push as it works, then ask before it ships.",
    needs: "nothing extra",
    frames: "hero",
    frame: 4,
    open: FROM_ROOT("plan"),
  },
  {
    name: "pr-review",
    label: "PR review",
    summary: "Size, CI checks, changed files and the full diff for the current branch, with a merge gate.",
    needs: "gh, signed in",
    frames: "pr-review",
    frame: 0,
    open: FROM_ROOT("pr-review"),
  },
  {
    name: "deploy-watch",
    label: "Deploy watch",
    summary: "A Kubernetes rollout with replica counts, pod restarts and live logs, and a rollback prompt.",
    needs: "kubectl, jq",
    frames: "deploy-watch",
    frame: 1,
    open: FROM_ROOT("deploy-watch"),
  },
  {
    name: "git-dashboard",
    label: "Git dashboard",
    summary:
      "Working tree, branches, recent commits and two weeks of commit activity for the repo you are in.",
    needs: "git, jq",
    frames: "git-dashboard",
    frame: 0,
    open: FROM_ROOT("git-dashboard"),
  },
  {
    name: "test-watch",
    label: "Test watcher",
    summary: "bun test in watch mode, with pass and fail counts, test durations and failure messages.",
    needs: "jq",
    frames: "test-watch",
    frame: 0,
    open: [
      "mkdir -p path/to/your-project/.tuicraft/apps",
      "cp packages/tuicraft/examples/test-watch.yaml path/to/your-project/.tuicraft/apps/",
      "cd path/to/your-project",
      "tuicraft open test-watch",
    ],
  },
  {
    name: "incident",
    label: "Incident board",
    summary:
      "Health checks, response times, the error log and a timeline the agent updates, plus a next step.",
    needs: "curl, jq",
    frames: "incident",
    frame: 0,
    open: FROM_ROOT("incident"),
  },
  {
    name: "walkthrough",
    label: "Codebase walkthrough",
    summary:
      "A module map, the request flow and real source files in tabs, with a box for your next question.",
    needs: "nothing extra",
    frames: "walkthrough",
    frame: 0,
    open: ["cd packages/tuicraft", "tuicraft open examples/walkthrough.yaml"],
  },
  {
    name: "decision",
    label: "Decision prompt",
    summary: "Options and trade-offs in a table, a recommendation, and a choice that goes back to the agent.",
    needs: "nothing extra",
    frames: "decision",
    frame: 0,
    open: FROM_ROOT("decision"),
  },
  {
    name: "session-tree",
    label: "Rex session tree",
    summary: "Every Rex project and agent session as a live tree: working, waiting on you, done or failed.",
    needs: "Rex",
    frames: "session-tree",
    frame: 0,
    open: ["cd packages/tuicraft/examples", "tuicraft open session-tree.yaml"],
  },
];

export function findShowcase(name: string): ShowcaseEntry | undefined {
  return SHOWCASE.find((entry) => entry.name === name);
}
