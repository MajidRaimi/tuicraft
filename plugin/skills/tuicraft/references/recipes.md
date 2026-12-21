# Recipes

Complete apps for the common cases. Each one passes the spec parser as written. Adapt titles, steps and commands to the task. More full examples live in `packages/tuicraft/examples/` of the tuicraft repository and in the `examples/` folder of the installed package: pr-review, deploy-watch, git-dashboard, test-watch, incident, walkthrough, decision and session-tree.

## Contents

1. Live plan
2. Summary or explanation
3. Decision between options
4. Approval gate before a risky step
5. Dashboard from commands
6. Watcher on a stream

## 1. Live plan

Open before starting multi-step work, then push the full list after every change.

```bash
tuicraft show - --name plan <<'YAML'
title: Move sessions to Redis
description: Live plan for this task.
sources:
  steps:
    push:
      - { title: Read the current session store, status: active }
      - { title: Add the Redis store behind a flag, status: todo }
      - { title: Dual-write and compare, status: todo }
      - { title: Switch reads, status: todo }
      - { title: Remove the old store, status: todo }
  notes:
    push: Starting with the session store.
layout:
  - steps: { bind: steps }
  - callout: { tone: info, title: Now, text: "The agent pushes updates as it works." }
  - text: { bind: notes }
YAML
```

```bash
tuicraft push steps '[{"title":"Read the current session store","status":"done","detail":"3 call sites"},{"title":"Add the Redis store behind a flag","status":"active"},{"title":"Dual-write and compare","status":"todo"},{"title":"Switch reads","status":"todo"},{"title":"Remove the old store","status":"todo"}]'
tuicraft push notes 'Adding the Redis store behind SESSIONS_REDIS.'
```

The value is parsed as JSON when it can be; anything else is pushed as plain text, which suits a `text` block. Mark a step `failed` with a `detail` when it fails, rather than deleting it.

## 2. Summary or explanation

Use structure instead of a long chat message. Static content needs no sources, so it opens without a trust prompt when it has no two-way blocks.

```yaml
title: Auth module summary
layout:
  - callout:
      {
        tone: info,
        title: In one line,
        text: "Sessions are signed cookies; tokens refresh on each request through middleware.",
      }
  - columns:
      - card:
          title: Files
          children:
            - tree:
                layout: indent
                root:
                  label: src/auth
                  children:
                    - { label: middleware.ts, detail: reads and refreshes the cookie }
                    - { label: session.ts, detail: sign and verify }
                    - { label: routes.ts, detail: login and logout }
      - card:
          title: Numbers
          children:
            - stats:
                items:
                  - { label: Files, value: 3 }
                  - { label: Call sites, value: 14 }
                  - { label: Test coverage, value: 61%, tone: warning }
  - card:
      title: Risks
      children:
        - table:
            columns: [risk, { key: impact, align: right }]
            rows:
              - { risk: Cookie secret is read at import time, impact: high }
              - { risk: No rotation for refresh tokens, impact: medium }
```

## 3. Decision between options

Show the trade-offs, then ask. End your turn after opening it; the choice arrives as the user's next message.

```yaml
title: Pick a cache
layout:
  - table:
      columns:
        [option, { key: latency, align: right }, { key: cost, label: monthly cost, align: right }, risk]
      rows:
        - { option: In-process LRU, latency: 0.1 ms, cost: $0, risk: not shared between instances }
        - { option: Redis, latency: 1 ms, cost: $40, risk: one more service to run }
  - choose:
      prompt: Which cache should I add?
      options:
        - { label: In-process LRU, value: an in-process LRU cache }
        - { label: Redis, value: Redis }
      send: "Use {value}. Continue with the implementation."
  - input:
      prompt: Or tell me something else
      send: "About the cache: {text}"
```

## 4. Approval gate before a risky step

Use for deploys, migrations, deletes, force pushes, anything hard to undo. Show what will happen, then ask.

```yaml
title: Production migration
sources:
  migration:
    file: migrations/0042_add_billing_columns.sql
    parse: text
layout:
  - callout:
      {
        tone: warning,
        title: About to change production,
        text: "Adds two columns and backfills 1.2M rows. Expected lock time under 5 seconds.",
      }
  - code: { bind: migration, language: sql }
  - approve:
      prompt: Run the migration on production now?
      send: Approved. Run the production migration now and report row counts and duration.
      reject: Do not run it. Tell me what you would change to make it safer.
      approveLabel: Run it
      rejectLabel: Hold
```

## 5. Dashboard from commands

Make each command print JSON in the shape its block needs. One command can feed several blocks through `path`.

```yaml
title: CI
sources:
  runs:
    cmd: |
      gh run list -L 10 --json name,status,conclusion,headBranch,createdAt --jq '[.[] | {
        workflow: .name, branch: .headBranch, state: (if .conclusion == "" then .status else .conclusion end), started: .createdAt[11:16]
      }]'
    every: 20s
    parse: json
  counts:
    cmd: |
      gh run list -L 50 --json conclusion --jq '[
        {label: "Passed", value: ([.[] | select(.conclusion == "success")] | length), tone: "success"},
        {label: "Failed", value: ([.[] | select(.conclusion == "failure")] | length), tone: "danger"},
        {label: "Running", value: ([.[] | select(.conclusion == "")] | length), tone: "info"}
      ]'
    every: 20s
    parse: json
layout:
  - stats: { bind: counts }
  - table: { bind: runs, columns: [workflow, branch, state, started] }
```

The table colors common status words (`success`, `failure`, `in_progress`, `queued`) by tone.

## 6. Watcher on a stream

```yaml
title: Dev server
sources:
  server:
    stream: bun run dev 2>&1
    keep: 500
  status:
    cmd: curl -s -o /dev/null --max-time 2 -w 'HTTP %{http_code}' http://localhost:3000/ || true
    every: 5s
    parse: text
layout:
  - card:
      title: localhost:3000
      children:
        - text: { bind: status }
  - log: { bind: server, lines: 20 }
```

Add `2>&1` so stderr lines show up; streams capture stdout only.
