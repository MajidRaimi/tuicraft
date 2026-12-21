# Sources

A source is a named live value. Blocks read it with `bind: <name>`. Names start with a letter and use letters, digits, `-` and `_`. Each source is exactly one of the five types below; unknown keys are errors.

Durations are an integer and a unit: `500ms`, `10s`, `2m`, `1h`.

## Parse modes

| `parse`      | Value                                                  |
| ------------ | ------------------------------------------------------ |
| (left out)   | JSON if the output parses as JSON, otherwise the text. |
| `json`       | Parsed JSON. Output that is not JSON is an error.      |
| `text`       | The output as one string, trailing whitespace removed. |
| `lines`      | A list of strings, one per line.                       |
| `json-lines` | A list of values, one JSON document per line.          |

## cmd: run a command

| Prop      | Type       | Notes                                                                         |
| --------- | ---------- | ----------------------------------------------------------------------------- |
| `cmd`     | string     | Required. Run with `sh -c`.                                                   |
| `every`   | duration   | Run again this long after each run finishes. Left out, the command runs once. |
| `parse`   | parse mode | See above.                                                                    |
| `cwd`     | string     | Directory to run in, relative to where the app was opened.                    |
| `timeout` | duration   | Kill the command after this long. Default `30s`.                              |

A non-zero exit shows `✕ <source> failed: <last line of stderr>` above every block bound to it, and the blocks keep the last good value. The line goes away on the next successful run. Commands such as `gh pr checks` exit non-zero for ordinary states, so wrap them:

```yaml
sources:
  checks:
    cmd: |
      out=$(gh pr checks --json name,state 2>/dev/null)
      echo "${out:-[]}"
    every: 15s
    parse: json
```

Poll git with `git --no-optional-locks status` so a refresh every few seconds never holds the index lock while you run git yourself.

Shape output with `jq` or the tool's own `--jq` or `--format` flags so it matches the block. Multi-line commands go in a `|` block scalar.

```yaml
sources:
  commits:
    cmd: |
      git log -n 10 --format='%h%x09%s%x09%ar' | jq -R -s '
        split("\n") | map(select(length > 0) | split("\t") | {hash: .[0], subject: .[1], when: .[2]})'
    every: 15s
    parse: json
```

## push: values the agent sends

| Prop   | Type     | Notes                         |
| ------ | -------- | ----------------------------- |
| `push` | any JSON | Required. The starting value. |

Update it with `tuicraft push <name> '<json>'` or `... | tuicraft push <name> -`. The new value replaces the old one in every open app that has a push source with that name. Push fails when no open, approved app has that source.

```yaml
sources:
  steps:
    push:
      - { title: Write the migration, status: active }
      - { title: Backfill, status: todo }
```

## file: read a file

| Prop    | Type       | Notes                                                |
| ------- | ---------- | ---------------------------------------------------- |
| `file`  | string     | Required. Path relative to where the app was opened. |
| `parse` | parse mode | `text` for code blocks, `json` for data.             |

The file is read again when it changes. A missing file is shown as "waiting for it" and picked up once it appears. Good for showing real source code in a `code` block, or a report file another tool rewrites (a JUnit or coverage summary converted to JSON).

```yaml
sources:
  entry: { file: src/index.ts, parse: text }
```

## http: poll a URL

| Prop      | Type           | Notes                                                |
| --------- | -------------- | ---------------------------------------------------- |
| `http`    | URL            | Required. Fetched with GET.                          |
| `every`   | duration       | Poll interval.                                       |
| `parse`   | parse mode     | Usually `json`.                                      |
| `headers` | map of strings | Request headers.                                     |
| `timeout` | duration       | Give up on a request after this long. Default `10s`. |

A response outside the 2xx range is an error (`HTTP 503 Service Unavailable`), shown above the bound blocks; the last good value stays on screen.

Headers and URLs are shown in full on the trust screen, so do not inline tokens. For authenticated APIs, prefer a `cmd` source that calls a CLI which already holds the credentials (`gh api`, `kubectl`, `aws`).

```yaml
sources:
  health: { http: "https://api.example.com/healthz", every: 10s, parse: json }
layout:
  - text: { bind: health, path: status }
```

## stream: follow a long-running command

| Prop     | Type                    | Notes                                                                                 |
| -------- | ----------------------- | ------------------------------------------------------------------------------------- |
| `stream` | string                  | Required. A command that keeps writing lines, such as `tail -F` or `kubectl logs -f`. |
| `parse`  | `lines` or `json-lines` | Default `lines`. With `json-lines`, lines that are not JSON are skipped.              |
| `keep`   | integer up to 10000     | How many recent lines to keep. Default 200.                                           |
| `cwd`    | string                  | Directory to run in, relative to where the app was opened.                            |

The value is the list of kept lines, which fits a `log` block. Only stdout is captured: add `2>&1` for tools that log to stderr (test runners, many dev servers). If the command exits with a non-zero code, the source shows the error and keeps its lines.

```yaml
sources:
  server: { stream: "bun run dev 2>&1", keep: 500 }
layout:
  - log: { bind: server, lines: 15 }
```

## Picking a source

| Need                                                        | Source             |
| ----------------------------------------------------------- | ------------------ |
| Status you control as you work (plans, timelines, findings) | `push`             |
| State you can query (git, gh, kubectl, a script)            | `cmd` with `every` |
| A file on disk                                              | `file`             |
| A JSON endpoint with no credentials                         | `http`             |
| Logs, watchers, dev servers                                 | `stream`           |
