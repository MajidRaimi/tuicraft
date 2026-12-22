import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { neutral } from "../../../../../packages/tuicraft/src/features/themes/presets/neutral.ts";
import type { TerminalLine } from "../../../src/shared/terminal/ansi";
import { containsPrivateText, cropAgentPane, PERMISSION_MODE_ROW } from "../crop";
import { emitLines, isTrustScreen, parsePane, plainText, THEME_LABEL } from "../terminal-text";
import type { HeroBeat, HeroBeatId, Keypress, Observed, SequenceFrame, SequenceFrameSet } from "../types";
import { type Marker, META_FILE, type RawMeta, type RawPane, type RawSample, SAMPLES_FILE } from "./raw";

class BuildError extends Error {
  override name = "BuildError";
}

interface BeatPlan {
  id: HeroBeatId;
  caption: string;
  budgetMs: number;
}

interface Candidate {
  sample: RawSample;
  agent: RawPane;
  sidecar: RawPane | undefined;
  beat: HeroBeatId;
  signature: string;
}

const OUT = resolve(import.meta.dirname, "../../../content/frames");
const BEATS: readonly BeatPlan[] = [
  {
    id: "writes-plan",
    caption: "You ask for a change. Claude writes the plan as a tuicraft app.",
    budgetMs: 6500,
  },
  {
    id: "sidecar-opens",
    caption: "The sidecar opens next to Claude and asks once before anything runs.",
    budgetMs: 6500,
  },
  { id: "user-presses-y", caption: "You press Y on the approve block.", budgetMs: 3000 },
  {
    id: "answer-lands",
    caption: "The answer lands in Claude's prompt as your next message.",
    budgetMs: 3200,
  },
  { id: "steps-tick", caption: "Claude implements the plan and ticks each step off.", budgetMs: 9000 },
];
const MIN_HOLD_MS = 90;
const MAX_HOLD_MS = 2600;
const TRUST_HOLD_MS = 2200;
const KEYPRESS_HOLD_MS = 1400;
const FINAL_HOLD_MS = 5000;
const SPINNER_NOISE = /[⠀-⣿✻✳✢✶✽✺·*◐◓◑◒●]|\(\d+s[^)]*\)|\b\d+s\b|[A-Z][a-z]+ing…/g;
const STEPS_DONE = /(\d+)\/(\d+) done/;
const SENT = /✓ sent: (.{12,40})/;
const MUTED_BACKGROUNDS: Readonly<Record<string, string>> = {
  "#005f00": "#17261d",
  "#5f0000": "#2c181b",
};

function readRaw(dir: string): { meta: RawMeta; samples: RawSample[] } {
  const meta = JSON.parse(readFileSync(join(dir, META_FILE), "utf8")) as RawMeta;
  const samples = readFileSync(join(dir, SAMPLES_FILE), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as RawSample);
  return { meta, samples };
}

function marker(meta: RawMeta, name: Marker): number {
  const at = meta.markers[name];
  if (at === undefined) throw new BuildError(`the raw run has no "${name}" marker`);
  return at;
}

function firstAt(samples: RawSample[], from: number, test: (sample: RawSample) => boolean): number {
  const found = samples.find((sample) => sample.at >= from && test(sample));
  if (!found) throw new BuildError("a beat predicate never matched in the raw run");
  return found.at;
}

function sidecarPlain(sample: RawSample): string {
  const pane = sample.panes[1];
  return pane ? plainText(pane.ansi) : "";
}

function agentPlain(sample: RawSample): string {
  return plainText(sample.panes[0]?.ansi ?? "");
}

function beatStarts(meta: RawMeta, samples: RawSample[]): Record<HeroBeatId, number> {
  const sentAt = firstAt(samples, marker(meta, "approve-pressed"), (s) =>
    sidecarPlain(s).includes("✓ sent:"),
  );
  const landed = firstAt(samples, sentAt, (s) => {
    const sent = SENT.exec(sidecarPlain(s))?.[1]?.trim();
    return Boolean(sent && agentPlain(s).replace(/\s+/g, " ").includes(sent.replace(/\s+/g, " ")));
  });
  const ticking = firstAt(samples, landed, (s) => !/\b0\/\d+ done/.test(sidecarPlain(s)));
  return {
    "writes-plan": marker(meta, "prompt-typed"),
    "sidecar-opens": marker(meta, "sidecar-opened"),
    "user-presses-y": marker(meta, "approve-ready"),
    "answer-lands": landed,
    "steps-tick": ticking,
  };
}

function beatFor(at: number, starts: Record<HeroBeatId, number>): HeroBeatId | undefined {
  let current: HeroBeatId | undefined;
  for (const plan of BEATS) if (at >= starts[plan.id]) current = plan.id;
  return current;
}

