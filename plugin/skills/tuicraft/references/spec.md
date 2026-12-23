# App spec

An app is one YAML or JSON document. JSON is valid YAML, so either works with `open` and `show`.

## Top-level keys

| Key           | Type   | Notes                                                                                                                                                 |
| ------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`       | string | Required. Names the app on the trust screen and in CLI output. The pane does not draw it; do not repeat it as a `heading`.                            |
| `description` | string | One sentence on what the app is for.                                                                                                                  |
| `theme`       | string | `neutral` (default), `wavez`, `fuse`, `catppuccin`, `tokyo-night`, `gruvbox`. Unknown ids fall back to `neutral`. Light or dark follows the terminal. |
| `sources`     | map    | Named live values. See `sources.md`.                                                                                                                  |
| `layout`      | list   | Required, at least one block. See `blocks.md`.                                                                                                        |

Any other key is an error.

## Binding

A block reads a source with `bind: <source name>`. Binding to a name that is not under `sources` is an error that lists the names that exist.

`path` picks a nested value with dot notation. Numbers index lists:

```yaml
sources:
  report:
    cmd: ./scripts/report.sh
    every: 10s
    parse: json
layout:
  - stats: { bind: report, path: summary.stats }
  - text: { bind: report, path: runs.0.name }
```

One command can feed several blocks this way, which keeps the number of processes down.

The bound value must have the shape of the prop it stands in for:

| Block            | Bound value                                       |
| ---------------- | ------------------------------------------------- |
| text, code, diff | string                                            |
| table            | list of objects (one per row)                     |
| stats            | list of `{ label, value, tone?, trend? }`         |
| steps            | list of `{ title, status, detail? }`              |
| checklist        | list of `{ label, checked? }`                     |
| progress         | number from 0 to 1                                |
| sparkline        | list of numbers                                   |
| log              | list of strings                                   |
| tree             | one node `{ label, status?, detail?, children? }` |

`flow`, `heading`, `callout` and the two-way prompts are static.

## Validation errors

`open` and `show` validate the whole spec before anything starts and print one line per problem:

```
tuicraft show: this app is not valid:
  sources.ci.every: Invalid input: expected string, received number
  layout[0].table.columns: Invalid input: expected array, received undefined
  layout[2]: unknown block "chart"; use one of heading, text, callout, table, ...
  layout[1].steps.bind: no source named "step"; sources are steps, ci
usage: tuicraft show [file | -] [--name <tab>]
```

Fix each path and run the command again.

## YAML pitfalls

- A plain string cannot contain `: ` (colon and space). Quote it: `text: "Phase 2: migrate sessions"`.
- Inside a flow map `{ ... }` or flow list `[ ... ]`, a comma ends the value. Quote strings with commas there, or switch to block style.
- Strings starting with `{`, `[`, `*`, `&`, `!`, `%`, `@` or a backtick need quotes.
- `#` after a space starts a YAML comment, so `text: PR #42` becomes `PR`. Quote it: `"PR #42"`.
- `yes`, `no`, `on`, `off` stay strings, but numbers do not: `1.10` becomes `1.1`. Quote values that must stay text.
- Durations need a unit: `every: 10s`, not `every: 10`.
- Put shell commands with quotes, pipes or `jq` programs in a `|` block scalar. Nothing inside it needs escaping beyond what the shell needs.

```yaml
sources:
  failing:
    cmd: |
      gh run list --json name,conclusion --jq '[.[] | select(.conclusion == "failure") | {name}]'
    every: 30s
    parse: json
```

## Where apps live

| Location                              | Use                                                                   |
| ------------------------------------- | --------------------------------------------------------------------- |
| stdin with `tuicraft show`            | One-off apps the agent writes for this task.                          |
| `.tuicraft/apps/<name>.yaml`          | Apps for this project; commit them. Open with `tuicraft open <name>`. |
| `~/.config/tuicraft/apps/<name>.yaml` | Personal apps for every project.                                      |
| Any path                              | `tuicraft open ./path/to/app.yaml`.                                   |

Sources run in the directory where `open` or `show` ran, so relative paths in `cmd`, `file`, `stream` and `cwd` resolve from there.
