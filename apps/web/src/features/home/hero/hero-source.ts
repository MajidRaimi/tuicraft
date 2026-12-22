import { parseAnsi } from "@/shared/terminal/ansi";
import { loadFrameSet } from "@/shared/terminal/frames";
import { plainOf, renderScreen, sanitizeAnsi, type TerminalPalette } from "@/shared/terminal/render-html";
import type { CapturedFrame, FrameSet } from "@/shared/terminal/types";
import type { LogoKey } from "../logos/logos";
import type { HeroCue, HeroFrame, HeroReel, HeroRun } from "./types";

const HERO_SET = "hero-run-dark";
const STEPS_TICK_BEAT = "steps-tick";
const PRESS_Y_BEAT = "user-presses-y";
const ANSWER_BEAT = "answer-lands";
const PLAN_PROGRESS = /^\s*\d+\/\d+ done\b/;
const ANSWER_ECHO_FRAMES = 2;

class HeroSetError extends Error {
  override name = "HeroSetError";
}

interface SequenceFrame extends CapturedFrame {
  agent: string;
  beat: string;
  agentCols: number;
  sidecarCols: number;
}

interface Keypress {
  key: string;
  frame: number;
}

interface Beat {
  id: string;
  caption: string;
}

interface Observed {
  happened: string[];
  ticked: boolean;
  doneCounts: string[];
  answerSeenInPrompt: boolean;
  notes: string;
}

interface SequenceSet extends FrameSet {
  kind: "sequence";
  beats: Beat[];
  observed: Observed;
  agentLabel: string;
  agentColors: TerminalPalette;
  posterFrame: number;
  window: { cols: number; rows: number };
  keypresses: Keypress[];
  frames: SequenceFrame[];
}

class RowTable {
  readonly rows: string[] = [];
  private readonly index = new Map<string, number>();

  add(lines: readonly string[]): number[] {
    return lines.map((line) => {
      const known = this.index.get(line);
      if (known !== undefined) return known;
      this.rows.push(line);
      this.index.set(line, this.rows.length - 1);
      return this.rows.length - 1;
    });
  }
}

const RUNS: readonly { id: string; set: string; logo: LogoKey }[] = [
  { id: "claude-code", set: HERO_SET, logo: "claudeSpark" },
  { id: "opencode", set: "agent-run-opencode-dark", logo: "openCode" },
  { id: "pi", set: "agent-run-pi-dark", logo: "pi" },
];

function loadSequenceSet(id: string): SequenceSet {
  const set = loadFrameSet(id) as Partial<SequenceSet>;
  if (
    set.kind !== "sequence" ||
    !set.window ||
    !set.agentColors ||
    !Array.isArray(set.keypresses) ||
    !Array.isArray(set.beats) ||
    !set.observed
  )
    throw new HeroSetError(
      `${id} is not a sequence frame set with an observed record; run \`bun run frames\` in apps/web`,
    );
  return set as SequenceSet;
}

function assertObservedBeats(id: string, set: SequenceSet, observed: Observed): void {
  const missing = set.beats.filter((beat) => !observed.happened.includes(beat.id));
  if (missing.length > 0)
    throw new HeroSetError(
      `${id} shows beats its observed field did not record: ${missing.map((beat) => beat.id)}`,
    );
  if (!observed.ticked && set.beats.some((beat) => beat.id === STEPS_TICK_BEAT))
    throw new HeroSetError(`${id} has a ${STEPS_TICK_BEAT} beat but observed.ticked is false`);
  if (!observed.answerSeenInPrompt)
    throw new HeroSetError(`${id} did not see the answer in the agent prompt`);
}

function noteOf(id: string, set: SequenceSet): string {
  const layout = `${set.agentLabel} is on the left, the tuicraft sidecar on the right.`;
  const timing = "Long waits are shortened; the frames and their order are real.";
  assertObservedBeats(id, set, set.observed);
  return `${set.observed.notes} Recorded in tmux: ${layout} ${timing}`;
}

function framesIntoBeat(frames: readonly SequenceFrame[], index: number, beat: string): number {
  let count = 0;
  while (count <= index && frames[index - count]?.beat === beat) count += 1;
  return count;
}

function cueOf(frames: readonly SequenceFrame[], index: number, yPresses: ReadonlySet<number>): HeroCue {
  const beat = frames[index]?.beat;
  const intoAnswer = beat === ANSWER_BEAT ? framesIntoBeat(frames, index, ANSWER_BEAT) : 0;
  return {
    pressY: yPresses.has(index) || (beat === PRESS_Y_BEAT && frames[index - 1]?.beat !== PRESS_Y_BEAT),
    answer: intoAnswer > 0 && intoAnswer <= ANSWER_ECHO_FRAMES,
  };
}

function yPressesOf(set: SequenceSet): Set<number> {
  return new Set(
    set.keypresses.filter((press) => press.key.toLowerCase() === "y").map((press) => press.frame + 1),
  );
}

function reelOf(set: SequenceSet): HeroReel {
  const sidecarPalette: TerminalPalette = { background: set.background, foreground: set.foreground };
  const agentPalette = set.agentColors;
  const rowCount = set.window.rows;
  const yPresses = yPressesOf(set);
  const table = new RowTable();
  const frames: HeroFrame[] = set.frames.map((frame, index) => {
    const sidecar = renderScreen(frame.sidecarCols > 0 ? frame.sidecar : "", {
      cols: frame.sidecarCols,
      palette: sidecarPalette,
      to: rowCount,
    });
    const agent = renderScreen(frame.agent, { cols: frame.agentCols, palette: agentPalette, to: rowCount });
    return {
      caption: frame.caption,
      hold: frame.hold > 0 ? frame.hold : 600,
      agentCols: frame.agentCols,
      sidecarCols: sidecar.filledRows > 0 ? frame.sidecarCols : 0,
      agent: table.add(agent.lines),
      sidecar: table.add(sidecar.lines),
      cue: cueOf(set.frames, index, yPresses),
    };
  });
  return {
    rows: table.rows,
    frames,
    poster: Math.min(set.posterFrame, frames.length - 1),
    agentLabel: set.agentLabel,
    agentPalette,
    sidecarPalette,
    rowCount,
  };
}

export function loadHeroRuns(): HeroRun[] {
  return RUNS.map((run) => {
    const set = loadSequenceSet(run.set);
    return { id: run.id, logo: run.logo, reel: reelOf(set), note: noteOf(run.set, set) };
  });
}

function planEndRow(sidecar: string, fallback: number): number {
  const plain = parseAnsi(sanitizeAnsi(sidecar)).map(plainOf);
  const progress = plain.findIndex((line) => PLAN_PROGRESS.test(line));
  if (progress < 0) return fallback;
  const blank = plain.findIndex((line, row) => row > progress && line.trim() === "");
  return blank < 0 ? fallback : blank;
}

export function posterSidecar(fallbackRows: number) {
  const set = loadSequenceSet(HERO_SET);
  const frame = set.frames[Math.min(set.posterFrame, set.frames.length - 1)];
  if (!frame) throw new HeroSetError(`${HERO_SET} has no frames`);
  const palette = { background: set.background, foreground: set.foreground };
  return {
    palette,
    screen: renderScreen(frame.sidecar, {
      cols: frame.sidecarCols,
      palette,
      to: planEndRow(frame.sidecar, fallbackRows),
      trimBlank: true,
    }),
  };
}