function signature(sample: RawSample): string {
  return sample.panes
    .map((pane) => `${pane.width}:${plainText(pane.ansi).replace(SPINNER_NOISE, "")}`)
    .join("|");
}

function candidates(samples: RawSample[], starts: Record<HeroBeatId, number>, end: number): Candidate[] {
  const list = samples.flatMap((sample) => {
    const beat = beatFor(sample.at, starts);
    const agent = sample.panes[0];
    if (!beat || !agent || sample.at > end) return [];
    return [{ sample, agent, sidecar: sample.panes[1], beat, signature: signature(sample) }];
  });
  return list.filter((item, index) => {
    const previous = list[index - 1];
    return !previous || previous.beat !== item.beat || previous.signature !== item.signature;
  });
}

function keepOneTrustFrame(list: Candidate[]): Candidate[] {
  const trust = list.filter((item) => item.sidecar && isTrustScreen(item.sidecar.ansi));
  const armed = trust.filter((item) => plainText(item.sidecar?.ansi ?? "").includes("allow and run"));
  const keep = armed.at(-1);
  if (!keep) throw new BuildError("no armed trust frame was captured");
  return list.filter((item) => !trust.includes(item) || item === keep);
}

function withoutFinalNewline(ansi: string): string {
  return ansi.endsWith("\n") ? ansi.slice(0, -1) : ansi;
}

function muteBackgrounds(lines: TerminalLine[]): TerminalLine[] {
  return lines.map((line) =>
    line.map((span) => {
      const muted = span.style.bg ? MUTED_BACKGROUNDS[span.style.bg] : undefined;
      return muted ? { ...span, style: { ...span.style, bg: muted } } : span;
    }),
  );
}

function renderAgent(pane: RawPane): string {
  return emitLines(muteBackgrounds(cropAgentPane(parsePane(withoutFinalNewline(pane.ansi))).lines));
}

function loudBackground(agent: string): string | undefined {
  return parsePane(agent)
    .flat()
    .find((span) => span.style.bg !== undefined && MUTED_BACKGROUNDS[span.style.bg] !== undefined)?.style.bg;
}

function toFrame(item: Candidate, hold: number, origin: number): SequenceFrame {
  const plan = BEATS.find((beat) => beat.id === item.beat);
  return {
    caption: plan?.caption ?? "",
    hold,
    beat: item.beat,
    at: item.sample.at - origin,
    agent: renderAgent(item.agent),
    agentCols: item.agent.width,
    sidecar: item.sidecar ? emitLines(parsePane(withoutFinalNewline(item.sidecar.ansi))) : "",
    sidecarCols: item.sidecar?.width ?? 0,
  };
}

function holdsFor(items: Candidate[], budget: number, nextAt: number): number[] {
  const gaps = items.map((item, index) => (items[index + 1]?.sample.at ?? nextAt) - item.sample.at);
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  const scale = total > budget ? budget / total : 1;
  return gaps.map((gap) => Math.min(MAX_HOLD_MS, Math.max(MIN_HOLD_MS, Math.round(gap * scale))));
}

function thin(items: Candidate[], budget: number): Candidate[] {
  const limit = Math.max(2, Math.floor(budget / (MIN_HOLD_MS * 1.6)));
  if (items.length <= limit) return items;
  const step = items.length / limit;
  const picked = Array.from({ length: limit }, (_, index) => items[Math.floor(index * step)]);
  const last = items.at(-1);
  return [...new Set([...picked, last])].filter((item): item is Candidate => item !== undefined);
}

function assemble(list: Candidate[], origin: number): { frames: SequenceFrame[]; beats: HeroBeat[] } {
  const frames: SequenceFrame[] = [];
  const beats: HeroBeat[] = [];
  for (const plan of BEATS) {
    const all = list.filter((item) => item.beat === plan.id);
    if (all.length === 0) throw new BuildError(`beat "${plan.id}" has no frames`);
    const items = thin(all, plan.budgetMs);
    const nextAt = list[list.indexOf(all.at(-1) as Candidate) + 1]?.sample.at ?? all.at(-1)?.sample.at ?? 0;
    const holds = holdsFor(items, plan.budgetMs, nextAt);
    const start = frames.length;
    items.forEach((item, index) => {
      const trust = item.sidecar !== undefined && isTrustScreen(item.sidecar.ansi);
      const keypress = plan.id === "user-presses-y" && index === items.length - 1;
      const hold = holds[index] ?? MIN_HOLD_MS;
      frames.push(
        toFrame(item, trust ? TRUST_HOLD_MS : keypress ? Math.max(KEYPRESS_HOLD_MS, hold) : hold, origin),
      );
    });
    beats.push({ id: plan.id, caption: plan.caption, start, end: frames.length - 1 });
  }
  const last = frames.at(-1);
  if (last) last.hold = FINAL_HOLD_MS;
  return { frames, beats };
}

