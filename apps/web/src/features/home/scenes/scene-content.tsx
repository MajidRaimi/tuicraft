import type { ReactNode } from "react";

export interface Scene {
  id: string;
  tab: string;
  frames: string;
  title: string;
  body: ReactNode;
  needs?: ReactNode;
  command: string;
  caption: string;
}

export const SCENES: readonly Scene[] = [
  {
    id: "pr-review",
    tab: "PR review",
    frames: "pr-review",
    title: "Review the pull request beside the session.",
    body: (
      <>
        Size and review state, CI checks, changed files and the full diff, refreshed from <code>gh</code>.
        Tick the review checklist and send it to the agent as a note. Press <code>Merge</code> and the agent
        is told to squash, merge and confirm. Press <code>Not yet</code> and it lists what still blocks the
        PR.
      </>
    ),
    needs: (
      <>
        <code>gh</code>, signed&nbsp;in, on a branch with an open PR
      </>
    ),
    command: "tuicraft open pr-review",
    caption: "Sample pull request: gh is replaced by a script that prints fixed JSON.",
  },
  {
    id: "deploy-watch",
    tab: "Deploy watch",
    frames: "deploy-watch",
    title: "Keep the rollback one key away.",
    body: (
      <>
        Rollout progress, replica counts, pods and restarts every few seconds, with live logs and revision
        history underneath. If restarts climb, press <code>Roll back</code> and the agent runs the rollback
        and reports back once every replica is ready.
      </>
    ),
    needs: (
      <>
        <code>kubectl</code> on the right context, <code>jq</code>
      </>
    ),
    command: "tuicraft open deploy-watch",
    caption: "Sample cluster: kubectl is replaced by a script that prints fixed JSON and log lines.",
  },
  {
    id: "incident",
    tab: "Incident",
    frames: "incident",
    title: "Run the incident from one screen.",
    body: (
      <>
        Health endpoints polled every 10 seconds, response times, the error log, and a timeline the agent
        updates as it works. When it needs direction, you pick the next move (roll back, turn off a flag,
        scale up or keep digging) and it acts on your choice.
      </>
    ),
    needs: (
      <>
        <code>curl</code>, <code>jq</code>, your own URLs and log path
      </>
    ),
    command: "tuicraft open incident",
    caption: "The health URLs point at a local stand-in server and the error log is a sample file.",
  },
  {
    id: "decision",
    tab: "Decision",
    frames: "decision",
    title: "Choose with the trade-offs in front of you.",
    body: (
      <>
        Three job queues in one table: what each runs on, what it adds to operate, throughput and the main
        risk. Below the table, the agent gives its pick and says when to revisit it. Nothing is built until
        you choose one or type a fourth option.
      </>
    ),
    command: "tuicraft open decision",
    caption: "Example content from examples/decision.yaml. The figures are the example's, not benchmarks.",
  },
];
