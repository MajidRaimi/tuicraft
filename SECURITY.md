# Security policy

## Supported versions

tuicraft is young. Security fixes land in the latest release only. Upgrade with `bunx tuicraft@latest`.

## Reporting a vulnerability

Report vulnerabilities privately through GitHub: open [a private security advisory](https://github.com/MajidRaimi/tuicraft/security/advisories/new). Do not open a public issue, pull request or discussion for a security problem.

Include what you can:

- The tuicraft version, runtime (Bun or Node), operating system, and terminal or multiplexer.
- An app spec or the steps that reproduce the problem.
- What an attacker gains, and what they need first (a crafted spec, a local account, a malicious repository).

You will get an acknowledgement within a week. We will agree on a disclosure date with you, fix the problem in a release, and credit you in the advisory unless you would rather stay anonymous.

## Trust model

tuicraft renders apps described by a spec file. A spec can ask tuicraft to do things on your machine, so it is treated like code.

### What needs approval

An app needs a one-time approval before it runs if its spec contains any of these:

| Item           | Example                                                                 |
| -------------- | ----------------------------------------------------------------------- |
| Commands       | a source with `cmd: "gh run list"`, and the folder it runs in           |
| Streams        | a source with `stream: "tail -f deploy.log"`, and the folder it runs in |
| URLs           | a source with `http: "https://..."`, and its headers                    |
| Custom code    | a `custom: ./blocks/burndown.tsx` block                                 |
| Agent messages | the `send` and `reject` text of two-way blocks                          |

The sidecar lists every item on a trust screen and runs nothing until you approve. An app with none of these items (static content, push sources, file watches) opens without asking.

The trust screen ignores `y` and `n` until it has been on screen for a moment, and starts that wait again whenever its contents change, another app is shown, or a key arrives too early. A keystroke meant for another app or block cannot approve an app you have not seen.

### What the approval covers

The approval is keyed to a SHA-256 hash of exactly those items. Commands and streams are included with the absolute folder they run in, so approving an app in one project does not approve it in another. URLs are included with their headers: the screen shows header names only, and the values are part of the hash. If any command, folder, URL, header, stream, custom code or agent message changes, the hash changes and tuicraft asks again. Changing titles, layout or styling does not.

Custom code is bundled before the trust screen opens, with every file it pulls in: other modules in any folder, packages from `node_modules`, and files behind symlinks. The hash covers that bundle, and the sidecar runs exactly the approved bundle without building the file again. Custom blocks need Bun; under Node they are listed as unsupported and never run.

Approvals are stored in `$XDG_CONFIG_HOME/tuicraft/trust.json` (by default `~/.config/tuicraft/trust.json`). The directory is created with mode `0700` and the file is written with mode `0600`. Delete an entry, or the file, to revoke approvals.

Approving an app means its commands run with your user's permissions, like any script you run yourself. tuicraft is not a sandbox. Read the trust screen before you approve, especially for apps you did not write.

### The sidecar socket

Each agent session has one sidecar process. The CLI talks to it over a Unix socket in `$XDG_RUNTIME_DIR/tuicraft/`, or in a per-user directory under the system temp directory when `XDG_RUNTIME_DIR` is not set. The socket is meant for your user only: its directory is created with mode `0700` and the socket is set to `0600`. Anything that can connect can push data to open apps and open new apps, which still go through the trust screen. On shared Linux machines, prefer a session with `XDG_RUNTIME_DIR` set.

### Text sent to the agent

Two-way blocks type their `send` or `reject` text into the agent's pane through the multiplexer. The template is part of the approved hash, so an app cannot change what it sends without asking again.

A template can include values that are not part of the approval: the option you pick, the text you type into an `input` block, and labels from bound data, such as checklist items read from a file, a push or a URL. Before any text reaches the agent, tuicraft removes control characters (C0 and C1), terminal escape sequences and bidirectional override characters, collapses whitespace to single spaces, and caps each substituted value at 240 characters, so a value cannot press Enter or run a second command. Checklist, choose, multiselect and input blocks show the exact text they will send before you press Enter, and the action log records that same text.

## In scope

- Running a command, fetching a URL, loading code or sending text to the agent without an approval that covers it.
- Another local user connecting to a sidecar socket or reading or writing the trust store.
- Spec values escaping into a shell or a multiplexer command in a way the trust screen does not show.
- Vulnerabilities in the published `tuicraft` npm package or its release pipeline.

## Out of scope

- An approved app doing what its trust screen listed.
- Problems that need an attacker who already runs code as your user.
- Vulnerabilities in third-party terminals, multiplexers or agents, unless tuicraft makes them worse.
