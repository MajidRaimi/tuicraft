---
title: CLI
description: Every tuicraft command (open, show, push, new, list, themes and doctor) with its options, exit codes, environment variables and examples.
order: 11
---

# CLI

```text
tuicraft <command> [options]
```

Run it as `bunx tuicraft` (Bun 1.3 or newer), or install it with `bun add -g tuicraft`. The agent skill that drives these commands installs separately with `npx skills add MajidRaimi/tuicraft` (`-a <agent>` to pick agents, `-g` to install globally). OpenCode and Pi read it from `.agents/skills`, other agents get it the same way (not yet tested), and Claude Code can load it as a plugin instead. See [Getting started](./getting-started.md#install-the-skill) and [Agents](./agents.md). `tuicraft help <command>` prints the details of one command, and `--help` after any command does the same.

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| [`open`](#open)     | Open an app in the sidecar next to this session |
| [`show`](#show)     | Open a one-off app from a file or stdin         |
| [`push`](#push)     | Update a push source in every open app          |
| [`new`](#new)       | Scaffold an app spec in `.tuicraft/apps`        |
| [`list`](#list)     | List project and global apps with their titles  |
| [`themes`](#themes) | List themes with light and dark swatches        |
| [`doctor`](#doctor) | Check runtime, terminal, sidecar and renderer   |

`open`, `show` and `push` must run inside a supported terminal ([Terminals](./terminals.md)). Every command exits with 0 on success and 1 on an error, printing the reason and the usage line.

## open

```text
tuicraft open <app.yaml | name>
```

Opens (or reuses) the sidecar for this agent pane and shows the app as a tab named after the file. The argument is looked up:

1. As a path from the current directory.
2. In `.tuicraft/apps/`.
3. In `~/.config/tuicraft/apps/`.

Each place is tried as given, then with `.yaml`, `.yml` and `.json`. Opening a name that is already open replaces that tab and restarts its sources. Sources run in the current directory.

```bash
tuicraft open plan
tuicraft open ./examples/pr-review.yaml
```

Prints `opened "<title>"`, or `opened "<title>", waiting for approval in the sidecar` when the app needs approval ([Trust and security](./trust-and-security.md)).

## show

```text
tuicraft show [file | -] [--name <tab>]
```

Opens a one-off app from a file, or from stdin when the argument is `-` or left out. `--name` sets the tab name (default: the file name, or `show` for stdin). Showing the same name again replaces that tab, which makes `show` good for an app the agent rewrites as it goes.

```bash
tuicraft show summary.yaml
tuicraft show - --name summary < summary.yaml
tuicraft show - --name review <<'YAML'
title: Review notes
layout:
  - callout: { tone: info, text: "Two issues found, both in the retry logic." }
YAML
```

## push

```text
tuicraft push <source> <json | ->
```

Sends a new value to every open app in this session that declares `<source>` as a `push` source. The value is parsed as JSON; anything else is sent as plain text. Use `-` (or leave the value out) to read it from stdin. The new value replaces the old one.

```bash
tuicraft push steps '[{"title":"Migrate sessions","status":"done"}]'
git log --oneline -5 | tuicraft push log -
```

Prints how many apps were updated. It fails when no sidecar runs for this session, or when no open, approved app has that push source.

## new

```text
tuicraft new <name> [--global] [--force]
```

Writes a starter app to `.tuicraft/apps/<name>.yaml`, or to `~/.config/tuicraft/apps/` with `--global`. The starter has a plan bound to a `push` source, a live git branch, and an approve button. `--force` overwrites an existing file. Names use letters, digits, `-` and `_`.

```bash
tuicraft new deploy-watch
tuicraft open deploy-watch
```

## list

```text
tuicraft list [--json]
```

Lists every app in `.tuicraft/apps` and `~/.config/tuicraft/apps` with its title, or the first problem if it does not validate. `--json` prints the same as JSON.

## themes

```text
tuicraft themes
```

Prints every theme with swatches of its accent, success, warning and danger colors in dark and light. Use one in an app with `theme: <id>`. See [Themes](./themes.md).

## doctor

```text
tuicraft doctor
```

Reports the runtime and its version, the detected terminal adapter and the agent pane, whether a sidecar answers for this pane, whether the native renderer for your platform is installed, and terminal variables (`TERM`, `TERM_PROGRAM`, `COLORTERM`, `COLORFGBG`). Exits with 1 when something would stop `tuicraft open` from working.

## Environment

| Variable           | Effect                                                                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `TUICRAFT_ADAPTER` | Force a terminal adapter: `rex`, `tmux`, `wezterm`, `kitty` or `zellij`.                                                                        |
| `TUICRAFT_MODE`    | Force `light` or `dark` in the sidecar.                                                                                                         |
| `TUICRAFT_TRIGGER` | Read by the agent skill, not the CLI. `on-request` makes the agent open apps only when asked. See [Two-way](./two-way.md#only-open-on-request). |
| `XDG_CONFIG_HOME`  | Moves `~/.config/tuicraft` (apps, trust store).                                                                                                 |
| `XDG_STATE_HOME`   | Moves `~/.local/state/tuicraft` (action log).                                                                                                   |
| `XDG_RUNTIME_DIR`  | Where sidecar sockets live.                                                                                                                     |
