# tuicraft

Build any live terminal app and open it next to your agent session.

![tuicraft demo](brand/social/og-image.png)

tuicraft is an agent skill and a CLI. Your agent (or you) describes an app in YAML: blocks such as steps, tables, stats, logs, trees and diffs, bound to live data from shell commands, files, HTTP endpoints, log streams or values the agent pushes. tuicraft renders it with [OpenTUI](https://github.com/anomalyco/opentui) in a sidecar pane beside the agent and follows your terminal's light or dark mode. Two-way blocks (approve, choose, multi-select, input, checklist) type your answer into the agent's pane as a normal message.

Typical uses:

- A live plan the agent ticks off with `tuicraft push` as it works.
- A decision laid out as a table of trade-offs, answered with one key press instead of a chat round trip.
- A PR review, deploy watch, test watcher or git dashboard that keeps itself up to date.
- A walkthrough of a codebase with a module tree, a flow diagram and real source files.

## Install

**Claude Code plugin** (the skill that teaches the agent when and how to open apps):

```text
/plugin marketplace add MajidRaimi/tuicraft
/plugin install tuicraft@tuicraft
```

On Claude Code 2.1.275 or later, one line does both: `/plugin install tuicraft --marketplace MajidRaimi/tuicraft`. The skill in [`plugin/skills/tuicraft`](plugin/skills/tuicraft) also works in other harnesses that read Agent Skills.

**CLI** (requires [Bun](https://bun.sh) 1.3 or later):

```bash
bunx tuicraft --version
```

The package is coming soon to npm. Until then, run it from a clone: `bun packages/tuicraft/src/cli.ts`.

## Quick start

Open a tmux or Rex pane, check the setup with `bunx tuicraft doctor`, then:

```bash
bunx tuicraft show - --name plan <<'YAML'
title: Ship the auth change
sources:
  steps:
    push:
      - { title: Read the current flow, status: done }
      - { title: Add the OAuth provider, status: active }
      - { title: Migrate sessions, status: todo }
layout:
  - steps: { bind: steps }
  - approve:
      prompt: Ship it?
      send: echo shipped
      reject: echo held
YAML
```

A sidecar opens to the right without taking focus. Because the app sends text to the agent pane, it first shows a trust screen: move to the sidecar and press `Y`. Then go back and update the plan from the pane you started in:

```bash
bunx tuicraft push steps '[{"title":"Read the current flow","status":"done"},{"title":"Add the OAuth provider","status":"done"},{"title":"Migrate sessions","status":"active"}]'
```

In the sidecar, press `Y` on the approve block and `echo shipped` is typed into the pane you started from, followed by Enter. In a plain shell it runs as a command, which is why this demo sends `echo`. In an agent session, the same text arrives as your next message to the agent.

With the plugin installed, you do not write any of this. Ask the agent for a plan, a dashboard or a decision, and it writes and opens the app.

## Terminals

| Terminal | Status      |
| -------- | ----------- |
| Rex      | Works       |
| tmux     | Works       |
| WezTerm  | In progress |
| Kitty    | In progress |
| Zellij   | In progress |

## Examples

Ready-made apps in [`packages/tuicraft/examples`](packages/tuicraft/examples): a live plan, PR review, deploy watch, git dashboard, test watcher, incident board, codebase walkthrough, decision, and a Rex session tree.

```bash
cd packages/tuicraft/examples && bunx tuicraft open git-dashboard
```

## Docs

- [Getting started](docs/getting-started.md)
- [How it works](docs/how-it-works.md)
- [Spec reference](docs/spec-reference.md): every block and source
- [Blocks](docs/blocks.md) and [sources](docs/sources.md)
- [Themes](docs/themes.md)
- [Terminals](docs/terminals.md)
- [Two-way blocks](docs/two-way.md)
- [Trust and security](docs/trust-and-security.md)
- [CLI](docs/cli.md)
- [Use cases](docs/use-cases.md)
- [FAQ](docs/faq.md)

The docs will also be published at [tuicraft.xyz](https://tuicraft.xyz).

## Development

```bash
bun install
bun run check
```

The design lives in [SPEC.md](SPEC.md).

## License

MIT
