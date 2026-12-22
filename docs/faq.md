---
title: FAQ
description: Short answers about installing tuicraft, supported terminals and agents, privacy, writing apps and controlling when the agent opens them.
order: 13
---

# FAQ

## Is tuicraft on npm?

Yes. `bunx tuicraft` runs it without installing, and `bun add -g tuicraft` puts it on your `PATH`. Both need Bun 1.3 or later. See [Getting started](./getting-started.md#install-the-cli).

## How do I install the skill?

Run `npx skills add MajidRaimi/tuicraft`. The open skills CLI installs it for your agents (`-a <agent>` to pick them, `-g` to install globally instead of into the project). OpenCode and Pi read it from `.agents/skills`. In Claude Code you can install the plugin instead: `/plugin marketplace add MajidRaimi/tuicraft`, then `/plugin install tuicraft@tuicraft`. See [Getting started](./getting-started.md#install-the-skill).

## Which terminals work?

Rex and tmux work today. WezTerm, Kitty and Zellij are in beta. See [Terminals](./terminals.md).

## I am not in tmux or Rex. Can I still use it?

Start tmux in whatever terminal you use (`tmux new -s work`), then start your agent inside it. Outside a supported terminal, `tuicraft open` exits with an error instead of opening anything, because it has no pane to split and no way to type answers back.

## Does it need Bun?

Yes, Bun 1.3 or newer. Running on Node 26.4 or newer is a goal, but Bun is the supported runtime today.

## Does tuicraft send anything over the network?

No. tuicraft itself makes no network calls. Network traffic only comes from `http` sources and from commands in your apps, and every one of those is listed on the trust screen before it runs. See [Trust and security](./trust-and-security.md).

## Which agents does it work with?

Claude Code, OpenCode and Pi are tested end to end: each opened a plan, received the approval typed into its prompt, and did the work. Claude Code and Pi ticked the plan steps live; OpenCode ticked them in one of two runs. Other agents the skills CLI supports (Codex, Gemini CLI, Cursor, Amp and more) should work, because tuicraft is driven by shell commands and answers are typed into the agent's pane like keyboard input, but they are not yet tested. See [Agents](./agents.md).

## Can I write apps by hand?

Yes. An app is a YAML or JSON file. Run `tuicraft new <name>` for a starter in `.tuicraft/apps/`, edit it, and run `tuicraft open <name>`. The [spec reference](./spec-reference.md) covers every block and source, and the CLI names the exact block and prop of any mistake (for example `layout[2].table.columns`).

## How do I stop the agent from opening apps on its own?

Set `TUICRAFT_TRIGGER=on-request` in the agent's environment. Your shell profile works for every agent; Claude Code can also take it from `settings.json` under `env`. The agent then opens apps only when you ask. See [Two-way](./two-way.md#only-open-on-request).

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
