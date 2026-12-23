---
name: tuicraft
description: Open live terminal apps in a sidecar pane next to this agent session with the tuicraft CLI. Use it to show a live plan you tick off with `tuicraft push` during multi-step work, to put a long explanation, walkthrough or summary in its own pane, to ask the user to approve a risky step or choose between options with two-way blocks whose answer is typed back into this session, and to build dashboards, monitors and watchers bound to shell commands, files, HTTP endpoints or log streams. Use it whenever work has three or more steps, a decision needs the user, an answer would be a wall of text, or the user mentions tuicraft, a sidecar, a dashboard, a watcher or a live view, as long as the session runs inside Rex or tmux.
---

# tuicraft

tuicraft renders an app described in YAML (blocks bound to live data sources) in a pane beside this session. Two-way blocks type the user's answer into this session as a normal user message.

## Before opening anything

Run this once per session:

```bash
echo "trigger=${TUICRAFT_TRIGGER:-auto}"; if command -v tuicraft >/dev/null; then tuicraft doctor; else bunx tuicraft doctor; fi
```

- **Trigger mode.** If `trigger=on-request`, open apps only when the user asks for one. Otherwise, open them when they help (see below).
- **CLI.** Use `tuicraft` if it is on `PATH`, otherwise `bunx tuicraft` (needs Bun 1.3 or later). Inside a clone of the tuicraft repository, `bun packages/tuicraft/src/cli.ts` works as well. If none of these runs, tuicraft is not installed: answer in chat and mention once that `bun add -g tuicraft` installs it.
- **Terminal.** `doctor` ends with `ready` (exit code 0) when a sidecar can open here. Rex and tmux are supported; WezTerm, Kitty and Zellij are in beta. If `doctor` reports a problem, answer in chat instead.

## When to open an app

- **Multi-step work** (three or more steps): open a live plan first, then push status changes as each step starts, finishes or fails.
- **Long explanations or summaries**: a codebase walkthrough, a review summary, a comparison. Put the structure (tree, table, code, callouts) in the app and keep the chat reply short.
- **Decisions**: when you need the user to approve a risky action or pick between options, use `approve` or `choose` in the sidecar instead of asking in chat. Then end your turn and wait; the answer arrives as the user's next message.
- **Dashboards and watchers** the user asks for: git state, CI, tests, deploys, logs, health checks.

Skip it for one-line answers, quick questions, and anything the user wants as plain text.

## Commands

| Command                                   | What it does                                                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tuicraft show - --name <tab> < app.yaml` | Open an app from stdin (or `tuicraft show <file>`). The tab is replaced if one with that name is open.                                           |
| `tuicraft open <file or name>`            | Open a saved app. Looks in the current directory, then `.tuicraft/apps/`, then `~/.config/tuicraft/apps/`, trying `.yaml`, `.yml` and `.json`.   |
| `tuicraft push <source> '<json>'`         | Replace the value of a `push` source in every open app that has it. `-` reads the value from stdin. Text that is not JSON is pushed as a string. |
| `tuicraft new <name>`                     | Write a starter app to `.tuicraft/apps/<name>.yaml` (`--global` for `~/.config/tuicraft/apps`).                                                  |
| `tuicraft list`, `themes`, `doctor`       | List saved apps, list themes, check the setup.                                                                                                   |

The first `open` or `show` starts the sidecar as a split next to this pane, without taking focus; later calls reuse it and add or replace tabs. Both return once the app is open, so you can push right after. Sources run in the directory where you ran the command.

For one-off apps, pipe the spec with a heredoc so nothing is left on disk:

```bash
tuicraft show - --name plan <<'YAML'
title: Add rate limiting
sources:
  steps:
    push:
      - { title: Read the request pipeline, status: active }
      - { title: Add the limiter middleware, status: todo }
      - { title: Write tests, status: todo }
layout:
  - steps: { bind: steps }
YAML
```

Save an app in `.tuicraft/apps/<name>.yaml` when the user will want it again, then open it with `tuicraft open <name>`.

## Writing a spec

```yaml
title: Short title
description: One sentence on what the app is for.
sources:
  branch: { cmd: git branch --show-current, every: 5s, parse: text }
