import { readFileSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { neutral } from "../../../../../packages/tuicraft/src/features/themes/presets/neutral.ts";
import { type Marker, META_FILE, type RawPane, type RawSample, SAMPLES_FILE } from "../hero/raw";
import { emitLines, isTrustScreen, parsePane, plainText, THEME_LABEL } from "../terminal-text";
import type { HeroBeat, HeroBeatId, Keypress, SequenceFrame, SequenceFrameSet } from "../types";
import { type AgentProfile, profileFor } from "./profiles";
import type { AgentRawMeta } from "./raw";
import { forbiddenMatch, modelPatterns, redactAgentLines, redactSidecarLines } from "./redact";

class BuildError extends Error {
  override name = "BuildError";
}

interface BeatPlan {
  id: HeroBeatId;
  caption: string;
  budgetMs: number;
}

interface Redacted {
  agent: string;
  sidecar: string;
}

interface Candidate {
  sample: RawSample;
  agent: RawPane;
  sidecar: RawPane | undefined;
  redacted: Redacted;
  beat: HeroBeatId;
  signature: string;
}

interface Observed {
  happened: HeroBeatId[];
  ticked: boolean;
  doneCounts: string[];
  answerSeenInPrompt: boolean;
  notes: string;
}

interface AgentSequenceFrameSet extends SequenceFrameSet {
  agentId: string;
  tuicraft: string;
  observed: Observed;
}

const OUT = resolve(import.meta.dirname, "../../../content/frames");
const MIN_HOLD_MS = 90;
const MAX_HOLD_MS = 2600;
const TRUST_HOLD_MS = 2200;
const KEYPRESS_HOLD_MS = 1400;
const FINAL_HOLD_MS = 5000;
const NO_TICK_DELAY_MS = 3000;
const STEPS_DONE = /(\d+)\/(\d+) done/;
const SENT = /✓ sent: (.{12,40})/;
const EM_DASH = "\u2014";

function beatPlans(profile: AgentProfile, ticked: boolean): BeatPlan[] {
  const { label } = profile;
  return [
    {
      id: "writes-plan",
      caption: `You ask for a change. ${label} writes the plan as a tuicraft app.`,
      budgetMs: 6500,
    },
    {
      id: "sidecar-opens",
      caption: `The sidecar opens next to ${label} and asks once before anything runs.`,
      budgetMs: 6500,
    },
    { id: "user-presses-y", caption: "You press Y on the approve block.", budgetMs: 3000 },
    {
      id: "answer-lands",
      caption: `The answer lands in ${label}'s prompt as your next message.`,
      budgetMs: 3200,
    },
    {
      id: "steps-tick",
      caption: ticked
        ? `${label} implements the plan and ticks each step off.`
        : `${label} implements the plan. It did not tick the steps in this run.`,
      budgetMs: 9000,
    },
  ];
}

function readRaw(dir: string): { meta: AgentRawMeta; samples: RawSample[] } {
  const meta = JSON.parse(readFileSync(join(dir, META_FILE), "utf8")) as AgentRawMeta;
  const samples = readFileSync(join(dir, SAMPLES_FILE), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as RawSample);
  return { meta, samples };
}

function marker(meta: AgentRawMeta, name: Marker): number {
  const at = meta.markers[name];
  if (at === undefined) throw new BuildError(`the raw run has no "${name}" marker`);
  return at;
}

function firstAt(samples: RawSample[], from: number, test: (sample: RawSample) => boolean): number | undefined {
  return samples.find((sample) => sample.at >= from && test(sample))?.at;
}

function sidecarPlain(sample: RawSample): string {
  const pane = sample.panes[1];
  return pane ? plainText(pane.ansi) : "";
}

function agentPlain(sample: RawSample): string {
  return plainText(sample.panes[0]?.ansi ?? "");
}

function doneOf(text: string): { done: number; total: number } | undefined {
  const match = STEPS_DONE.exec(text);
  return match ? { done: Number(match[1]), total: Number(match[2]) } : undefined;
}

function squash(text: string): string {
  return text.replace(/\s+/g, " ");
}

interface Timeline {
  starts: Record<HeroBeatId, number>;
  ticked: boolean;
  doneCounts: string[];
  answerSeenInPrompt: boolean;
}

function timeline(meta: AgentRawMeta, samples: RawSample[]): Timeline {
  const approveReady = marker(meta, "approve-ready");
  const pressed = marker(meta, "approve-pressed");
  const initial = [...samples].reverse().find((s) => s.at <= approveReady && doneOf(sidecarPlain(s)));
  const startDone = initial ? (doneOf(sidecarPlain(initial))?.done ?? 0) : 0;
  const sentAt = firstAt(samples, pressed, (s) => sidecarPlain(s).includes("✓ sent:"));
  if (sentAt === undefined) throw new BuildError("the sidecar never showed the sent confirmation");
  const seenAt = firstAt(samples, sentAt, (s) => {
    const sent = SENT.exec(sidecarPlain(s))?.[1]?.trim();
    return Boolean(sent && squash(agentPlain(s)).includes(squash(sent)));
  });
  const landed = seenAt ?? marker(meta, "answer-landed");
  const after = samples.filter((s) => s.at >= pressed);
  const doneCounts = [
    ...new Set(
      [initial, ...after].flatMap((s) => {
        const count = s ? doneOf(sidecarPlain(s)) : undefined;
        return count ? [`${count.done}/${count.total}`] : [];
      }),
    ),
  ];
  const tickAt = firstAt(samples, landed, (s) => (doneOf(sidecarPlain(s))?.done ?? startDone) > startDone);
  const ticked = tickAt !== undefined;
  const implementAt = ticked ? tickAt : firstAt(samples, landed + NO_TICK_DELAY_MS, () => true);
  if (implementAt === undefined) throw new BuildError("the run ends before the implementation starts");
  return {
    starts: {
      "writes-plan": marker(meta, "prompt-typed"),
      "sidecar-opens": marker(meta, "sidecar-opened"),
      "user-presses-y": approveReady,
      "answer-lands": landed,
      "steps-tick": implementAt,
    },
    ticked,
    doneCounts,
    answerSeenInPrompt: seenAt !== undefined,
  };
}

function beatFor(at: number, starts: Record<HeroBeatId, number>, plans: BeatPlan[]): HeroBeatId | undefined {
  let current: HeroBeatId | undefined;
  for (const plan of plans) if (at >= starts[plan.id]) current = plan.id;
  return current;
}

function withoutFinalNewline(ansi: string): string {
  return ansi.endsWith("\n") ? ansi.slice(0, -1) : ansi;
}

function redact(sample: RawSample, profile: AgentProfile, extra: RegExp[]): Redacted {
  const [agent, sidecar] = sample.panes;
  return {
    agent: emitLines(redactAgentLines(parsePane(withoutFinalNewline(agent?.ansi ?? "")), profile, agent?.width ?? 0, extra)),
    sidecar: sidecar ? emitLines(redactSidecarLines(parsePane(withoutFinalNewline(sidecar.ansi)), extra)) : "",
  };
}

function signature(sample: RawSample, redacted: Redacted, profile: AgentProfile): string {
  const widths = sample.panes.map((pane) => pane.width).join(",");
  const text = `${plainText(redacted.agent)}|${plainText(redacted.sidecar)}`;
  return `${widths}:${text.replace(profile.noise, "")}`;
}

function candidates(
  samples: RawSample[],
  starts: Record<HeroBeatId, number>,
  plans: BeatPlan[],
  end: number,
  profile: AgentProfile,
  extra: RegExp[],
): Candidate[] {
  const list = samples.flatMap((sample) => {
    const beat = beatFor(sample.at, starts, plans);
    const agent = sample.panes[0];
    if (!beat || !agent || sample.at > end) return [];
    const redacted = redact(sample, profile, extra);
    return [
      {
        sample,
        agent,
        sidecar: sample.panes[1],
        redacted,
        beat,
        signature: signature(sample, redacted, profile),
      },
    ];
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

function toFrame(item: Candidate, hold: number, origin: number, plans: BeatPlan[]): SequenceFrame {
  return {
    caption: plans.find((beat) => beat.id === item.beat)?.caption ?? "",
    hold,
    beat: item.beat,
    at: item.sample.at - origin,
    agent: item.redacted.agent,
    agentCols: item.agent.width,
    sidecar: item.redacted.sidecar,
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
  return [...new Set([...picked, items.at(-1)])].filter((item): item is Candidate => item !== undefined);
}

function assemble(
  list: Candidate[],
  origin: number,
  plans: BeatPlan[],
): { frames: SequenceFrame[]; beats: HeroBeat[] } {
  const frames: SequenceFrame[] = [];
  const beats: HeroBeat[] = [];
  for (const plan of plans) {
    const all = list.filter((item) => item.beat === plan.id);
    if (all.length === 0) throw new BuildError(`beat "${plan.id}" has no frames`);
    const items = thin(all, plan.budgetMs);
    const last = all.at(-1) as Candidate;
    const nextAt = list[list.indexOf(last) + 1]?.sample.at ?? last.sample.at;
    const holds = holdsFor(items, plan.budgetMs, nextAt);
    const start = frames.length;
    items.forEach((item, index) => {
      const trust = item.sidecar !== undefined && isTrustScreen(item.sidecar.ansi);
      const keypress = plan.id === "user-presses-y" && index === items.length - 1;
      const hold = holds[index] ?? MIN_HOLD_MS;
      const shown = trust ? TRUST_HOLD_MS : keypress ? Math.max(KEYPRESS_HOLD_MS, hold) : hold;
      frames.push(toFrame(item, shown, origin, plans));
    });
    beats.push({ id: plan.id, caption: plan.caption, start, end: frames.length - 1 });
  }
  const final = frames.at(-1);
  if (final) final.hold = FINAL_HOLD_MS;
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

function notesFor(profile: AgentProfile, line: Timeline): string {
  const tick = line.ticked
    ? `${profile.label} ticked the plan steps with tuicraft push (counts seen: ${line.doneCounts.join(", ")}).`
    : `${profile.label} did not tick the plan steps in this run (counts seen: ${line.doneCounts.join(", ") || "none"}); the last beat shows it implementing the change, no tick is shown or faked.`;
  const answer = line.answerSeenInPrompt
    ? "The approval text was seen in the agent prompt."
    : "The sent approval was confirmed in the sidecar and the agent started working; the exact text was not matched on screen.";
  const style = profile.appendSystemPrompt
    ? ` ${profile.label} ran with one extra system line, "${profile.appendSystemPrompt}", and no other instructions beyond the prompt and the skill.`
    : "";
  return `Recorded from a real ${profile.label} run with the skill installed from GitHub by the skills CLI and tuicraft 0.1.0 from npm. ${answer} ${tick}${style}`;
}

function verify(set: AgentSequenceFrameSet, profile: AgentProfile, extra: RegExp[]): void {
  const forbidden = [...profile.dropRows, ...extra];
  const trustFrames = set.frames.filter((frame) => frame.sidecar && isTrustScreen(frame.sidecar));
  if (trustFrames.length !== 1) throw new BuildError(`expected one trust frame, found ${trustFrames.length}`);
  set.frames.forEach((frame, index) => {
    const text = `${plainText(frame.agent)}\n${plainText(frame.sidecar)}`;
    const leak = forbiddenMatch(text, forbidden);
    if (leak) throw new BuildError(`frame ${index} still matches ${leak}`);
    if (text.includes(EM_DASH)) throw new BuildError(`frame ${index} shows an em dash, record the run again`);
    const label = THEME_LABEL.exec(text);
    if (label) throw new BuildError(`frame ${index} shows the theme label "${label[0]}"`);
  });
  const { frames, ...rest } = set;
  const leak = forbiddenMatch(JSON.stringify(rest), forbidden);
  if (leak) throw new BuildError(`the set metadata still matches ${leak}`);
  if (set.observed.ticked) {
    const final = doneOf(plainText(frames.at(-1)?.sidecar ?? ""));
    if (!final || final.done === 0) throw new BuildError("the run ticked steps but the final frame shows none");
  }
}

function main(): void {
  const { values } = parseArgs({ options: { raw: { type: "string" }, id: { type: "string" } } });
  if (!values.raw) throw new BuildError("pass --raw <dir> from agents/record.ts");
  const { meta, samples } = readRaw(values.raw);
  const profile = profileFor(meta.agent);
  const extra = [...modelPatterns(meta.model), new RegExp(`\\b${userInfo().username}\\b`, "i")];
  const line = timeline(meta, samples);
  const plans = beatPlans(profile, line.ticked);
  const end = marker(meta, "steps-done");
  const list = keepOneTrustFrame(candidates(samples, line.starts, plans, end, profile, extra));
  const origin = line.starts["writes-plan"];
  const { frames, beats } = assemble(list, origin, plans);
  const split = list.find((item) => item.sidecar)?.sample.panes ?? [];
  const tokens = neutral[meta.mode];
  const id = values.id ?? `agent-run-${profile.id}-${meta.mode}`;
  const set: AgentSequenceFrameSet = {
    id,
    kind: "sequence",
    example: `${profile.id}-run`,
    agentId: profile.id,
    tuicraft: meta.tuicraft,
    theme: neutral.id,
    themeName: neutral.name,
    mode: meta.mode,
    cols: split[1]?.width ?? 0,
    rows: meta.rows,
    agentCols: split[0]?.width ?? meta.cols,
    window: { cols: meta.cols, rows: meta.rows },
    agentLabel: profile.label,
    agentColors: { background: tokens.background, foreground: tokens.text },
    command: profile.binary,
    background: tokens.background,
    foreground: tokens.text,
    border: tokens.border,
    sample: `A real ${profile.label} session with the tuicraft skill, in a sample storefront project.`,
    capturedAt: meta.startedAt,
    intervalMs: meta.intervalMs,
    durationMs: frames.reduce((sum, frame) => sum + frame.hold, 0),
    posterFrame: frames.length - 1,
    beats,
    keypresses: keypressesFor(frames, beats),
    observed: {
      happened: plans
        .map((plan) => plan.id)
        .filter((beatId) => beatId !== "steps-tick" || line.ticked),
      ticked: line.ticked,
      doneCounts: line.doneCounts,
      answerSeenInPrompt: line.answerSeenInPrompt,
      notes: notesFor(profile, line),
    },
    frames,
  };
  verify(set, profile, extra);
  writeFileSync(join(OUT, `${id}.json`), `${JSON.stringify(set, null, 2)}\n`);
  process.stdout.write(`wrote ${id}.json: ${frames.length} frames, ${set.durationMs} ms\n`);
  process.stdout.write(`  ticked: ${line.ticked}, counts: ${line.doneCounts.join(", ") || "none"}\n`);
  for (const beat of beats)
    process.stdout.write(`  ${beat.id}: frames ${beat.start}-${beat.end} (${beat.end - beat.start + 1})\n`);
}

main();
