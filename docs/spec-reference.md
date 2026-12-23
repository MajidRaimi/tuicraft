---
title: Spec reference
description: The complete app format. Every top-level key, block, container and source, with props tables and examples.
order: 4
---

# Spec reference

An app is a YAML or JSON document. tuicraft validates it before anything opens; unknown keys are errors, so a typo never fails silently.

## Contents

- [App](#app)
- [Binding data](#binding-data)
- Blocks: [heading](#heading), [text](#text), [callout](#callout), [table](#table), [stats](#stats), [code](#code), [diff](#diff), [steps](#steps), [checklist](#checklist), [progress](#progress), [sparkline](#sparkline), [log](#log), [tree](#tree), [flow](#flow), [approve](#approve), [choose](#choose), [multiselect](#multiselect), [input](#input), [custom](#custom)
- [Containers](#containers): columns, rows, card, tabs
- Sources: [cmd](#cmd), [push](#push), [file](#file), [http](#http), [stream](#stream)
- [Shared values](#shared-values): durations, parse modes, tones, statuses
- [Errors](#errors)
- [YAML tips](#yaml-tips)

## App

| Key           | Type   | Required | Notes                                                                                            |
| ------------- | ------ | -------- | ------------------------------------------------------------------------------------------------ |
| `title`       | string | yes      | Names the app on the trust screen and in CLI output. The pane does not draw it.                  |
| `description` | string | no       | One sentence on what the app is for.                                                             |
| `theme`       | string | no       | A theme id such as `tokyo-night`. Unknown ids fall back to `neutral`. See [Themes](./themes.md). |
| `sources`     | map    | no       | Source name to source. Names start with a letter and use letters, digits, `-` and `_`.           |
| `layout`      | list   | yes      | At least one block.                                                                              |

```yaml
title: Auth rollout
description: A live plan the agent ticks off as it works.
theme: neutral
sources:
  steps:
    push:
      - { title: Read the current auth flow, status: done }
      - { title: Add the OAuth provider, status: active }
layout:
  - steps: { bind: steps }
```

A block is a map with exactly one key, the block type. Its value holds the props.

## Binding data

Blocks marked **bindable** take two extra props:

| Prop   | Type   | Notes                                                                         |
| ------ | ------ | ----------------------------------------------------------------------------- |
| `bind` | string | The name of a source in `sources`. A name that does not exist is an error.    |
| `path` | string | A dot path into the source's value, such as `summary.items` or `rows.0.name`. |

A bound value has the same shape as the static prop it stands in for: a list of objects for a table's `rows`, a list of `{ label, value }` for stats, a number from 0 to 1 for progress, and so on. Each block below lists the shape it reads. When a block has both a static prop and `bind`, the static prop is used.

```yaml
title: Rollout
sources:
  rollout:
    cmd: |
      echo '{"progress": 0.5, "stats": [{"label": "Ready", "value": 2}, {"label": "Desired", "value": 4}]}'
    every: 5s
    parse: json
layout:
  - progress: { bind: rollout, path: progress, label: Replicas updated }
  - stats: { bind: rollout, path: stats }
```

## Blocks

### heading

| Prop    | Type            | Required | Notes                                                                   |
| ------- | --------------- | -------- | ----------------------------------------------------------------------- |
| `text`  | string          | yes      |                                                                         |
| `level` | `1`, `2` or `3` | no       | Default 1. Level 1 is upper case and bold, level 2 bold, level 3 muted. |

Optional. Use it to split sections. An app does not need one at the top, because its title is not drawn in the pane.

```yaml
- heading: { text: Deploy, level: 2 }
```

### text

Bindable. Bound value: a string. Lists of strings are joined with new lines; other values are shown as JSON.

| Prop           | Type   | Required | Notes                              |
| -------------- | ------ | -------- | ---------------------------------- |
| `text`         | string | no       | Static text.                       |
| `bind`, `path` |        | no       | See [Binding data](#binding-data). |

```yaml
- text: { text: "Phase 2 of 3: sessions move to the new store." }
```

### callout

| Prop    | Type   | Required | Notes                                        |
| ------- | ------ | -------- | -------------------------------------------- |
| `text`  | string | yes      |                                              |
| `title` | string | no       | A bold first line.                           |
| `tone`  | tone   | no       | Default `info`. Sets the color and the icon. |

```yaml
- callout:
    { tone: warning, title: Heads up, text: The migration locks the sessions table for about 20 seconds. }
```

### table

Bindable. Bound value: a list of objects (one per row). A single object is shown as one row.

| Prop           | Type             | Required | Notes                                                                                                                                 |
| -------------- | ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`      | list             | yes      | Each item is a key string or `{ key, label?, align? }`. `align` is `left` or `right`. An empty list shows every key of the first row. |
| `rows`         | list of objects  | no       | Static rows.                                                                                                                          |
| `limit`        | positive integer | no       | Show at most this many rows; the rest are counted below the table.                                                                    |
| `bind`, `path` |                  | no       |                                                                                                                                       |

Columns whose values are all numbers are right-aligned unless you set `align`. Cells with status words (`passed`, `success`, `ready`, `failed`, `error`, `running`, `pending`, `skipped` and similar) are colored to match. On a narrow pane, columns that do not fit are dropped from the right.

```yaml
- table:
    columns: [name, { key: state, label: status }, { key: ms, label: time (ms), align: right }]
    rows:
      - { name: unit, state: passed, ms: 812 }
      - { name: e2e, state: running, ms: 0 }
    limit: 10
```

### stats

Bindable. Bound value: a list in the `items` shape, or a map of label to value (`{ "Open": 4, "Closed": 12 }`).

| Prop           | Type | Required | Notes                                                                                                           |
| -------------- | ---- | -------- | --------------------------------------------------------------------------------------------------------------- |
| `items`        | list | no       | Each item: `{ label, value, tone?, trend? }`. `value` is a string or number; `trend` is `up`, `down` or `flat`. |
| `bind`, `path` |      | no       |                                                                                                                 |

Items are laid out as tiles that wrap to the pane width.

```yaml
- stats:
    items:
      - { label: Passed, value: 412, tone: success }
      - { label: Failed, value: 3, tone: danger, trend: down }
      - { label: Coverage, value: 87%, trend: up }
```

### code

Bindable. Bound value: a string, such as a `file` source with `parse: text`.

| Prop           | Type   | Required | Notes                                                               |
| -------------- | ------ | -------- | ------------------------------------------------------------------- |
| `code`         | string | no       | Static source.                                                      |
| `language`     | string | no       | Used for syntax colors, for example `typescript`, `python`, `bash`. |
| `bind`, `path` |        | no       |                                                                     |

```yaml
- code:
    language: bash
    code: |
      bun install
      bun test
```

### diff

Bindable. Bound value: a unified diff as a string, such as the output of `git diff` or `gh pr diff` with `parse: text`.

| Prop           | Type   | Required | Notes        |
| -------------- | ------ | -------- | ------------ |
| `diff`         | string | no       | Static diff. |
| `bind`, `path` |        | no       |              |

Multi-file diffs are split per file, with a header showing the file name and the added and removed line counts.

```yaml
- diff: { bind: changes }
```

### steps

Bindable. Bound value: a list in the `items` shape. Usually bound to a `push` source the agent updates.

| Prop           | Type | Required | Notes                                                                          |
| -------------- | ---- | -------- | ------------------------------------------------------------------------------ |
| `items`        | list | no       | Each item: `{ title, status, detail? }`. Status is a [step status](#statuses). |
| `bind`, `path` |      | no       |                                                                                |

Shows `N/M done` above a connected list, a spinner on `active` steps, and `detail` under its step. Keep titles unique within one list.

```yaml
- steps:
    items:
      - { title: Write the migration, status: done }
      - { title: Backfill, status: active, detail: 40k of 120k rows }
      - { title: Switch reads, status: todo }
```

### checklist

Bindable and two-way. Bound value: a list in the `items` shape.

| Prop           | Type   | Required | Notes                                                                              |
| -------------- | ------ | -------- | ---------------------------------------------------------------------------------- |
| `items`        | list   | no       | Each item: `{ label, checked? }`.                                                  |
| `send`         | string | no       | Sent on Enter. `{checked}` and `{unchecked}` become those labels joined with `, `. |
| `bind`, `path` |        | no       |                                                                                    |

```yaml
- checklist:
    items:
      - label: Tests cover the new behavior
      - label: Changelog updated
        checked: true
    send: "Review checklist. Confirmed: {checked}. Open: {unchecked}"
```

### progress

Bindable. Bound value: a number from 0 to 1.

| Prop           | Type           | Required | Notes              |
| -------------- | -------------- | -------- | ------------------ |
| `value`        | number, 0 to 1 | no       | Fraction complete. |
| `label`        | string         | no       |                    |
| `bind`, `path` |                | no       |                    |

```yaml
- progress: { value: 0.65, label: Backfill }
```

### sparkline

Bindable. Bound value: a list of numbers.

| Prop           | Type            | Required | Notes |
| -------------- | --------------- | -------- | ----- |
| `values`       | list of numbers | no       |       |
| `label`        | string          | no       |       |
| `bind`, `path` |                 | no       |       |

```yaml
- sparkline: { values: [3, 5, 2, 8, 13, 7, 9], label: Deploys per day }
```

### log

Bindable. Bound value: a list of lines, usually from a `stream` source.

| Prop           | Type             | Required | Notes                                 |
| -------------- | ---------------- | -------- | ------------------------------------- |
| `lines`        | positive integer | no       | How many of the latest lines to show. |
| `bind`, `path` |                  | no       |                                       |

```yaml
- log: { bind: server, lines: 15 }
```

### tree

Bindable. Bound value: one node in the `root` shape, or a list of nodes.

| Prop           | Type                        | Required | Notes                                                                                                                                         |
| -------------- | --------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `root`         | node                        | no       | `{ label, status?, detail?, children? }`. `status` is a [node status](#statuses); `children` is a list of nodes.                              |
| `layout`       | `auto`, `chart` or `indent` | no       | `chart` draws a top-down org chart, `indent` an indented tree. `auto` (default) uses a chart when the columns fit the pane, otherwise indent. |
| `bind`, `path` |                             | no       |                                                                                                                                               |

A node without a status takes one from its children: working, waiting or failed if any child is, done if all children are.

```yaml
- tree:
    layout: indent
    root:
      label: api
      children:
        - { label: auth, status: done }
        - label: billing
          status: working
          detail: migrating invoices
          children:
            - { label: invoices, status: working }
            - { label: refunds, status: idle }
```

### flow

Static only.

| Prop    | Type | Required | Notes                                                                 |
| ------- | ---- | -------- | --------------------------------------------------------------------- |
| `nodes` | list | yes      | Each node: `{ id, label, status? }`, with a [node status](#statuses). |
| `edges` | list | yes      | Each edge: `{ from, to, label? }`, using node ids.                    |

```yaml
- flow:
    nodes:
      - { id: build, label: Build, status: done }
      - { id: test, label: Test, status: working }
      - { id: ship, label: Ship }
    edges:
      - { from: build, to: test }
      - { from: test, to: ship, label: green }
```

### approve

Two-way.

| Prop           | Type   | Required | Notes                                                        |
| -------------- | ------ | -------- | ------------------------------------------------------------ |
| `prompt`       | string | yes      | The question.                                                |
| `send`         | string | yes      | Typed into the agent's pane when you approve.                |
| `reject`       | string | no       | Typed when you reject. Without it there is no reject button. |
| `approveLabel` | string | no       | Default `Approve`.                                           |
| `rejectLabel`  | string | no       | Default `Reject`.                                            |

When focused: `Y` approves, `N` rejects, the arrow keys move between buttons, `Enter` presses the highlighted one. The block answers once, then shows what it sent.

```yaml
- approve:
    prompt: Run the migration on production?
    send: Approved. Run the production migration now and report the row counts.
    reject: Do not run the migration. Wait for my next message.
    approveLabel: Run it
    rejectLabel: Hold
```

### choose

Two-way.

| Prop      | Type   | Required | Notes                                                                                                           |
| --------- | ------ | -------- | --------------------------------------------------------------------------------------------------------------- |
| `prompt`  | string | yes      |                                                                                                                 |
| `options` | list   | yes      | At least one. Each option is a string, or `{ label, value }`.                                                   |
| `send`    | string | yes      | `{value}` becomes the chosen option's value and `{label}` its label (both the string itself for plain options). |

```yaml
- choose:
    prompt: Which database?
    options:
      - { label: Postgres (already running), value: Postgres }
      - SQLite
    send: "Use {value}. Continue with the schema."
```

### multiselect

Two-way.

| Prop      | Type   | Required | Notes                                                                                                      |
| --------- | ------ | -------- | ---------------------------------------------------------------------------------------------------------- |
| `prompt`  | string | yes      |                                                                                                            |
| `options` | list   | yes      | Same shape as `choose`.                                                                                    |
| `send`    | string | yes      | `{values}` and `{labels}` become the picked options joined with `, `. Nothing is sent until one is picked. |

```yaml
- multiselect:
    prompt: Which services get the new logger?
    options: [api, worker, scheduler, web]
    send: "Add the new logger to: {values}"
```

### input

Two-way.

| Prop          | Type   | Required | Notes                                                              |
| ------------- | ------ | -------- | ------------------------------------------------------------------ |
| `prompt`      | string | yes      |                                                                    |
| `placeholder` | string | no       | Hint shown while the field is empty.                               |
| `send`        | string | yes      | `{text}` becomes the typed text, trimmed. Empty input is not sent. |

```yaml
- input:
    prompt: Anything else before I start?
    placeholder: constraints, names, deadlines
    send: "Before you start: {text}"
```

### custom

| Prop    | Type   | Required | Notes                                                          |
| ------- | ------ | -------- | -------------------------------------------------------------- |
| `file`  | string | yes      | Path to a component file, relative to where the app is opened. |
| `props` | map    | no       | Passed to the component.                                       |

The escape hatch for something no built-in block covers. The file's default export must be a React function component for OpenTUI. It receives `props` (the object from the spec), `theme` (the resolved theme, with its color tokens) and `send(text)` (types text into the agent pane). If the file fails to load or throws, the block shows the error instead. The file's content hash is part of the trust fingerprint, so editing the file asks for approval again.

```yaml
- custom: { file: ./blocks/burndown.tsx, props: { sprint: 14 } }
```

## Containers

Containers hold blocks and can nest.

| Container | Body                          | Notes                                    |
| --------- | ----------------------------- | ---------------------------------------- |
| `columns` | list of blocks                | Side by side, equal widths.              |
| `rows`    | list of blocks                | Stacked. Useful inside `columns`.        |
| `card`    | `{ title?, children }`        | A rounded border with an optional title. |
| `tabs`    | list of `{ title, children }` | Titled groups of blocks.                 |

```yaml
- columns:
    - card:
        title: Plan
        children:
          - steps: { bind: steps }
    - rows:
        - stats: { bind: summary }
        - sparkline: { bind: trend }
- tabs:
    - title: Overview
      children:
        - callout: { text: Start here. }
    - title: Code
      children:
        - code: { bind: entry, language: typescript }
```

## Sources

Each source is exactly one of the five types below.

### cmd

Runs a shell command (`sh -c`) and uses its standard output.

| Prop      | Type       | Required | Notes                                                                          |
| --------- | ---------- | -------- | ------------------------------------------------------------------------------ |
| `cmd`     | string     | yes      |                                                                                |
| `every`   | duration   | no       | Run again this long after each run finishes. Without it the command runs once. |
| `parse`   | parse mode | no       | See [parse modes](#parse-modes).                                               |
| `cwd`     | string     | no       | Directory to run in, relative to where the app was opened.                     |
| `timeout` | duration   | no       | Stop the command after this long. Default `30s`.                               |

A non-zero exit is an error; the message is the last line of standard error. The block keeps the last good value.

```yaml
title: Recent commits
sources:
  commits:
    cmd: |
      git log -n 10 --format='%h%x09%s%x09%ar' | jq -R -s '
        split("\n") | map(select(length > 0) | split("\t") | {hash: .[0], subject: .[1], when: .[2]})'
    every: 15s
    parse: json
layout:
  - table: { bind: commits, columns: [hash, subject, when] }
```

### push

A value the agent (or you) sets with `tuicraft push`.

| Prop   | Type | Required | Notes                                                  |
| ------ | ---- | -------- | ------------------------------------------------------ |
| `push` | any  | yes      | The starting value. Use `null` or `[]` to start empty. |

```yaml
title: Plan
sources:
  steps:
    push:
      - { title: Write the migration, status: active }
      - { title: Backfill, status: todo }
layout:
  - steps: { bind: steps }
```

```bash
tuicraft push steps '[{"title":"Write the migration","status":"done"},{"title":"Backfill","status":"active"}]'
```

### file

Reads a file and reads it again whenever it changes.

| Prop    | Type       | Required | Notes                                      |
| ------- | ---------- | -------- | ------------------------------------------ |
| `file`  | string     | yes      | Path relative to where the app was opened. |
| `parse` | parse mode | no       | `text` for code, `json` for data.          |

A missing file shows as waiting and is picked up when it appears.

```yaml
title: Entry point
sources:
  entry: { file: src/index.ts, parse: text }
layout:
  - code: { bind: entry, language: typescript }
```

### http

Fetches a URL with GET.

| Prop      | Type           | Required | Notes                                                |
| --------- | -------------- | -------- | ---------------------------------------------------- |
| `http`    | URL            | yes      |                                                      |
| `every`   | duration       | no       | Poll interval. Without it the URL is fetched once.   |
| `parse`   | parse mode     | no       | Usually `json`.                                      |
| `headers` | map of strings | no       | Request headers.                                     |
| `timeout` | duration       | no       | Give up on a request after this long. Default `10s`. |

A status outside 2xx is an error, such as `HTTP 503 Service Unavailable`.

```yaml
title: API health
sources:
  health:
    http: https://api.example.com/healthz
    every: 10s
    parse: json
layout:
  - text: { bind: health, path: status }
```

### stream

Runs a long-lived command and keeps its most recent output lines.

| Prop     | Type                    | Required | Notes                                                                      |
| -------- | ----------------------- | -------- | -------------------------------------------------------------------------- |
| `stream` | string                  | yes      | A command that keeps writing, such as `tail -F app.log`. Run with `sh -c`. |
| `parse`  | `lines` or `json-lines` | no       | Default `lines`. With `json-lines`, lines that are not JSON are skipped.   |
| `keep`   | integer, 1 to 10000     | no       | How many recent lines to keep. Default 200.                                |
| `cwd`    | string                  | no       | Directory to run in, relative to where the app was opened.                 |

Only standard output is captured; add `2>&1` for tools that log to standard error. When the command exits with a non-zero code, the source shows the error and keeps its lines.

```yaml
title: Dev server
sources:
  server: { stream: "bun run dev 2>&1", keep: 500 }
layout:
  - log: { bind: server, lines: 15 }
```

## Shared values

### Durations

An integer and a unit: `500ms`, `10s`, `2m`, `1h`.

### Parse modes

| `parse`      | Result                                                 |
| ------------ | ------------------------------------------------------ |
| left out     | JSON if the output parses as JSON, otherwise the text. |
| `json`       | Parsed JSON. Output that is not JSON is an error.      |
| `text`       | One string, trailing whitespace removed.               |
| `lines`      | A list of strings, one per line.                       |
| `json-lines` | A list of values, one JSON document per line.          |

### Tones

`neutral`, `info`, `success`, `warning`, `danger`, `accent`.

### Statuses

| Used by    | Values                                         |
| ---------- | ---------------------------------------------- |
| steps      | `todo`, `active`, `done`, `failed`, `skipped`  |
| tree, flow | `idle`, `working`, `waiting`, `done`, `failed` |

## Errors

Every problem is reported with its path, and nothing opens until all are fixed:

```text
tuicraft open: this app is not valid:
  layout[1].table.columns: Invalid input: expected array, received undefined
  layout[2].steps.bind: no source named "step"; sources are steps, clock
usage: tuicraft open <app.yaml | name>
```

The CLI exits with code 1, so an agent can read the paths, fix the spec and run the command again.

## YAML tips

- Quote a plain string that contains `: ` (colon and space), or a comma inside `{ }`.
- Put multi-line shell commands in a `|` block. Backslashes and quotes inside it are kept as written.
- JSON works anywhere YAML does, so a spec can be a single JSON object.
