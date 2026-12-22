# Blocks

Every block is a one-key map: `- <type>: { props }`. Unknown props are errors. Blocks marked **bindable** accept `bind` (a source name) and `path` (a dot path into the source value, such as `summary.items.0`). When both a static prop and `bind` are given, the static prop wins.

Tones: `neutral`, `info`, `success`, `warning`, `danger`, `accent`.

## Contents

- Content: heading, text, callout, table, stats, code, diff
- Progress: steps, checklist, progress, sparkline, log
- Graphs: tree, flow
- Two-way: approve, choose, multiselect, input (and checklist)
- Escape hatch: custom
- Containers: columns, rows, card, tabs

## Content

### heading

| Prop    | Type      | Notes                                        |
| ------- | --------- | -------------------------------------------- |
| `text`  | string    | Required.                                    |
| `level` | 1, 2 or 3 | Default 1. Level 1 is upper case and strong. |

Optional. Use it to split sections; an app does not need one at the top, since its title is not drawn in the pane.

```yaml
- heading: { text: Rollout, level: 2 }
```

### text (bindable)

| Prop           | Type   | Notes                                                  |
| -------------- | ------ | ------------------------------------------------------ |
| `text`         | string | Static text.                                           |
| `bind`, `path` |        | Bound value: a string. Other values are shown as JSON. |

```yaml
- text: { text: "Phase 2 of 3: sessions move to the new store." }
- text: { bind: version }
```

### callout

| Prop    | Type   | Notes                     |
| ------- | ------ | ------------------------- |
| `text`  | string | Required.                 |
| `title` | string | Optional bold first line. |
| `tone`  | tone   | Default `info`.           |

```yaml
- callout:
    { tone: warning, title: Heads up, text: The migration locks the sessions table for about 20 seconds. }
```

### table (bindable)

| Prop           | Type             | Notes                                                                            |
| -------------- | ---------------- | -------------------------------------------------------------------------------- |
| `columns`      | list             | Required. Each item is a key string or `{ key, label?, align?: left or right }`. |
| `rows`         | list of objects  | Static rows.                                                                     |
| `limit`        | positive integer | Show at most this many rows.                                                     |
| `bind`, `path` |                  | Bound value: a list of objects, the same shape as `rows`.                        |

Status words such as `success`, `failed`, `running` and `pending` are colored by tone, and numeric columns align right. In a narrow pane, cells are cut to fit and trailing columns are hidden, so put the important columns first.

```yaml
- table:
    bind: checks
    columns: [name, { key: state, label: status }, { key: ms, align: right }]
    limit: 10
```

### stats (bindable)

| Prop           | Type | Notes                                                                             |
| -------------- | ---- | --------------------------------------------------------------------------------- |
| `items`        | list | Each item: `{ label, value: string or number, tone?, trend?: up, down or flat }`. |
| `bind`, `path` |      | Bound value: a list in the `items` shape, or a map of label to value.             |

```yaml
- stats:
    items:
      - { label: Passed, value: 412, tone: success }
      - { label: Failed, value: 3, tone: danger, trend: down }
```

### code (bindable)

| Prop           | Type   | Notes                                                           |
| -------------- | ------ | --------------------------------------------------------------- |
| `code`         | string | Static source.                                                  |
| `language`     | string | For example `typescript`, `python`, `bash`.                     |
| `bind`, `path` |        | Bound value: a string. A `file` source with `parse: text` fits. |

```yaml
- code: { bind: entry, language: typescript }
```

### diff (bindable)

| Prop           | Type   | Notes                                                                                       |
| -------------- | ------ | ------------------------------------------------------------------------------------------- |
| `diff`         | string | A unified diff.                                                                             |
| `bind`, `path` |        | Bound value: a string, such as the output of `git diff` or `gh pr diff` with `parse: text`. |

```yaml
- diff: { bind: changes }
```

## Progress

### steps (bindable)

| Prop           | Type | Notes                                                                                           |
| -------------- | ---- | ----------------------------------------------------------------------------------------------- |
| `items`        | list | Each item: `{ title, status, detail? }`. Status: `todo`, `active`, `done`, `failed`, `skipped`. |
| `bind`, `path` |      | Bound value: a list in the `items` shape. Usually a `push` source.                              |

Shows "N/M done" above the list, a spinner on `active` steps, and `detail` under its step. Step titles should be unique.

```yaml
- steps: { bind: steps }
```

### checklist (bindable, two-way)

| Prop           | Type   | Notes                                                                                        |
| -------------- | ------ | -------------------------------------------------------------------------------------------- |
| `items`        | list   | Each item: `{ label, checked?: true or false }`.                                             |
| `send`         | string | Optional. Sent on Enter; `{checked}` and `{unchecked}` become those labels joined with `, `. |
| `bind`, `path` |        | Bound value: a list in the `items` shape.                                                    |

```yaml
- checklist:
    items:
      - label: Tests cover the new behavior
      - label: Changelog updated
    send: "Checklist done: {checked}. Still open: {unchecked}"
```

### progress (bindable)

| Prop           | Type               | Notes                              |
| -------------- | ------------------ | ---------------------------------- |
| `value`        | number from 0 to 1 | Fraction complete.                 |
| `label`        | string             | Shown with the bar.                |
| `bind`, `path` |                    | Bound value: a number from 0 to 1. |

```yaml
- progress: { bind: rollout, path: progress, label: Replicas updated }
```

### sparkline (bindable)

