# tuicraft

Build any live terminal app and open it next to your agent session.

An agent skill plus a CLI. The agent (or you) describes an app as a set of blocks bound to live data. tuicraft renders it with Ink in a sidecar pane beside the agent, follows the terminal's light or dark mode, and sends your actions back to the agent.

## Decisions

| Area           | Decision                                                                                                                                                                                             |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name           | `tuicraft` (npm and GitHub `MajidRaimi/tuicraft`, MIT)                                                                                                                                               |
| Install        | Claude Code plugin marketplace (skill) plus npm package (CLI, run with `bunx tuicraft`). The skill also works in any Agent Skills harness                                                            |
| Foundation     | OpenTUI (`@opentui/core` native Zig renderer + `@opentui/react`). Chosen over json-render on Ink and plain Ink after side-by-side prototypes (removed after the decision)                                             |
| Runtime        | Bun 1.3+ (primary, `bunx tuicraft`) or Node 26.4+. OpenTUI installs one native package for the user's platform                                                                                       |
| Spec engine    | Our own YAML/JSON spec validated with `zod` (already an OpenTUI dependency, so no extra weight)                                                                                                      |
| Code quality   | TypeScript strict, Biome for lint and format, no comments in code, feature-first folders                                                                                                             |
| Bundle         | Hard size budget in CI for tuicraft's own code (target under 120 KB minified), OpenTUI and React as dependencies                                                                                     |
| Tests          | Unit (`bun test`), render snapshots through OpenTUI's test renderer at narrow, medium and wide widths in light and dark, end to end inside real tmux, matrix on Linux and macOS with Bun and Node 26 |
| Terminals (v1) | Rex, tmux, WezTerm, Kitty, Zellij open the sidecar as a split. Anywhere else, print the command to run                                                                                               |
| App format     | JSON or YAML spec of built-in blocks, with a custom JSX block as an escape hatch                                                                                                                     |
| Live data      | Shell commands on a timer, agent push, file watch, HTTP polling and line streams                                                                                                                     |
| Interaction    | Two-way. Actions are typed into the agent's pane through the multiplexer                                                                                                                             |
| Panes          | One sidecar per agent session, holding a history of apps as tabs                                                                                                                                     |
| Themes         | Full theme files, each with a light and a dark variant. Presets: neutral (default), Wavez, Fuse green, Catppuccin, Tokyo Night, Gruvbox                                                              |
| Theme mode     | Follows the terminal: `CSI ? 996 n` (Rex, Ghostty, Kitty, Contour), then OSC 11 background luminance, then `COLORFGBG`, then dark. Live switch with mode 2031                                        |
| Trust          | Apps written in your project run. Apps from elsewhere list their commands and code and ask once                                                                                                      |
| Agent trigger  | Opens apps when they help (plans, summaries, long explanations). A config switch limits it to on request                                                                                             |

## Concepts

- **App**: one screen, defined by a spec file. Lives in `.tuicraft/apps/<name>.yaml` (project) or `~/.config/tuicraft/apps/` (global).
- **Block**: a built-in UI piece the spec places on screen.
- **Source**: a named live value (the backend). Blocks bind to sources.
- **Action**: what a two-way block sends to the agent.
- **Sidecar**: the pane that hosts apps for one agent session.

## App spec

```yaml
title: Auth rollout
theme: wavez
sources:
  steps: { push: [] }
  ci: { cmd: "gh run list --json status,name -L 5", every: 10s }
  log: { stream: "tail -f deploy.log" }
layout:
  - callout: { tone: info, text: "3 phases, 1 open question" }
  - columns:
      - steps: { bind: steps }
      - table: { bind: ci, columns: [name, status] }
  - log: { bind: log, lines: 12 }
  - approve:
      prompt: Ship phase 2?
      send: "Approved phase 2, go ahead"
      reject: "Hold phase 2"
```

Agent push: `tuicraft push steps '[{"title":"Migrate sessions","status":"done"}]'`.

Custom block: `- custom: ./blocks/burndown.tsx` exporting a component that receives `{ data, theme, send }`.

## Built-in blocks (v1)

- **Content**: heading, markdown, callout, table, stats (key-value), code, diff.
- **Progress**: steps, checklist, progress bar, sparkline, log tail.
- **Graphs**: connected tree, org chart (as in the session tree), flow diagram.
- **Two-way**: approve or reject, choose one, multi-select, text input.
- **Layout**: columns, rows, card, tabs. Every layout reflows by width (wide, medium, narrow).

## CLI

| Command                         | What it does                                                |
| ------------------------------- | ----------------------------------------------------------- |
| `tuicraft open <app>`           | Open or focus the sidecar for this session and show the app |
| `tuicraft show <spec.yaml\|->`  | One-off app from a file or stdin                            |
| `tuicraft push <source> <json>` | Update an agent-push source                                 |
| `tuicraft new <name>`           | Scaffold an app spec                                        |
| `tuicraft list`                 | Apps in this project and globally                           |
| `tuicraft themes`               | List themes, preview light and dark                         |
| `tuicraft doctor`               | Detect terminal, multiplexer, theme mode, Node version      |

## Architecture

```
apps/web/                     website and docs (tuicraft.xyz), Next.js static export on GitHub Pages
packages/tuicraft/            the npm package (CLI + sidecar)
  src/cli.ts                  thin entry: open, show, push never load OpenTUI
  src/features/
    cli/        commands, socket client, session detection
    sidecar/    pane process, app tabs, socket server, trust screen, action log
    spec/       zod schemas, YAML/JSON parser, agent-readable errors
    sources/    hub plus cmd, push, file, http, stream drivers
    blocks/     OpenTUI React blocks (one file per block), layout, focus
    themes/     presets with light and dark tokens, mode detection
    adapters/   rex, tmux, wezterm, kitty, zellij
    trust/      fingerprint of commands, URLs, custom code and sends; approval store
  src/shared/   exec, paths, durations
  examples/     ready-made apps
plugin/                       Claude Code plugin and Agent Skills skill
brand/                        logo, favicons, social images
.github/workflows/            CI, release, pages
```

- The sidecar is one long-lived process per agent session. It listens on a local socket for `open`, `push` and `show`.
- Each adapter implements `detect()`, `openSplit(cmd)`, `sendText(text)` and `originPane()`. The origin pane comes from `REX_BLOCK`, `TMUX_PANE`, `WEZTERM_PANE`, `KITTY_WINDOW_ID` or `ZELLIJ_PANE_ID`.
- Box drawing is done on a character grid (as in the fixed session tree), so connectors line up exactly.

## Skill behaviour

- Teaches the agent the spec format, blocks, sources and when to open an app.
- Opens a live plan app for multi-step work and ticks steps with `tuicraft push`.
- Uses two-way blocks for decisions instead of asking in chat when a sidecar is available.
- Respects `trigger: on-request` in config.

## v1 deliverables

1. Repo, build, Biome, strict typecheck, test layers, size budget, CI matrix.
2. Spec engine, five source types, trust store.
3. OpenTUI blocks, responsive layout, theme engine with light and dark detection and live switching.
4. Five adapters.
5. CLI and sidecar.
6. Six theme presets.
7. Skill (SKILL.md) and Claude Code plugin manifest.
8. Five example apps.
9. README with recorded demos (VHS), CI, npm publish with provenance.

## Needs Majid

- Create the public repo `MajidRaimi/tuicraft` and publish to npm (go-ahead, plus an npm token in GitHub secrets).
