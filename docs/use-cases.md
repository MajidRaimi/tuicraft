---
title: Use cases
description: Nine concrete ways to use tuicraft beside your coding agent, from live plans and PR reviews to deploys and incidents, each with a ready-made example app.
order: 12
---

# Use cases

Each scenario below has a working app in [`packages/tuicraft/examples/`](https://github.com/MajidRaimi/tuicraft/tree/main/packages/tuicraft/examples). Sources run in the directory where you open an app, so the simplest way to try one is to copy it into your project and open it by name:

```bash
mkdir -p .tuicraft/apps
cp path/to/tuicraft/packages/tuicraft/examples/git-dashboard.yaml .tuicraft/apps/
tuicraft open git-dashboard
```

Apps that run commands open on a trust screen first. Read the list and press `Y`.

## 1. Follow the agent through a multi-step change

You ask the agent for a change that takes several steps. It opens a live plan beside the chat and ticks each step as it starts and finishes, so you can see where it is without scrolling. At the gate, you approve the next phase from the sidecar.

- Example: `plan.yaml` (Auth rollout)
- Blocks: `steps` bound to a `push` source, `callout`, `approve`
- Open: `tuicraft open plan`
- The agent updates it with `tuicraft push steps '[...]'`.

## 2. Review a pull request before merging

The PR for your branch, in one pane: size and review state, CI checks, changed files, the full diff, a review checklist, and a merge button that tells the agent to squash and merge.

- Example: `pr-review.yaml`
- Needs: `gh`, signed in, on a branch with an open PR
- Blocks: `stats`, `table`, `diff`, `checklist`, `approve`
- Open: `tuicraft open pr-review`

## 3. Watch a deploy and keep a rollback one key away

A Kubernetes rollout as it happens: progress, replica counts, pods and restarts, live logs and revision history. If restarts climb, press `Y` and the agent runs the rollback and reports back.

- Example: `deploy-watch.yaml`
- Needs: `kubectl` pointed at the right context, `jq`. Change `api` and the `app=api` label to your deployment.
- Blocks: `progress`, `stats`, `table`, `log`, `code`, `approve`
- Open: `tuicraft open deploy-watch`

## 4. See the state of a repository at a glance

Branch, uncommitted and unpushed work, stashes, the working tree, recent branches, recent commits, and a sparkline of commits per day for the last two weeks. Useful next to an agent that is editing files, so you see what changed as it happens.

- Example: `git-dashboard.yaml`
- Needs: `git`, `jq`
- Blocks: `stats`, `sparkline`, `table`, `columns`, `card`
- Open: `tuicraft open git-dashboard`

## 5. Keep tests visible during a refactor

Your test runner in watch mode, with pass, fail and skip counts, a sparkline of per-test durations, a table of failing tests with their messages, and the raw output below. The agent and you look at the same failures.

- Example: `test-watch.yaml`
- Needs: `bun` (or any runner that writes JUnit XML; change the stream command), `jq`
- Blocks: `stream` and `cmd` sources, `stats`, `sparkline`, `table`, `log`
- Open: `tuicraft open test-watch` from the project root

## 6. Run an incident from one screen

Health endpoints polled every few seconds, response times, the error log, and a timeline the agent updates as it works. When it needs direction, you pick the next action (roll back, flip a flag, scale up, keep digging) and it acts on it.

- Example: `incident.yaml`
- Needs: `curl`, `jq`. Replace the example URLs and log path with yours.
- Blocks: `http` sources, `table`, `steps`, `log`, `choose`
- Open: `tuicraft open incident`

## 7. Get a guided tour of a codebase

Instead of a long chat answer, the agent opens a walkthrough: a module map as a tree, the request flow as a diagram, and the real source of the key files, each with a short note. When you want to go deeper, you type the next question in the sidecar.

- Example: `walkthrough.yaml` (a tour of tuicraft itself)
- Blocks: `tree`, `flow`, `code` bound to `file` sources, `callout`, `tabs`, `input`
- Open: from `packages/tuicraft`, `tuicraft open examples/walkthrough.yaml`

## 8. Make a technical decision with the trade-offs in front of you

The agent lays out the options in a table (what each runs on, what it adds to operate, throughput, main risk), states its recommendation and when to revisit it, and waits for you to choose or suggest something else. Nothing is built until you answer.

- Example: `decision.yaml` (pick a job queue)
- Blocks: `table`, `callout`, `card`, `choose`, `input`
- Open: `tuicraft open decision`

## 9. Oversee many agent sessions in Rex

Every Rex project and its sessions as a live tree, with the status each terminal reports: working, waiting on you, done or failed. Counts at the top show how many sessions need you.

- Example: `session-tree.yaml` with `scripts/rex-sessions.ts`
- Needs: Rex
- Blocks: `stats`, `tree` bound to one `cmd` source with `path`
- Open: from `packages/tuicraft/examples`, `tuicraft open session-tree`

## Writing your own

Start from the example closest to what you need, or run `tuicraft new <name>` for a starter. Most apps follow one of three shapes:

| Shape                   | Sources                         | Interaction                       |
| ----------------------- | ------------------------------- | --------------------------------- |
| Plan or timeline        | `push`                          | `approve` at the gates            |
| Dashboard or watcher    | `cmd`, `http`, `stream`, `file` | none, or `approve` for one action |
| Explanation or decision | static content, `file`          | `choose`, `input`                 |

See the [spec reference](./spec-reference.md) for every block and source.
