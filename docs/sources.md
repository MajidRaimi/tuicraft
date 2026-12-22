---
title: Sources
description: Feed blocks with live data from commands, agent pushes, files, URLs and log streams, and shape that data into what each block expects.
order: 6
---

# Sources

A source is a named live value. You declare it under `sources` and blocks read it with `bind: <name>`. There are five kinds. The [spec reference](./spec-reference.md#sources) lists every prop.

| Kind     | Value comes from               | Updates                         |
| -------- | ------------------------------ | ------------------------------- |
| `cmd`    | A shell command's output       | Every `every` interval, or once |
| `push`   | `tuicraft push <name> <json>`  | Whenever someone pushes         |
| `file`   | A file on disk                 | When the file changes           |
| `http`   | A URL                          | Every `every` interval, or once |
| `stream` | A long-running command's lines | As lines arrive                 |

## Shaping data for a block

Each block expects a shape. A table wants a list of objects, stats want a list of `{ label, value }`, a sparkline wants a list of numbers. The easiest way to get there is to make the command print JSON in that shape, with `jq` or a tool's own JSON flags:

```yaml
title: Pull request
sources:
  files:
    cmd: |
      gh pr view --json files --jq '[.files[] | {path, added: .additions, removed: .deletions}]'
    every: 60s
    parse: json
layout:
  - table: { bind: files, columns: [path, added, removed] }
```

When one command returns several things, bind each block to a part of it with `path`:

```yaml
title: Rollout
sources:
  rollout:
    cmd: |
      kubectl get deployment api -o json | jq '{
        progress: ((.status.updatedReplicas // 0) / .spec.replicas),
        ready: (.status.readyReplicas // 0)
      }'
    every: 3s
    parse: json
layout:
  - progress: { bind: rollout, path: progress }
  - text: { bind: rollout, path: ready }
```

Raw text fits `text`, `code`, `diff` and `log` directly.

## cmd

Use `cmd` for state you can query: git, gh, kubectl, docker, a script. Add `every` to keep it fresh.

```yaml
title: Branch
sources:
  branch: { cmd: git branch --show-current, every: 5s, parse: text }
layout:
  - text: { bind: branch }
```

A command that exits with a non-zero code puts the source in an error state; the block keeps its last good value. Some tools exit non-zero for ordinary results (for example `gh pr checks` while checks are pending). Capture the output and fall back to a default:

```yaml
title: Checks
sources:
  checks:
    cmd: |
      out=$(gh pr checks --json name,state 2>/dev/null)
      echo "${out:-[]}"
    every: 15s
    parse: json
layout:
  - table: { bind: checks, columns: [name, state] }
```

Commands run in the directory where you ran `tuicraft open` (or the `cwd` you set), and stop after 30 seconds unless you set `timeout`.

## push

Use `push` for anything the agent knows and the system does not: a plan, a timeline, findings, a summary. The spec holds the starting value:

```yaml
title: Timeline
sources:
  timeline:
    push:
      - { title: Alert fired, status: done }
      - { title: Find the cause, status: active }
layout:
  - steps: { bind: timeline }
```

Then push the whole new value:

```bash
tuicraft push timeline '[{"title":"Alert fired","status":"done"},{"title":"Find the cause","status":"done"},{"title":"Mitigate","status":"active"}]'
```

A push replaces the value; it does not merge. It reaches every open app in this session with a push source of that name. Values that are not valid JSON are sent as plain text, and `-` reads the value from stdin:

```bash
git log --oneline -5 | tuicraft push recent -
```

## file

Use `file` to show a file that changes: source code in a `code` block, a JSON report another tool rewrites.

```yaml
title: Config
sources:
  config: { file: config/app.json, parse: json }
layout:
  - text: { bind: config, path: version }
```

If the file does not exist yet, the block says it is waiting and picks the file up when it appears.

## http

Use `http` for JSON endpoints that need no secrets, such as health checks.

```yaml
title: Health
sources:
  api: { http: "https://api.example.com/healthz", every: 10s, parse: json }
layout:
  - text: { bind: api, path: status }
```

Any status outside 2xx is an error. URLs and headers appear in full on the trust screen, so do not put tokens in them. For authenticated APIs, call a CLI that already holds the credentials from a `cmd` source instead (`gh api`, `kubectl`, `aws`).

## stream

Use `stream` for logs, watchers and dev servers. The value is the list of the latest lines (200 by default, up to 10000 with `keep`).

```yaml
title: Tests
sources:
  tests: { stream: "bun test --watch 2>&1", keep: 1000 }
layout:
  - log: { bind: tests, lines: 20 }
```

Only standard output is read, so add `2>&1` for tools that write to standard error. With `parse: json-lines`, each line is parsed as JSON and lines that are not JSON are skipped.

## Errors and loading

Until a source has a value, its blocks show a loading line. When a source fails, each block bound to it shows a `✕ <source> failed: <message>` line above its last good value. The line goes away on the next successful update. Fix the command or URL and open the app again; its sources restart.
