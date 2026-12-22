import type { HeroFrame, HeroReel, HeroView } from "./types";

export interface ReplayStep {
  view: HeroView;
  wait: number;
}

export interface Chapter {
  caption: string;
  start: number;
}

const REST_MS = 5200;
const SLIDE_START_MS = 60;
const KEY_SHOW_MS = 320;
const KEY_DOWN_MS = 220;
const KEY_UP_MS = 300;
const ANSWER_MIN_MS = 1100;

export function settledView(frame: number): HeroView {
  return { frame, sidecarIn: true, keyDown: false, keyVisible: false, flash: null };
}

export function chaptersOf(frames: readonly HeroFrame[]): Chapter[] {
  return frames.reduce<Chapter[]>((chapters, frame, start) => {
    if (chapters.at(-1)?.caption !== frame.caption) chapters.push({ caption: frame.caption, start });
    return chapters;
  }, []);
}

export function chapterAt(chapters: readonly Chapter[], frame: number): number {
  return chapters.findLastIndex((chapter) => chapter.start <= frame);
}

function changedRun(previous: readonly number[], next: readonly number[]): HeroView["flash"] {
  const from = next.findIndex((row, at) => previous[at] !== row);
  if (from < 0) return null;
  const end = next.findIndex((row, at) => at > from && previous[at] === row);
  return { from, to: end < 0 ? next.length : end };
}

function keyPress(view: HeroView): ReplayStep[] {
  return [
    { view: { ...view, keyVisible: true, keyDown: false, flash: null }, wait: KEY_SHOW_MS },
    { view: { ...view, keyVisible: true, keyDown: true, flash: null }, wait: KEY_DOWN_MS },
    { view: { ...view, keyVisible: true, keyDown: false, flash: null }, wait: KEY_UP_MS },
  ];
}

function withHold(steps: ReplayStep[], hold: number): ReplayStep[] {
  const last = steps.at(-1);
  if (!last) return steps;
  return [...steps.slice(0, -1), { ...last, wait: last.wait + hold }];
}

function openingStep(reel: HeroReel): ReplayStep[] {
  const first = reel.frames[0];
  return first ? [{ view: { ...settledView(0), sidecarIn: first.sidecarCols > 0 }, wait: first.hold }] : [];
}

function frameSteps(reel: HeroReel, index: number): ReplayStep[] {
  const frame = reel.frames[index];
  const previous = reel.frames[index - 1];
  if (!frame || !previous) return [];
  const press = frame.cue.pressY ? keyPress(settledView(index - 1)) : [];
  const entered: HeroView = {
    ...settledView(index),
    flash: frame.cue.answer ? changedRun(previous.agent, frame.agent) : null,
  };
  const opens = previous.sidecarCols === 0 && frame.sidecarCols > 0;
  const slide = opens ? [{ view: { ...entered, sidecarIn: false }, wait: SLIDE_START_MS }] : [];
  return withHold(
    [...press, ...slide, { view: entered, wait: 0 }],
    frame.cue.answer ? Math.max(frame.hold, ANSWER_MIN_MS) : frame.hold,
  );
}

export function stepsByFrame(reel: HeroReel): ReplayStep[][] {
  return reel.frames.map((_, index) => (index === 0 ? openingStep(reel) : frameSteps(reel, index)));
}

export function buildReplay(reel: HeroReel): ReplayStep[] {
  const rest: ReplayStep = { view: settledView(reel.poster), wait: REST_MS };
  return [rest, ...stepsByFrame(reel).flat()];
}
