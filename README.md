# tuicraft

Build any live terminal app and open it next to your agent session.

tuicraft is an agent skill and a CLI. Your agent (or you) describes an app as blocks bound to live data. tuicraft renders it with [OpenTUI](https://github.com/anomalyco/opentui) in a sidecar pane beside the agent, follows your terminal's light or dark mode, and sends your clicks and answers back to the agent.

> Work in progress. The design lives in [SPEC.md](SPEC.md). Follow along as v1 is built in public.

## What it will do

- **Live apps, not screenshots.** Bind blocks to shell commands, files, HTTP endpoints, log streams or values the agent pushes.
- **Two-way.** Approve a plan, pick an option or tick a checklist, and the answer lands in the agent's session.
- **Next to your session.** Opens as a split in Rex, tmux, WezTerm, Kitty or Zellij.
- **Your theme.** Full theme files with light and dark variants that follow the terminal.
- **Works with your harness.** A Claude Code plugin and a standard Agent Skills skill.

## License

MIT