layout:
  - text: { bind: branch }
```

- The pane gives all its space to the blocks. Do not start with a `heading` that repeats the title; use `heading` only to split sections, or when the user asks for one.
- Every block is a one-key map: the key is the block type, the value its props.
- `bind: <source>` feeds a block from a source; `path: a.b.0` picks a nested value. A bound value has the same shape as the prop it replaces (`items` for steps and stats, `rows` for table, `values` for sparkline, `root` for tree, a string for text, code and diff, a number from 0 to 1 for progress).
- Make commands print JSON in that shape (`jq`, `gh --jq`, a small script). Raw text only fits `text`, `code`, `diff` and `log`.
- Quote any plain string that contains `: ` or, inside `{ }`, a comma.
- Invalid specs are rejected before anything opens, with one line per problem (`layout[2].table.columns: ...`). Fix those paths and run the command again.

Read `references/blocks.md` for every block and its props, `references/sources.md` for the five source types, `references/spec.md` for the full format and YAML pitfalls, and `references/recipes.md` for complete apps (live plan, summary, decision, approval gate, dashboards).

## Live plans

Use a `push` source seeded with every step, then push the **whole** list on each change. A push replaces the value; it does not merge. A heredoc avoids quoting trouble when titles or details contain apostrophes:

```bash
tuicraft push steps - <<'JSON'
[{"title":"Read the request pipeline","status":"done","detail":"2 routers"},{"title":"Add the limiter middleware","status":"active"},{"title":"Write tests","status":"todo"}]
JSON
```

Step statuses: `todo`, `active`, `done`, `failed`, `skipped`. Keep titles identical between pushes and add `detail` for a short note. Push whenever a step changes (marking one `done` and the next `active` is one push), not only at the end. When the work is finished, leave the plan open with every step `done` or `failed` and give a short summary in chat; the user closes the tab.

**After the user approves a plan, keep it live. This is required, not optional.** Before touching any file, push the first unfinished step as `active`. Push again as each step starts and as each one finishes or fails. Push the final state (every step `done`, `failed` or `skipped`) before you report back in chat. Never finish the work with the plan still showing the starting statuses.

## Two-way blocks

`approve`, `choose`, `multiselect`, `input` and `checklist` send text into this session. The text is flattened to one line and typed into the agent pane followed by Enter, so the user's answer arrives as a normal user message.

- Write `send` as the instruction you want to receive, for example `send: "Use {value} for the job queue. Go ahead with that plan."`.
- Placeholders differ per block: `choose` fills `{value}` and `{label}` of the chosen option; `multiselect` fills `{values}` and `{labels}` (joined with `, `); `input` fills `{text}`; `checklist` fills `{checked}` and `{unchecked}` (labels joined with `, `). An unknown placeholder is sent as written.
- For `approve`, `send` is the approval message and `reject` the refusal. When it approves a plan, word `send` so it restates the rule, for example `send: Approved. Go ahead, and push each plan step as it starts and finishes.`
- After opening a two-way block, tell the user in one line what is waiting for them, then end your turn. Do not continue as if they had answered.
- When the approval of a plan arrives, continue that plan: the same tab, the same step titles, updated with `tuicraft push` as you work.

## Trust screen

An app that runs commands, streams or URLs, loads custom code, or sends text to the agent opens on an approval screen listing exactly those items. The user presses `Y` to allow or `N` to close. Approval is stored per fingerprint, so the same app opens directly next time, and any change to those items asks again. An app with none of those (for example a plan built from `push` and `file` sources with no two-way blocks) opens without asking.

- When `open` or `show` prints `waiting for approval in the sidecar`, tell the user to switch to the sidecar pane and press `Y`. Sources do not start, and `tuicraft push` fails, until they do.
- Keep commands, URLs and `send` strings stable between re-opens and put changing content in `push` sources, so the user is not asked again for every update.
- Never put secrets in a spec: commands and URLs are shown in full on the trust screen.

## In the sidecar

The first two-way block has focus when an app opens. `Tab` and `Shift+Tab` move between two-way blocks, `[` and `]` switch apps, `Ctrl+W` closes the current app. The footer shows whether a sent answer was delivered.
