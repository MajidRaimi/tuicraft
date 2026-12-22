---
title: Terminals
description: Which terminals and multiplexers tuicraft can split and type into, and how it finds the agent's pane.
order: 8
---

# Terminals

tuicraft needs two things from the terminal: a way to **open a split** next to the agent's pane, and a way to **type text into that pane by id**, so answers reach the agent even when you are focused on the sidecar. It never types into whichever pane happens to be focused.

## Support

| Terminal | Status | Agent pane from   | Open split                                 | Send by pane id                       |
| -------- | ------ | ----------------- | ------------------------------------------ | ------------------------------------- |
| Rex      | Works  | `REX_BLOCK`       | `rex split --split=right`                  | `rex send` and `rex send-key`         |
| tmux     | Works  | `TMUX_PANE`       | `tmux split-window -h -d`                  | `tmux send-keys -l`                   |
| WezTerm  | Beta   | `WEZTERM_PANE`    | `wezterm cli split-pane --right`           | `wezterm cli send-text --no-paste`    |
| Kitty    | Beta   | `KITTY_WINDOW_ID` | `kitten @ launch --location=vsplit`        | `kitten @ send-text`                  |
| Zellij   | Beta   | `ZELLIJ_PANE_ID`  | `zellij action new-pane --direction right` | `zellij action write-chars --pane-id` |

"Beta" means the adapter is written from the terminal's official docs and unit tested, but not yet run end to end against the real app. Known requirements so far:

- **Kitty** needs remote control: add `allow_remote_control yes` and `enabled_layouts splits,stack` to `kitty.conf`, then restart Kitty.
- **Zellij** needs 0.44 or newer to type into a pane by id.

The split opens on the right (about 42 percent of the width in Rex, tmux, WezTerm and Kitty), and focus stays in the agent's pane.

## Detection

tuicraft checks the environment in this order and uses the first match: tmux, Zellij, Rex, WezTerm, Kitty. tmux comes first because it often runs inside another terminal; when you run tmux inside Rex or WezTerm, the tmux pane is the one that matters.

To force an adapter, set `TUICRAFT_ADAPTER`:

```bash
TUICRAFT_ADAPTER=rex tuicraft open plan
```

Valid values are `rex`, `tmux`, `wezterm`, `kitty` and `zellij`. If the forced adapter's pane variable (for example `REX_BLOCK`) is not set, the CLI stops with an error naming it.

## Outside a supported terminal

If none of these is detected, `tuicraft open`, `show` and `push` exit with:

```text
tuicraft needs to run inside Rex, tmux, WezTerm, Kitty or Zellij so it can open a pane next to you.
```

Start your agent inside tmux (`tmux new -s work`, then run the agent) to use tuicraft from any terminal emulator.

## One sidecar per agent pane

Each agent pane gets its own sidecar, keyed by the adapter and the pane id. Two agents in two panes have two sidecars, and `tuicraft push` from one pane only reaches the apps in that pane's sidecar.

Run `tuicraft doctor` to see the adapter, the agent pane, and whether its sidecar is running.
