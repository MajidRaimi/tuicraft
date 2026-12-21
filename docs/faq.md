---
title: FAQ
description: Short answers about installing, terminals, privacy, writing apps and controlling the agent.
order: 12
---

# FAQ

## Is tuicraft on npm?

Not yet. It is coming soon to npm, and then `bunx tuicraft` will run it. Until then, clone the repository, run `bun install`, and use `bun packages/tuicraft/src/cli.ts`. See [Getting started](./getting-started.md#install-the-cli).

## Which terminals work?

Rex and tmux work today. WezTerm, Kitty and Zellij are in progress. See [Terminals](./terminals.md).

## I am not in tmux or Rex. Can I still use it?

Start tmux in whatever terminal you use (`tmux new -s work`), then start your agent inside it. Outside a supported terminal, `tuicraft open` exits with an error instead of opening anything, because it has no pane to split and no way to type answers back.

## Does it need Bun?

Yes, Bun 1.3 or newer. Running on Node 26.4 or newer is a goal, but Bun is the supported runtime today.

## Does tuicraft send anything over the network?

No. tuicraft itself makes no network calls. Network traffic only comes from `http` sources and from commands in your apps, and every one of those is listed on the trust screen before it runs. See [Trust and security](./trust-and-security.md).

## Which agents does it work with?

Anything that runs in a terminal pane. Answers are typed into the agent's pane like keyboard input, so Claude Code, Codex, other coding agents and plain shells all receive them. The skill installs as a Claude Code plugin, and the same skill folder works in other harnesses that read Agent Skills.

## Can I write apps by hand?

Yes. An app is a YAML or JSON file. Run `tuicraft new <name>` for a starter in `.tuicraft/apps/`, edit it, and run `tuicraft open <name>`. The [spec reference](./spec-reference.md) covers every block and source, and the CLI names the exact block and prop of any mistake (for example `layout[2].table.columns`).

## How do I stop the agent from opening apps on its own?

Set `TUICRAFT_TRIGGER=on-request` in your shell profile or in Claude Code's `settings.json` under `env`. The agent then opens apps only when you ask. See [Two-way](./two-way.md#only-open-on-request).

## Why does an app ask for approval every time the agent changes it?

The approval covers the app's commands, URLs, custom code and send texts. If the agent edits any of them, you are asked again. Changes to layout, titles and pushed data do not ask again, so agents should keep commands stable and push changing content.

## The agent pushed an update but nothing changed.

Check three things: the app is still open in the sidecar, it has been approved (pushes do not reach an app on its trust screen), and the source name in `tuicraft push <name>` matches a `push` source in the app. The CLI prints the reason when a push does not land.

## My answer did not reach the agent.

Look at the sidecar's footer. `sent, not confirmed on screen` usually means the agent redrew its prompt; the text was typed. `could not send` shows the reason, often that the agent's pane was closed. Every attempt is logged in `~/.local/state/tuicraft/actions.jsonl`.

## How do I close the sidecar?

`Ctrl+W` closes the current app. `Ctrl+C` in the sidecar quits it; the next `tuicraft open` starts a new one.

## Can I change the colors?

Pick one of six presets per app with `theme:`. Each has a light and a dark variant that follows your terminal. Custom theme files are specified and their loading is in progress. See [Themes](./themes.md).

## Can two agents share one sidecar?

No. Each agent pane gets its own sidecar, and pushes from one pane only reach apps in that pane's sidecar.

## Where are my apps?

Project apps in `.tuicraft/apps/`, global apps in `~/.config/tuicraft/apps/`. `tuicraft list` shows both, with any validation problems.
