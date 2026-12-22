# tuicraft

Build any live terminal app and open it next to your agent session.

tuicraft is a CLI and an agent skill. An app is a YAML spec of blocks (steps, tables, stats, logs, trees, diffs, code, progress bars, sparklines) bound to live data sources (shell commands, files, HTTP endpoints, log streams, values the agent pushes). tuicraft renders it with [OpenTUI](https://github.com/anomalyco/opentui) in a sidecar pane beside your agent, follows the terminal's light or dark mode, and types answers from two-way blocks (approve, choose, multi-select, input, checklist) into the agent's pane.

> Needs [Bun](https://bun.sh) 1.3 or later. Run it with `bunx tuicraft`, or install it with `bun add -g tuicraft`.

## Requirements

- [Bun](https://bun.sh) 1.3 or later.
- Rex or tmux. WezTerm, Kitty and Zellij are in beta.

## Usage

```bash
bunx tuicraft doctor
bunx tuicraft open <app.yaml | name>
bunx tuicraft show - --name <tab> < app.yaml
bunx tuicraft push <source> '<json>'
```

| Command                           | What it does                                                                                                                              |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `open <file or name>`             | Open an app. Looks in the current directory, then `.tuicraft/apps/`, then `~/.config/tuicraft/apps/`, trying `.yaml`, `.yml` and `.json`. |
| `show [file or -] [--name <tab>]` | Open a one-off app from a file, or from stdin with `-`. Showing the same tab name again replaces that tab.                                |
| `push <source> <json or ->`       | Replace the value of a `push` source in every open app that has it. `-` reads stdin. Text that is not JSON is pushed as a string.         |
| `new <name> [--global] [--force]` | Write a starter app to `.tuicraft/apps/<name>.yaml`, or to `~/.config/tuicraft/apps` with `--global`.                                     |
| `list [--json]`                   | List project and global apps with their titles and whether they are valid.                                                                |
| `themes`                          | List the theme presets with light and dark swatches.                                                                                      |
| `doctor`                          | Check the runtime, terminal adapter, origin pane, sidecar socket and renderer. Exits with 1 when `open` would not work.                   |
| `help [command]`, `--version`     | Show help or the version.                                                                                                                 |

The first `open` or `show` starts a sidecar split next to the current pane. Later calls reuse it and add or replace tabs.

## An app

```yaml
title: Auth rollout
sources:
  steps:
    push:
      - { title: Read the current auth flow, status: done }
      - { title: Add the OAuth provider, status: active }
      - { title: Migrate existing sessions, status: todo }
  ci:
    cmd: gh run list -L 5 --json name,status
    every: 10s
    parse: json
layout:
  - callout: { tone: info, text: The agent updates these steps as it works. }
  - columns:
      - steps: { bind: steps }
      - table: { bind: ci, columns: [name, status] }
  - approve:
      prompt: Ship phase 2?
      send: Approved, ship phase 2.
      reject: Hold phase 2.
```

```bash
bunx tuicraft push steps '[{"title":"Read the current auth flow","status":"done"},{"title":"Add the OAuth provider","status":"done"},{"title":"Migrate existing sessions","status":"active"}]'
```

Apps that run commands, poll URLs or send text to the agent open on a trust screen that lists exactly what they will do. Press `Y` once; the approval is remembered until those items change.

## Examples

The package ships ready-made apps in `examples/`: `plan`, `pr-review`, `deploy-watch`, `git-dashboard`, `test-watch`, `incident`, `walkthrough`, `decision` and `session-tree`.

## Agent skill

The tuicraft skill teaches your agent when to open an app and how to write a valid spec. Install it for any agent with the open [skills CLI](https://skills.sh):

```bash
npx skills add MajidRaimi/tuicraft
```

`-a <agent>` picks the agents, and `-g` installs globally instead of into the current project.

- **Claude Code** can use the plugin instead: `/plugin marketplace add MajidRaimi/tuicraft`, then `/plugin install tuicraft@tuicraft`.
- **OpenCode** and **Pi** pick the skill up from `.agents/skills`.
- **Other agents** (Codex, Gemini CLI, Cursor, Amp and more) install it the same way. They are not yet tested.

Claude Code, OpenCode and Pi are tested end to end (OpenCode did not tick the plan steps in that test). See [agents](https://github.com/MajidRaimi/tuicraft/blob/main/docs/agents.md).

## Docs

Full documentation: [agents](https://github.com/MajidRaimi/tuicraft/blob/main/docs/agents.md), [spec reference](https://github.com/MajidRaimi/tuicraft/blob/main/docs/spec-reference.md), [CLI](https://github.com/MajidRaimi/tuicraft/blob/main/docs/cli.md), [two-way blocks](https://github.com/MajidRaimi/tuicraft/blob/main/docs/two-way.md), [trust and security](https://github.com/MajidRaimi/tuicraft/blob/main/docs/trust-and-security.md), and more in [docs/](https://github.com/MajidRaimi/tuicraft/tree/main/docs). Site: [tuicraft.xyz](https://tuicraft.xyz).

## License

MIT
