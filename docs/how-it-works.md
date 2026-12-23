---
title: How it works
description: The CLI, the sidecar pane, sources and blocks, what happens when an app opens, and how your answer travels back to the agent's prompt.
order: 3
---

# How it works

An app is a YAML (or JSON) file with a title, named **sources** of live data, and a **layout** of blocks that bind to those sources. tuicraft runs it in a **sidecar**: a pane split next to the agent's pane.

```text
 agent pane                         sidecar pane
+-----------------------------+    +--------------------------+
| > tuicraft open plan        |    |  ├─ ✓ Read the auth flow  |
| opened "Auth rollout"       |    |  ├─ ⠋ Add the provider    |
|                             |    |  ╰─ ○ Migrate sessions    |
| > Approved phase 2, go ahead|<---|                           |
|                             |    |  [ Y Ship ] [ N Hold ]    |
+-----------------------------+    +--------------------------+
```

## The pieces

**CLI.** `tuicraft open`, `show` and `push` are short commands. They parse and validate the spec, find the current agent session, and talk to the sidecar over a local socket. These commands never load the terminal renderer, so they return quickly.

**Session.** tuicraft works out which pane the agent runs in from the terminal's environment (`REX_BLOCK` in Rex, `TMUX_PANE` in tmux). That pane is the _origin_: answers are typed there. Each origin pane gets its own sidecar and its own socket.

**Sidecar.** The first `open` or `show` in a session splits the origin pane to the right (about 42 percent of the width) without moving focus, and starts the sidecar process there. Later commands reuse it. The sidecar holds every open app as a tab and gives the whole pane to the active one. With more than one app open, the footer shows which one you are on, and `[` and `]` switch between them. Opening an app with a name that is already open replaces that tab and restarts its sources.

**Sources.** Each source is a live value: a command run on a timer (`cmd`), a value the agent pushes (`push`), a file that is watched (`file`), a URL that is polled (`http`), or the lines of a long-running command (`stream`). See [Sources](./sources.md).

**Blocks.** Blocks render sources: headings, tables, stats, code, diffs, steps, logs, trees, flow diagrams, and interactive blocks such as approve and choose. Containers (`columns`, `rows`, `card`, `tabs`) arrange them. See [Blocks](./blocks.md).

**Theme.** The sidecar follows the terminal's light or dark mode and switches when the terminal reports a change. See [Themes](./themes.md).

## Opening an app, step by step

1. `tuicraft open plan` looks for `plan` as a path, then in `.tuicraft/apps/`, then in `~/.config/tuicraft/apps/`, trying `.yaml`, `.yml` and `.json`.
2. The CLI parses the file. If anything is wrong, it prints one line per problem with its path (`layout[2].table.columns: ...`) and exits with code 1. Nothing opens.
3. The CLI finds the session and pings the sidecar socket. If no sidecar answers, it opens the split and waits for the sidecar to start.
4. The CLI sends the app and the current directory to the sidecar. Sources run relative to that directory.
5. The sidecar computes the app's **trust items**: commands, streams, URLs, custom code and text it can send to the agent. If there are none, or the same set was approved before, the app starts. Otherwise the sidecar shows a trust screen and waits for `Y`. See [Trust and security](./trust-and-security.md).
6. Sources start. Blocks show a loading state, then the data.

## Updating an app

`push` sources hold whatever the agent sends:

```bash
tuicraft push steps '[{"title":"Migrate sessions","status":"done"}]'
```

The value replaces the previous one in every open app in this session that declares a `push` source named `steps`. A push to an app still waiting on its trust screen does not land.

Other sources update on their own: `cmd` and `http` on their `every` interval, `file` when the file changes, `stream` as lines arrive. When a source fails (a non-zero exit, an HTTP error), its blocks show the error above the last good value.

## How an answer gets back to the agent

Interactive blocks (`approve`, `choose`, `multiselect`, `input`, `checklist`) carry a `send` template. When you answer:

1. The sidecar fills the template (`{value}` for a choice, `{values}` for several, `{text}` for typed input, `{checked}` for a checklist) and flattens it to one line.
2. It types the line into the origin pane through the terminal (`tmux send-keys`, `rex send`), then presses Enter.
3. It captures the origin pane's screen and checks that the text landed.
4. The footer shows `delivered`, `sent, not confirmed on screen`, or `could not send` with the reason.
5. Every send is appended to `~/.local/state/tuicraft/actions.jsonl`.

To the agent, your answer is an ordinary user message. See [Two-way](./two-way.md).

## Files and locations

| What            | Where                                                                             |
| --------------- | --------------------------------------------------------------------------------- |
| Project apps    | `.tuicraft/apps/<name>.yaml`                                                      |
| Global apps     | `~/.config/tuicraft/apps/<name>.yaml`                                             |
| Trust approvals | `~/.config/tuicraft/trust.json`                                                   |
| Action log      | `~/.local/state/tuicraft/actions.jsonl`                                           |
| Sidecar sockets | `$XDG_RUNTIME_DIR/tuicraft/`, or a private folder under the system temp directory |

`XDG_CONFIG_HOME`, `XDG_STATE_HOME` and `XDG_RUNTIME_DIR` move these folders when set.