function keypressesFor(frames: SequenceFrame[], beats: HeroBeat[]): Keypress[] {
  const trustFrame = frames.findIndex((frame) => frame.sidecar !== "" && isTrustScreen(frame.sidecar));
  const approveFrame = beats.find((beat) => beat.id === "user-presses-y")?.end ?? -1;
  if (trustFrame < 0 || approveFrame < 0) throw new BuildError("could not place the keypresses");
  return [
    { key: "y", pane: "sidecar", frame: trustFrame },
    { key: "tab", pane: "sidecar", frame: approveFrame },
    { key: "y", pane: "sidecar", frame: approveFrame },
  ];
}

function doneCountsOf(frames: SequenceFrame[]): string[] {
  const counts = frames.flatMap((frame) => {
    const match = STEPS_DONE.exec(plainText(frame.sidecar));
    return match ? [`${match[1]}/${match[2]}`] : [];
  });
  return [...new Set(counts)];
}

function observedOf(frames: SequenceFrame[], beats: HeroBeat[]): Observed {
  const doneCounts = doneCountsOf(frames);
  return {
    happened: beats.map((beat) => beat.id),
    ticked: doneCounts.length > 1,
    doneCounts,
    answerSeenInPrompt: true,
    notes: `Recorded from a real Claude Code run with the tuicraft plugin loaded from the tuicraft repository. The approval text was seen in the agent prompt. Claude Code ticked the plan steps with tuicraft push (counts seen: ${doneCounts.join(", ")}).`,
  };
}

function verify(set: SequenceFrameSet): void {
  const trustFrames = set.frames.filter((frame) => frame.sidecar && isTrustScreen(frame.sidecar));
  if (trustFrames.length !== 1) throw new BuildError(`expected one trust frame, found ${trustFrames.length}`);
  set.frames.forEach((frame, index) => {
    const text = `${plainText(frame.agent)}\n${plainText(frame.sidecar)}`;
    const leak = containsPrivateText(text);
    if (leak) throw new BuildError(`frame ${index} still matches ${leak}`);
    const label = THEME_LABEL.exec(text);
    if (label) throw new BuildError(`frame ${index} shows the theme label "${label[0]}"`);
    if (PERMISSION_MODE_ROW.test(text))
      throw new BuildError(`frame ${index} still shows the permission mode row`);
    const loud = loudBackground(frame.agent);
    if (loud) throw new BuildError(`frame ${index} still has the saturated diff background ${loud}`);
  });
  const final = set.frames.at(-1);
  const done = STEPS_DONE.exec(plainText(final?.sidecar ?? ""));
  if (!done || done[1] !== done[2]) throw new BuildError("the final frame does not show every step done");
  if (!set.observed.ticked) throw new BuildError("the run shows a steps-tick beat but no step was ticked");
}

function main(): void {
  const { values } = parseArgs({ options: { raw: { type: "string" }, id: { type: "string" } } });
  if (!values.raw) throw new BuildError("pass --raw <dir> from hero/record.ts");
  const { meta, samples } = readRaw(values.raw);
  const starts = beatStarts(meta, samples);
  const end = marker(meta, "steps-done");
  const list = keepOneTrustFrame(candidates(samples, starts, end));
  const origin = starts["writes-plan"];
  const { frames, beats } = assemble(list, origin);
  const split = list.find((item) => item.sidecar)?.sample.panes ?? [];
  const tokens = neutral[meta.mode];
  const id = values.id ?? `hero-run-${meta.mode}`;
  const set: SequenceFrameSet = {
    id,
    kind: "sequence",
    example: "claude-code-run",
    theme: neutral.id,
    themeName: neutral.name,
    mode: meta.mode,
    cols: split[1]?.width ?? 0,
    rows: meta.rows,
    agentCols: split[0]?.width ?? meta.cols,
    window: { cols: meta.cols, rows: meta.rows },
    agentLabel: "Claude Code",
    agentColors: { background: tokens.background, foreground: tokens.text },
    command: "claude",
    background: tokens.background,
    foreground: tokens.text,
    border: tokens.border,
    sample: "A real Claude Code session with the tuicraft plugin, in a sample storefront project.",
    capturedAt: meta.startedAt,
    intervalMs: meta.intervalMs,
    durationMs: frames.reduce((sum, frame) => sum + frame.hold, 0),
    posterFrame: frames.length - 1,
    beats,
    keypresses: keypressesFor(frames, beats),
    observed: observedOf(frames, beats),
    frames,
  };
  verify(set);
  writeFileSync(join(OUT, `${id}.json`), `${JSON.stringify(set, null, 2)}\n`);
  process.stdout.write(`wrote ${id}.json: ${frames.length} frames, ${set.durationMs} ms\n`);
  for (const beat of beats)
    process.stdout.write(`  ${beat.id}: frames ${beat.start}-${beat.end} (${beat.end - beat.start + 1})\n`);
}

main();
