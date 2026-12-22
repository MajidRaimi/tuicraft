---
title: Two-way
description: How approve, choose, multiselect, input and checklist send your answer back to the agent, and how to control when the agent opens apps.
order: 9
---

# Two-way

Some blocks are questions. When you answer one in the sidecar, tuicraft types a message into the agent's pane and presses Enter. The agent receives it as if you had typed it yourself, so it works with any agent that accepts typed input in its terminal, and with a plain shell. Claude Code, OpenCode and Pi are tested; see [Agents](./agents.md).

## The blocks

| Block         | You do               | Sends                                                                            |
| ------------- | -------------------- | -------------------------------------------------------------------------------- |
| `approve`     | Press `Y` or `N`     | `send` on approve, `reject` on reject                                            |
| `choose`      | Pick one option      | `send`, with `{value}` and `{label}` of the chosen option                        |
| `multiselect` | Pick several options | `send`, with `{values}` and `{labels}` of the picked options, joined with `, `   |
| `input`       | Type an answer       | `send`, with `{text}` as your trimmed text                                       |
| `checklist`   | Tick items           | `send` (optional), with `{checked}` and `{unchecked}` as labels joined with `, ` |

A placeholder that the block does not fill is sent as written.

```yaml
title: Next step
layout:
  - approve:
      prompt: Deploy the fix to staging?
      send: Approved. Deploy the fix to staging and report the health checks.
      reject: Do not deploy yet. Wait for my next message.
      approveLabel: Deploy
      rejectLabel: Wait
  - choose:
      prompt: Which branch should I base it on?
      options:
        - { label: main, value: main }
        - { label: release/2.4, value: release/2.4 }
      send: "Base the fix on {value}."
  - input:
      prompt: Anything else?
      placeholder: constraints, names, deadlines
      send: "Also: {text}"
```

## Writing good `send` text

The text becomes the agent's next instruction, so write it as one:

- Say what to do, not only what was picked: `Use {value} for the job queue. Go ahead with the plan for it.` reads better to an agent than `{value}`.
- Make the reject path explicit: `Do not merge yet. List what still blocks this PR.`
- Keep it to one line. New lines are flattened to spaces before typing, because Enter would submit a partial message.

## Keys

| Key                | Action                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| `Tab`, `Shift+Tab` | Move focus between two-way blocks. The first one has focus when the app opens.                       |
| `Y` / `N`          | Approve or reject the focused `approve` block.                                                       |
| Left, Right        | Move between the approve and reject buttons.                                                         |
| `Enter`            | Press the highlighted button, choose the highlighted option, or send.                                |
| Up, Down           | Move between options in `choose`, `multiselect` and `checklist` (`j`, `k` also work in `checklist`). |
| `Space`            | Toggle the highlighted item in `multiselect` and `checklist`.                                        |

`approve`, `choose`, `multiselect` and `input` answer once. After that they show what they sent.

## Delivery

After typing, the sidecar reads the agent pane's screen back and checks that the text is there. The footer shows one of:

- `delivered: <text>`: typed and seen on screen.
- `sent, not confirmed on screen: <text>`: typed, but the text was not found when the screen was read (for example, the agent redrew its prompt).
- `could not send: <reason>`: the terminal refused, for example because the pane closed.

Every send is recorded with its result in `~/.local/state/tuicraft/actions.jsonl`, one JSON object per line.

## What the agent does with it

With the tuicraft skill, the agent opens a two-way block when it needs a decision, tells you in one line what is waiting, and ends its turn. Your answer arrives as the next user message and it continues from there. It does not assume an answer.

## Only open on request

By default the agent opens apps when they help: plans for multi-step work, long explanations, decisions. To have it open apps only when you ask, set:

```bash
export TUICRAFT_TRIGGER=on-request
```

The skill reads this variable before opening anything; the CLI itself does not. Put it in your shell profile, which works for every agent started from that shell. Claude Code can also take it from the `env` section of its `settings.json`:

```json
{
  "env": {
    "TUICRAFT_TRIGGER": "on-request"
  }
}
```

With it set, "open a dashboard of this repo" still works; the agent just stops opening plans and decision screens on its own.
