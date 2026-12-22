import { MOTION } from "./machine-data";
import type { Point3 } from "./projection";

export type StepState = "todo" | "active" | "done";

export interface MachineGoal {
  card: { at: Point3; alpha: number };
  gate: number;
  shuttle: number;
  keyDown: number;
  trust: boolean;
  app: boolean;
  trustY: boolean;
  appY: boolean;
  flow: boolean;
  gateBlink: boolean;
  lamp: boolean;
  answer: boolean;
  spinning: boolean;
  steps: readonly [StepState, StepState, StepState];
  stage: number;
}

export const STAGE_STARTS = [0, 3.2, 6.4, 9.6, 14.4] as const;
export const STAGE_RESTS = [2.9, 6.1, 9.2, 14.0, 19.4] as const;
export const LOOP_SECONDS = 20.4;
export const FINAL_STAGE = 4;
export const FINAL_REST = STAGE_RESTS[FINAL_STAGE];

const STEP_MARKS = [
  [8.4, 10.6],
  [10.6, 12.2],
  [12.2, 13.8],
] as const;
const KEY_PRESSES = [6.9, 15.0] as const;

const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));

function ease(value: number): number {
  const t = clamp(value);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

const span = (t: number, from: number, to: number): number => ease((t - from) / (to - from));

function lerp3(a: Point3, b: Point3, share: number): Point3 {
  return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share];
}

export function stageAt(t: number): number {
  return STAGE_STARTS.reduce<number>((found, start, index) => (t >= start ? index : found), 0);
}

function cardState(t: number): MachineGoal["card"] {
  const { cardStart, cardLift, cardOver, cardSeat } = MOTION;
  if (t < 0.9) return { at: lerp3(cardStart, cardLift, span(t, 0.2, 0.9)), alpha: clamp(t / 0.3) };
  if (t < 1.8) return { at: lerp3(cardLift, cardOver, span(t, 0.9, 1.8)), alpha: 1 };
  if (t < 2.8) return { at: lerp3(cardOver, cardSeat, span(t, 1.8, 2.8)), alpha: 1 };
  return { at: cardSeat, alpha: 1 - clamp((t - 3.4) / 0.5) };
}

function stepStates(t: number): MachineGoal["steps"] {
  const [a, b, c] = STEP_MARKS.map(([from, to]) => (t >= to ? "done" : t >= from ? "active" : "todo")) as [
    StepState,
    StepState,
    StepState,
  ];
  return [a, b, c];
}

const pressed = (t: number): boolean => KEY_PRESSES.some((at) => t >= at && t < at + 0.4);

function shuttleAt(t: number): number {
  if (t < 15.4 || t >= 19.8) return MOTION.shuttleHome;
  return MOTION.shuttleHome + (MOTION.shuttleAway - MOTION.shuttleHome) * span(t, 15.4, 17.8);
}

export function goalAt(t: number): MachineGoal {
  return {
    card: cardState(t),
    gate: t >= 7.1 && t < 19.6 ? MOTION.gateLift : 0,
    shuttle: shuttleAt(t),
    keyDown: pressed(t) ? -2.4 : 0,
    trust: t >= 3.4 && t < 8.2,
    app: t >= 8.2,
    trustY: t >= 6.9 && t < 8.2,
    appY: t >= 15.0,
    flow: t >= 7.4 && t < 19.6,
    gateBlink: t >= 3.4 && t < 7.1,
    lamp: t >= 17.8,
    answer: t >= 17.8,
    spinning: t >= 7.4,
    steps: stepStates(t),
    stage: stageAt(t),
  };
}
