---
title: Trust and security
description: What runs when you open an app, the trust screen that asks you first, what tuicraft never does, and where it keeps its data on your machine.
order: 10
---

# Trust and security

An app can run shell commands, follow streams, fetch URLs and type into your agent's pane. tuicraft shows you exactly what an app will do before it does any of it.

## The trust screen

When you open an app, the sidecar lists its **trust items**:

| Kind             | From                                                                     |
| ---------------- | ------------------------------------------------------------------------ |
| `command`        | Each `cmd` source, with its name and full command                        |
| `stream`         | Each `stream` source, with its full command                              |
| `url`            | Each `http` source, with its full URL                                    |
| `custom code`    | Each `custom` block, with its file path and a hash of the file's content |
| `sends to agent` | Each `send` and `reject` text of a two-way block                         |

If the list is empty (an app that only shows static content, `push` values and files), the app opens directly. Otherwise the sidecar shows:

```text
Allow "Deploy watch"?
This app will run the following. Approve once; any change asks again.
command          rollout: kubectl get deployment api -o json | jq ...
stream           logs: kubectl logs -f -l app=api --all-containers ...
sends to agent   Roll back deployment/api now with kubectl rollout undo ...
 Y allow and run    N close
```

Press `Y` to allow and start the app, or `N` to close it. Until you allow it, no command runs and `tuicraft push` does not reach it. The CLI prints `waiting for approval in the sidecar` so the agent knows to ask you.

## Approve once, asked again on change

Approval is stored by a fingerprint: a SHA-256 hash of the trust items. The next time an app with the same commands, URLs, custom code hashes and send texts opens, it starts without asking, wherever the file lives. If any of them changes, by even one character, the fingerprint changes and you are asked again.

Layout, titles, `push` values and `file` paths are not part of the fingerprint. An agent can change what an app shows, or push new data into it, without asking you again, but it cannot change what the app runs or sends.

Approvals are kept in `~/.config/tuicraft/trust.json` (mode 600). Delete an entry, or the file, to be asked again.

## What tuicraft does not do

- **No network calls of its own.** tuicraft sends nothing anywhere. The only network traffic comes from `http` sources and the commands you allow.
- **No typing into the focused pane.** Answers go to the agent pane by its id. If the terminal cannot address the pane, the send fails and the footer says so.
- **No hidden commands.** Everything an app runs appears on the trust screen in full.

## Where data lives

| Path                                    | Contents                                                         | Permissions          |
| --------------------------------------- | ---------------------------------------------------------------- | -------------------- |
| `~/.config/tuicraft/trust.json`         | Approved fingerprints with the app title and time                | 600                  |
| `~/.local/state/tuicraft/actions.jsonl` | Every text sent to the agent, with time, app and delivery result | 600                  |
| `$XDG_RUNTIME_DIR/tuicraft/*.sock`      | One socket per sidecar                                           | 600, in a 700 folder |

The sockets accept local connections only. Anyone who can connect to a sidecar's socket can open apps in it, which still go through the trust screen, and push values to its `push` sources. The socket permissions limit that to your user.

## Writing safe apps

- Do not put secrets in a spec. Commands, URLs and headers are shown in full on the trust screen and stay in the app file. Use a CLI that already holds credentials (`gh`, `kubectl`, `aws`) from a `cmd` source instead.
- Prefer read-only commands in sources. Leave actions that change things to the agent, behind an `approve` block.
- Keep commands and send texts stable, and put changing content in `push` sources, so you are not asked to approve the same app again and again.
- Read the trust screen of apps from other people. The commands listed are exactly what will run in your shell.
