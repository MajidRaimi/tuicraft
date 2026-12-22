---
title: Blocks
description: A tour of the built-in blocks and containers, grouped by what you use them for, from content and progress to graphs, two-way answers, layout and custom code.
order: 5
---

# Blocks

A block is one piece of an app: a heading, a table, a live log, an approve button. You place blocks in `layout`, and most of them can read live data from a source with `bind`. This page shows what each group is for. The [spec reference](./spec-reference.md#blocks) has every prop.

Every block is written the same way, as a map with one key naming the type:

```yaml
- callout: { tone: info, text: "Three phases, one open question." }
```

## Content

| Block     | Use it for                                                                                                                                                  |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `heading` | Section titles, three levels.                                                                                                                               |
| `text`    | A sentence, or a single live value such as a version or a branch name.                                                                                      |
| `callout` | Something the reader should not miss. Six tones from `neutral` to `danger`.                                                                                 |
| `table`   | Rows of records: CI checks, changed files, pods, endpoints. Numeric columns align right; status words such as `passed`, `failed` and `pending` are colored. |
| `stats`   | A row of key numbers as tiles, each with an optional tone and trend arrow.                                                                                  |
| `code`    | Source code with syntax colors, static or read live from a file.                                                                                            |
| `diff`    | A unified diff, split per file with added and removed counts.                                                                                               |

```yaml
title: Release summary
layout:
  - heading: { text: Release 2.4 }
  - callout: { tone: success, title: Shipped, text: All checks passed and the rollout finished at 14:20. }
  - stats:
      items:
        - { label: Commits, value: 38 }
        - { label: Files, value: 112 }
        - { label: Error rate, value: 0.2%, tone: success, trend: down }
  - table:
      columns: [area, change]
      rows:
        - { area: auth, change: OAuth provider added }
        - { area: billing, change: Invoices moved to the new store }
```

## Progress

| Block       | Use it for                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------ |
| `steps`     | A plan the agent updates as it works. Shows `N/M done`, a spinner on the active step, and an optional detail line. |
| `checklist` | Items to tick. Can send the ticked items to the agent.                                                             |
| `progress`  | A bar for a fraction from 0 to 1.                                                                                  |
| `sparkline` | A small line chart of a list of numbers.                                                                           |
| `log`       | The latest lines of a log or a running command.                                                                    |

The most common pattern is a plan bound to a `push` source:

```yaml
title: Rate limiting
sources:
  steps:
    push:
      - { title: Read the request pipeline, status: done }
      - { title: Add the limiter middleware, status: active }
      - { title: Write tests, status: todo }
layout:
  - steps: { bind: steps }
```

The agent runs `tuicraft push steps '[...]'` with the full list each time a step changes.

## Graphs

| Block  | Use it for                                                                                                                                                                                                       |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tree` | Hierarchies: modules in a codebase, services and their parts, projects and sessions. Draws an org chart when the pane is wide enough and an indented tree otherwise. Nodes can carry a status and a detail line. |
| `flow` | A small diagram of steps and arrows, such as a pipeline or a request path.                                                                                                                                       |

```yaml
title: Pipeline
layout:
  - flow:
      nodes:
        - { id: build, label: Build, status: done }
        - { id: test, label: Test, status: working }
        - { id: deploy, label: Deploy }
      edges:
        - { from: build, to: test }
        - { from: test, to: deploy, label: on green }
```

## Two-way

These blocks send your answer to the agent. The sidecar types the text into the agent's pane and presses Enter, so it arrives as a normal message. See [Two-way](./two-way.md).

| Block         | Use it for                                                          |
| ------------- | ------------------------------------------------------------------- |
| `approve`     | Yes or no on one action: merge, deploy, roll back, run a migration. |
| `choose`      | Pick one option.                                                    |
| `multiselect` | Pick several options.                                               |
| `input`       | Type a free-form answer.                                            |
| `checklist`   | Confirm a list of items.                                            |

```yaml
title: Cache layer
layout:
  - choose:
      prompt: Which cache should I add?
      options:
        - { label: In-process LRU, value: an in-process LRU cache }
        - { label: Redis, value: Redis }
      send: "Use {value} for the cache layer."
```

`Tab` and `Shift+Tab` move focus between two-way blocks. The first one has focus when the app opens.

## Containers

| Container | What it does                                                       |
| --------- | ------------------------------------------------------------------ |
| `columns` | Places blocks side by side with equal widths.                      |
| `rows`    | Stacks blocks. Handy inside a column.                              |
| `card`    | Draws a rounded border with an optional title around its children. |
| `tabs`    | Groups blocks under titles.                                        |

```yaml
title: Two columns
sources:
  steps: { push: [] }
  log: { stream: "tail -F app.log" }
layout:
  - columns:
      - card:
          title: Plan
          children:
            - steps: { bind: steps }
      - card:
          title: Log
          children:
            - log: { bind: log, lines: 12 }
```

## Custom

The `custom` block points at a component file for something no built-in block covers. Its default export is a React function component that receives `props`, `theme` and `send`. Custom code always appears on the trust screen, so prefer built-in blocks where you can. See [spec reference](./spec-reference.md#custom).