| Prop           | Type            | Notes                           |
| -------------- | --------------- | ------------------------------- |
| `values`       | list of numbers | Static series.                  |
| `label`        | string          | Shown with the line.            |
| `bind`, `path` |                 | Bound value: a list of numbers. |

```yaml
- sparkline: { bind: activity, label: Commits per day }
```

### log (bindable)

| Prop           | Type             | Notes                                                    |
| -------------- | ---------------- | -------------------------------------------------------- |
| `lines`        | positive integer | How many of the latest lines to show.                    |
| `bind`, `path` |                  | Bound value: a list of lines, usually a `stream` source. |

```yaml
- log: { bind: server, lines: 15 }
```

## Graphs

### tree (bindable)

| Prop           | Type                        | Notes                                                                                                      |
| -------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `root`         | node                        | `{ label, status?, detail?, children?: [nodes] }`. Status: `idle`, `working`, `waiting`, `done`, `failed`. |
| `layout`       | `auto`, `chart` or `indent` | `chart` draws an org chart, `indent` a file-tree style list, `auto` picks by width.                        |
| `bind`, `path` |                             | Bound value: one node in the `root` shape, or a list of nodes (several roots).                             |

```yaml
- tree:
    layout: indent
    root:
      label: src
      children:
        - { label: cli, detail: commands and socket client }
        - { label: sidecar, detail: the pane process }
```

### flow (static only)

| Prop    | Type | Notes                                                                 |
| ------- | ---- | --------------------------------------------------------------------- |
| `nodes` | list | Required. Each node: `{ id, label, status? }` with the tree statuses. |
| `edges` | list | Required. Each edge: `{ from, to, label? }` using node ids.           |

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

## Two-way

All two-way blocks are focusable. Their text is typed into the agent pane, flattened to one line, followed by Enter. Keys: Up and Down move, `Space` toggles in `multiselect` and `checklist`, `Enter` chooses or sends. `approve`, `choose`, `multiselect` and `input` answer once.

### approve

| Prop           | Type   | Notes                                                              |
| -------------- | ------ | ------------------------------------------------------------------ |
| `prompt`       | string | Required. The question.                                            |
| `send`         | string | Required. Sent when the user approves.                             |
| `reject`       | string | Sent when the user rejects. Without it, there is no reject button. |
| `approveLabel` | string | Default `Approve`.                                                 |
| `rejectLabel`  | string | Default `Reject`.                                                  |

Keys: `Y` approves, `N` rejects, arrow keys move between the buttons, `Enter` confirms. The block answers once.

```yaml
- approve:
    prompt: Run the migration on production?
    send: Approved. Run the production migration now and report the row counts.
    reject: Do not run the migration. Wait for my next message.
    approveLabel: Run it
    rejectLabel: Hold
```

### choose

| Prop      | Type   | Notes                                                                                                                     |
| --------- | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| `prompt`  | string | Required.                                                                                                                 |
| `options` | list   | Required, at least one. Each option: a string, or `{ label, value }`.                                                     |
| `send`    | string | Required. `{value}` becomes the chosen option's value and `{label}` its label (both the string itself for plain options). |

```yaml
- choose:
    prompt: Which database?
    options:
      - { label: Postgres (already running), value: Postgres }
      - SQLite
    send: "Use {value}. Continue with the schema."
```

### multiselect

| Prop      | Type   | Notes                                                                                                                                         |
| --------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `prompt`  | string | Required.                                                                                                                                     |
| `options` | list   | Required, same shape as `choose`.                                                                                                             |
| `send`    | string | Required. `{values}` becomes the selected values and `{labels}` their labels, joined with `, `. Nothing is sent until at least one is picked. |

```yaml
- multiselect:
    prompt: Which services should get the new logger?
    options: [api, worker, scheduler, web]
    send: "Add the new logger to: {values}"
```

### input

| Prop          | Type   | Notes                                                                        |
| ------------- | ------ | ---------------------------------------------------------------------------- |
| `prompt`      | string | Required.                                                                    |
| `placeholder` | string | Hint shown while empty.                                                      |
| `send`        | string | Required. `{text}` becomes the typed text, trimmed. Empty input is not sent. |

```yaml
- input:
    prompt: Anything else before I start?
    placeholder: constraints, names, deadlines
    send: "Before you start: {text}"
```

## custom

| Prop    | Type   | Notes                                                                      |
| ------- | ------ | -------------------------------------------------------------------------- |
| `file`  | string | Required. Path to a `.tsx` component, relative to where the app is opened. |
| `props` | object | Passed to the component.                                                   |

An escape hatch for something no built-in block covers. The file's default export is a React function component for OpenTUI that receives `props`, `theme` (with color tokens) and `send(text)`. Custom code always shows on the trust screen, and any edit to the file asks again. Prefer built-in blocks.

## Containers

Containers take blocks, not props, and may nest.

```yaml
- columns:
    - stats: { bind: summary }
    - sparkline: { bind: trend }
- rows:
    - text: { text: First }
    - text: { text: Second }
- card:
    title: Checks
    children:
      - table: { bind: checks, columns: [name, state] }
- tabs:
    - title: Overview
      children:
        - callout: { text: Start here. }
    - title: Code
      children:
        - code: { bind: entry, language: typescript }
```

| Container | Body                                                           |
| --------- | -------------------------------------------------------------- |
| `columns` | A list of blocks, placed side by side with equal widths.       |
| `rows`    | A list of blocks, stacked.                                     |
| `card`    | `{ title?, children: [blocks] }`, drawn with a rounded border. |
| `tabs`    | A list of `{ title, children: [blocks] }`.                     |
