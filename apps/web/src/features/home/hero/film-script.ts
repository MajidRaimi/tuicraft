import { chaptersOf, stepsByFrame } from "./replay-script";
import type { HeroReel, HeroView } from "./types";

export interface FilmCue {
  view: HeroView;
  at: number;
}

export interface FilmSpan {
  from: number;
  to: number;
}

export interface FilmScript {
  cues: readonly FilmCue[];
  frameAt: readonly number[];
  spans: readonly FilmSpan[];
}

const MIN_BEAT_MS = 280;
const MAX_BEAT_MS = 1500;
const FILM_LEAD = 0.006;

function beat(wait: number): number {
  return Math.min(Math.max(wait, MIN_BEAT_MS), MAX_BEAT_MS);
}

export function buildFilm(reel: HeroReel): FilmScript {
  const groups = stepsByFrame(reel);
  const total = groups.flat().reduce((sum, step) => sum + beat(step.wait), 0) || 1;
  const cues: FilmCue[] = [];
  const frameAt: number[] = [];
  let elapsed = 0;
  for (const group of groups) {
    frameAt.push(elapsed / total);
    for (const step of group) {
      cues.push({ view: step.view, at: elapsed / total });
      elapsed += beat(step.wait);
    }
  }
  const starts = chaptersOf(reel.frames).map((chapter) => chapter.start);
  const spans = starts.map((start, index) => {
    const next = starts[index + 1];
    return { from: frameAt[start] ?? 0, to: next === undefined ? 1 : (frameAt[next] ?? 1) };
  });
  return { cues, frameAt, spans };
}

export function cueIndexAt(script: FilmScript, progress: number): number {
  if (progress < FILM_LEAD) return -1;
  return script.cues.findLastIndex((cue) => cue.at <= progress);
}

export function chapterIndexAt(script: FilmScript, progress: number): number {
  return script.spans.findLastIndex((span) => span.from <= progress);
}

export function seekPoint(script: FilmScript, frame: number): number {
  const from = script.frameAt[frame] ?? 0;
  const landing = script.cues.find((cue) => cue.at >= from && cue.view.frame === frame);
  return Math.max(landing?.at ?? from, FILM_LEAD * 2);
}
