# Frame files

Every file in `content/frames/` is JSON. Two shapes exist. Both keep the contract in `src/shared/terminal/types.ts` (`FrameSet` and `CapturedFrame`), so the existing loaders read them unchanged. The sequence shape only adds fields.

## Scene sets (`bun run capture`)

Written by `scripts/capture/capture.ts`. One file per scene and colour mode: `hero-<mode>`, `hero-narrow-<mode>`, `<example>-<mode>` and `theme-<theme>-<mode>`.

- `cols`, `rows`: the sidecar pane size. The sidecar is resized to exactly `cols` and the capture fails if tmux reports another width.
- `background`, `foreground`, `border`: the tuicraft theme tokens for that mode. Use them for the pane chrome and for cells with no colour.
- `frames[].sidecar`: `tmux capture-pane -e -p` output of the sidecar pane. SGR colour sequences only.
- `frames[].agent`: present only when the set has `agentCols`. Same format, the agent pane.
- `frames[].hold`: milliseconds to show the frame. `frames[].caption`: may be empty.

Guarantees, enforced by the capture script:

- No frame shows a theme label such as `Neutral · dark`. tuicraft no longer draws one.
- The trust screen appears only in frames that are meant to show it (the first frame of `hero-*` and `hero-narrow-*`), and only after it is armed, so it shows `Y allow and run` rather than `Keys unlock in a moment`.
- No sources point at the real repository: scenes run from scratch copies with fixture data.

## Sequence sets (`bun run frames`)

Written by `scripts/frames/hero/build.ts` from a real Claude Code run that `scripts/frames/hero/record.ts` records. Files: `hero-run-dark.json` and, when recorded, `hero-run-light.json`. The TypeScript shape is `SequenceFrameSet` in `scripts/frames/types.ts`.

Everything in the scene shape is present and means the same thing, plus:

| Field         | Type                         | Meaning                                                                                                                                     |
| ------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind`        | `"sequence"`                 | Tells a sequence apart from a scene set.                                                                                                    |
| `window`      | `{ cols, rows }`             | The whole tmux window (200 by 48).                                                                                                          |
| `cols`        | number                       | Sidecar pane width once it is open.                                                                                                         |
| `agentCols`   | number                       | Agent pane width once the sidecar is open. `agentCols + 1 + cols` equals `window.cols`; the 1 is the tmux divider.                          |
| `agentLabel`  | string                       | `"Claude Code"`, for the pane title.                                                                                                        |
| `agentColors` | `{ background, foreground }` | Default colours for agent cells with no colour of their own. Claude Code leaves most text on the terminal default, so use these, not black. |
| `intervalMs`  | number                       | How often both panes were sampled during the run.                                                                                           |
| `durationMs`  | number                       | Sum of every `hold`: one full play-through.                                                                                                 |
| `posterFrame` | number                       | Index of the frame to show at rest, before play starts and after it ends. It is the real final frame.                                       |
| `beats`       | `HeroBeat[]`                 | The story in order: `{ id, caption, start, end }`, where `start` and `end` are inclusive frame indexes.                                     |
| `keypresses`  | `Keypress[]`                 | `{ key, pane, frame }`: the key the user pressed as that frame ends. Use it to draw a keycap.                                               |
| `observed`    | `Observed`                   | What the recorder saw: `{ happened, ticked, doneCounts, answerSeenInPrompt, notes }`. The site refuses a set whose beats it does not back.  |

Each frame adds:

| Field         | Type    | Meaning                                                                                                                                                                               |
| ------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `beat`        | beat id | The beat the frame belongs to.                                                                                                                                                        |
| `at`          | number  | Milliseconds since the prompt was typed, in the real run. For reference only; play with `hold`.                                                                                       |
| `agentCols`   | number  | Agent pane width in this frame: `window.cols` before the sidecar opens, `agentCols` after. Claude Code reflows its text when the split opens, so render the agent text at this width. |
| `sidecarCols` | number  | Sidecar width in this frame, `0` before it opens.                                                                                                                                     |
| `sidecar`     | string  | Empty string before the sidecar opens.                                                                                                                                                |
| `agent`       | string  | Always present. Re-emitted ANSI: every span starts with `ESC[0;...m`, so lines are independent and colours never leak between rows.                                                   |

Beat ids, in order: `writes-plan`, `sidecar-opens`, `user-presses-y`, `answer-lands`, `steps-tick`. Each beat's `caption` is also copied onto every frame in it, so a renderer that only reads `frames[].caption` still shows the right text.

Suggested playback: open on `posterFrame`, then play from frame 0 to the end on a timer with each frame's `hold`, and come to rest on `posterFrame` again. Slide the sidecar in on the first frame whose `sidecarCols` is above 0. Show a `Y` keycap on the frames in `keypresses`.

### What the build removes

- Claude Code rows that show the account, plan, login expiry, notices or usage. Lines that mention a home path, an email address or any pattern in `TUICRAFT_PRIVATE_PATTERNS` (comma-separated regular expressions, kept out of the repo) are dropped as well. Dropped rows are added back as blank rows above the prompt box, so the agent pane keeps its height and the prompt box stays at the bottom.
- The plan name after the model in the Claude Code banner.
- Repeated frames: frames that differ only by a spinner or a timer.
- Every trust screen frame except one armed one, which is held for 2.2 seconds.

Long waits are compressed: each beat has a time budget and its holds are scaled to fit it. The order of frames and everything shown in them is real.

## Checks

`bun run frames:check` scans every frame file (raw JSON and the ANSI-stripped text of every string) and every text file in `out/` for `/home/`, email addresses, theme labels and every pattern in `TUICRAFT_PRIVATE_PATTERNS`. Licence files that ship unmodified (`*-LICENSE.txt`) are exempt from the email rule only. It exits non-zero on any hit. `bun run build` runs it after `next build`, so a surviving label or path fails the build and the Pages deploy.
