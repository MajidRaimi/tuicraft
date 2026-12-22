---
title: Agents
description: Which coding agents tuicraft has been tested with, how each one loads the skill, and how answers reach it.
order: 2
---

# Agents

tuicraft is not tied to one agent. The skill tells the agent to run shell commands (`tuicraft show`, `tuicraft push`), and answers from the sidecar are typed into the agent's pane as if you had typed them. Any coding agent that runs in a terminal pane, can run shell commands and accepts typed input can use it.

## Tested agents

Tested end to end on 2026-12-22 with tuicraft 0.1.0 from npm and the skill installed from GitHub with the skills CLI, each agent in its own tmux session. In each run the agent read the skill, opened a tuicraft plan with an approve block, received the approval typed into its prompt (the sidecar reported it delivered), and implemented the change.

| Agent                         | Opened plan and approve block | Received the approval | Ticked plan steps with `tuicraft push` |
| ----------------------------- | ----------------------------- | --------------------- | -------------------------------------- |
| Claude Code                   | Yes                           | Yes                   | Yes, live as it worked                 |
| OpenCode                      | Yes                           | Yes                   | In one of two runs                     |
| Pi ([pi.dev](https://pi.dev)) | Yes                           | Yes                   | Yes, live as it worked                 |

OpenCode skipped the step updates in its first run and ticked every step in the recorded run. Ticking is up to the agent, so treat it as likely rather than guaranteed.

## Other agents

The skills CLI installs the skill for 70+ agents, including Codex, Gemini CLI, Amp, Cursor, GitHub Copilot, Goose, Cline and Zed. They should work for the same reason the tested ones do: tuicraft is driven by shell commands and answers arrive as typed text. They are not yet tested. If you try one, an issue with what you saw is welcome.

## How each agent loads the skill

Install the skill with the open [skills CLI](https://skills.sh):

```bash
npx skills add MajidRaimi/tuicraft
```

It finds `plugin/skills/tuicraft/SKILL.md` in the repository and installs it for your agents. `-a <agent>` picks the agents, and `-g` installs globally instead of into the current project.

- **Claude Code** reads skills from `.claude/skills`, where the skills CLI puts it. You can use the plugin instead:

  ```text
  /plugin marketplace add MajidRaimi/tuicraft
  /plugin install tuicraft@tuicraft
  ```

- **OpenCode** and **Pi** pick the skill up from `.agents/skills`, where the skills CLI installs it for them.
- **Other agents** get it in whatever folder the skills CLI uses for them, which is `.agents/skills` for most.

The skill also needs the CLI on the machine: `bunx tuicraft` runs it without installing, and `bun add -g tuicraft` puts `tuicraft` on your `PATH`. Both need [Bun](https://bun.sh) 1.3 or later.

## How answers reach the agent

When you answer a two-way block (approve, choose, multi-select, input, checklist), tuicraft types the `send` text into the agent's pane by pane id and presses Enter. The agent receives it as your next message. Nothing agent-specific is involved: no API, no hook, no plugin, only the terminal. See [Two-way](./two-way.md).

The agent has to run inside a terminal tuicraft can split and type into. Rex and tmux are tested. WezTerm, Kitty and Zellij are in beta. In Ghostty, run tmux (or Zellij, beta) inside it. See [Terminals](./terminals.md).

## Only open on request

By default the agent opens apps when they help. To have it open apps only when you ask, set `TUICRAFT_TRIGGER=on-request` in the agent's environment. The skill reads it; the CLI does not.

Setting it in your shell profile works for every agent started from that shell:

```bash
export TUICRAFT_TRIGGER=on-request
```

Claude Code can also take it from the `env` section of its `settings.json`:

```json
{
  "env": {
    "TUICRAFT_TRIGGER": "on-request"
  }
}
```

See [Two-way](./two-way.md#only-open-on-request).
