"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/shared/hooks/use-prefers-reduced-motion";
import { setFlag } from "./dom-flags";
import { MOTION, PROJECTION } from "./machine-data";
import { lineOnTop, translateAlong } from "./projection";
import { useStageStore } from "./stage-store";
import { FINAL_REST, goalAt, LOOP_SECONDS, type MachineGoal, STAGE_RESTS } from "./timeline";

interface MachineParts {
  card: SVGElement;
  gate: SVGElement;
  shuttle: SVGElement;
  spark: SVGElement;
  scroll: SVGElement;
  needle: SVGElement;
  answer: SVGElement;
  lamp: SVGElement;
  gateLamp: SVGElement;
  flow: SVGElement;
  keyY: SVGElement;
  trust: SVGElement;
  app: SVGElement;
  trustY: SVGElement;
  appY: SVGElement;
  steps: SVGElement[];
}

interface Motion {
  gate: number;
  shuttle: number;
  key: number;
  scroll: number;
  turn: number;
}

class MissingPartError extends Error {
  override name = "MissingPartError";
}

const PART_NAMES = {
  card: "card",
  gate: "gate",
  shuttle: "shuttle",
  spark: "spark",
  scroll: "scroll",
  needle: "needle",
  answer: "answer-line",
  lamp: "lamp",
  gateLamp: "gate-lamp",
  flow: "flow",
  keyY: "key-y",
  trust: "screen-trust",
  app: "screen-app",
  trustY: "trust-y",
  appY: "app-y",
} as const;

function findParts(root: Element): MachineParts {
  const part = (name: string): SVGElement => {
    const found = root.querySelector<SVGElement>(`[data-part="${name}"]`);
    if (!found) throw new MissingPartError(`the machine figure has no part "${name}"`);
    return found;
  };
  const entries = Object.entries(PART_NAMES).map(([key, name]) => [key, part(name)]);
  return {
    ...Object.fromEntries(entries),
    steps: [0, 1, 2].map((index) => part(`step-${index}`)),
  } as MachineParts;
}

function needleAt(turn: number): string {
  const angle = turn * Math.PI * 2;
  const [x, y] = MOTION.dial;
  const r = MOTION.dialR - 3;
  return lineOnTop(
    [x - Math.sin(angle) * 3, y + Math.cos(angle) * 3],
    [x + Math.sin(angle) * r, y - Math.cos(angle) * r],
    MOTION.dialTop,
    PROJECTION,
  );
}

function follow(current: number, target: number, tau: number, dt: number, instant: boolean): number {
  return instant ? target : current + (target - current) * (1 - Math.exp(-dt / tau));
}

function paint(parts: MachineParts, now: Motion, goal: MachineGoal, still: boolean): void {
  const returning = goal.shuttle === MOTION.shuttleHome && now.shuttle < MOTION.shuttleHome - 0.5;
  parts.spark.style.opacity = returning ? "0" : "1";
  parts.card.setAttribute("transform", translateAlong(PROJECTION, goal.card.at));
  parts.card.style.opacity = goal.card.alpha.toFixed(3);
  parts.gate.setAttribute("transform", translateAlong(PROJECTION, [0, 0, now.gate]));
  parts.shuttle.setAttribute("transform", translateAlong(PROJECTION, [now.shuttle, 0, 0]));
  parts.keyY.setAttribute("transform", translateAlong(PROJECTION, [0, 0, now.key]));
  parts.scroll.setAttribute("transform", translateAlong(PROJECTION, [0, 0, now.scroll]));
  parts.needle.setAttribute("d", needleAt(now.turn));
  setFlag(parts.trust, "data-on", goal.trust);
  setFlag(parts.app, "data-on", goal.app);
  setFlag(parts.trustY, "data-on", goal.trustY);
  setFlag(parts.appY, "data-on", goal.appY);
  setFlag(parts.flow, "data-on", goal.flow && !still);
  setFlag(parts.gateLamp, "data-on", goal.gateBlink);
  setFlag(parts.gateLamp, "data-blink", goal.gateBlink && !still);
  setFlag(parts.lamp, "data-on", goal.lamp);
  parts.answer.style.opacity = goal.answer ? "1" : "0";
  goal.steps.forEach((state, index) => {
    parts.steps[index]?.setAttribute("data-state", state);
  });
}

function advance(now: Motion, goal: MachineGoal, dt: number, instant: boolean): void {
  now.gate = follow(now.gate, goal.gate, 0.45, dt, instant);
  const returning = goal.shuttle === MOTION.shuttleHome && now.shuttle < MOTION.shuttleHome - 0.5;
  now.shuttle = follow(now.shuttle, goal.shuttle, returning ? 0.9 : 0.12, dt, instant);
  now.key = follow(now.key, goal.keyDown, 0.06, dt, instant);
  if (!instant) now.scroll = (now.scroll + dt * 3.2) % MOTION.scrollPeriod;
  if (goal.spinning && !instant) now.turn = (now.turn + dt * 0.22) % 1;
}

export interface MachineLoop {
  jump: (stage: number) => void;
  running: boolean;
  paused: boolean;
  still: boolean;
  togglePaused: () => void;
}

interface LoopInputs {
  stageRef: RefObject<HTMLElement | null>;
  visible: boolean;
  ready: boolean;
}

export function useMachineLoop({ stageRef, visible, ready }: LoopInputs): MachineLoop {
  const still = usePrefersReducedMotion();
  const showStage = useStageStore((state) => state.showStage);
  const paused = useStageStore((state) => state.paused);
  const setPaused = useStageStore((state) => state.setPaused);
  const running = ready && visible && !still && !paused;
  const parts = useRef<MachineParts | null>(null);
  const now = useRef<Motion>({ gate: 0, shuttle: MOTION.shuttleHome, key: 0, scroll: 0, turn: 0 });
  const clock = useRef<number>(FINAL_REST);
  const started = useRef(false);

  const render = useCallback(
    (dt: number, instant: boolean) => {
      if (!parts.current) return;
      const goal = goalAt(clock.current);
      advance(now.current, goal, dt, instant);
      paint(parts.current, now.current, goal, still);
      showStage(goal.stage);
    },
    [still, showStage],
  );

  useEffect(() => {
    if (!ready || !stageRef.current) return;
    parts.current = findParts(stageRef.current);
    render(0, true);
  }, [ready, stageRef, render]);

  useEffect(() => {
    if (!running) return;
    if (!started.current) {
      started.current = true;
      clock.current = 0;
    }
    let frame = 0;
    let last = 0;
    const tick = (time: number) => {
      const dt = last ? Math.min((time - last) / 1000, 1 / 20) : 1 / 60;
      last = time;
      clock.current = (clock.current + dt) % LOOP_SECONDS;
      render(dt, false);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, render]);

  const jump = useCallback(
    (stage: number) => {
      started.current = true;
      setPaused(true);
      clock.current = STAGE_RESTS[stage] ?? 0;
      render(0, true);
    },
    [setPaused, render],
  );

  const togglePaused = useCallback(() => setPaused(!paused), [paused, setPaused]);

  const request = useStageStore((state) => state.request);
  useEffect(() => {
    if (request) jump(request.stage);
  }, [request, jump]);

  return { jump, running, paused, still, togglePaused };
}
