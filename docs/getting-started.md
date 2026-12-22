---
title: Getting started
description: Install the tuicraft CLI and the skill for your coding agent, open your first app in a pane next to it, and update it live.
order: 1
---

# Getting started

tuicraft has two parts:

- **A skill** that teaches your agent when to open an app and how to write one. It installs into any agent the open skills CLI supports, and Claude Code can also load it as a plugin.
- **A CLI** (`tuicraft`) that validates an app, opens a sidecar pane next to the agent, and keeps the app's data live.

## Requirements

- [Bun](https://bun.sh) 1.3 or newer. The package declares 1.3.14 as its minimum.
- A terminal that tuicraft can split: **Rex** or **tmux** today. WezTerm, Kitty and Zellij are in beta. In Ghostty, run tmux (or Zellij) inside it. See [Terminals](./terminals.md).
- macOS or Linux.

## Install the CLI

The CLI is on npm and needs [Bun](https://bun.sh) 1.3 or later. Run it without installing:

```bash
bunx tuicraft --version
```

Or install it so `tuicraft` is on your `PATH`:

```bash
bun add -g tuicraft
tuicraft --version
```

The examples on this site use `tuicraft` as the command. Substitute `bunx tuicraft` if you did not install it.

## Install the skill

Install the skill for your agent with the open [skills CLI](https://skills.sh):

```bash
npx skills add MajidRaimi/tuicraft
```

It finds the `tuicraft` skill in the repository and installs it for your agents. Add `-a <agent>` to pick the agents, and `-g` to install globally instead of into the current project.

- **Claude Code** gets it in `.claude/skills`. You can use the plugin instead, in a Claude Code session:

  ```text
  /plugin marketplace add MajidRaimi/tuicraft
  /plugin install tuicraft@tuicraft
  ```

- **OpenCode** and **Pi** pick it up from `.agents/skills`.
- **Other agents** (Codex, Gemini CLI, Cursor, Amp and more) install it the same way. They are not yet tested.

[Agents](./agents.md) lists what was tested with each agent and how answers reach it.

## Check your setup

Run this inside a Rex or tmux pane:

```bash
tuicraft doctor
```

It reports the runtime, the detected terminal and the pane where answers will be typed, whether a sidecar is already running for this session, and whether the native renderer is installed. It exits with code 1 when something would stop `tuicraft open` from working.

## Your first app in 30 seconds

Create a starter app in `.tuicraft/apps/hello.yaml` and open it:

```bash
tuicraft new hello
tuicraft open hello
```

A pane opens on the right. The starter app runs a command (`git branch --show-current`) and has an approve button, so the sidecar first shows a **trust screen** listing that command and the text the button would send. Press `Y` to allow it. See [Trust and security](./trust-and-security.md).

The app has a live plan bound to a `push` source named `steps`. Update it from any shell in the same pane:

```bash
tuicraft push steps '[{"title":"Understand the task","status":"done"},{"title":"Make the change","status":"done"},{"title":"Verify and report","status":"active"}]'
```

The plan updates in place. In the sidecar, `Tab` moves focus between interactive blocks, `[` and `]` switch between apps, and `Ctrl+W` closes the current one.

## A one-off app from stdin

You do not need a file. Pipe a spec into `show`:

```bash
tuicraft show - --name status <<'YAML'
title: Repository status
sources:
  branch: { cmd: git branch --show-current, every: 5s, parse: text }
  changes: { cmd: git status --short, every: 5s, parse: lines }
layout:
  - heading: { text: Repository }
  - text: { bind: branch }
  - log: { bind: changes, lines: 10 }
YAML
```

Showing the same `--name` again replaces that tab.

## Let the agent do it

With the skill installed, you rarely write specs yourself. Ask for what you want:

- "Plan this refactor and keep the plan open next to us."
- "Open a dashboard of this repo's branches and recent commits."
- "Show me the three options for the cache layer side by side and let me pick."

The agent writes the spec, opens it, ticks the plan as it works, and reads your answers when you approve or choose in the sidecar. To make the agent open apps only when you ask, see [Two-way](./two-way.md#only-open-on-request).

## Next

- [Agents](./agents.md): tested agents, how each loads the skill, and the on-request switch.
- [How it works](./how-it-works.md): the CLI, the sidecar, and the path an answer takes back to the agent.
- [Spec reference](./spec-reference.md): every block and source.
- [Use cases](./use-cases.md): ready-made apps you can open today.
