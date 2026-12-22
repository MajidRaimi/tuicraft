"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePrefersReducedMotion } from "@/shared/hooks/use-prefers-reduced-motion";
import { buildReplay, type ReplayStep, settledView } from "./replay-script";
import type { HeroReel, HeroView } from "./types";

type PlayMode = "auto" | "playing" | "paused";

interface ReplayState {
  run: number;
  step: number;
  played: boolean;
  pinned: HeroView | null;
  mode: PlayMode;
}

export interface HeroReplay {
  run: number;
  view: HeroView;
  playing: boolean;
  toggle: () => void;
  jumpTo: (frame: number) => void;
  choose: (run: number) => void;
}

const FIRST_FRAME_STEP = 1;
const INITIAL_STATE: ReplayState = { run: 0, step: 0, played: false, pinned: null, mode: "auto" };

function advance(
  current: ReplayState,
  scripts: readonly (readonly ReplayStep[])[],
  rotating: boolean,
): ReplayState {
  const length = scripts[current.run]?.length ?? 0;
  if (current.step === 0 && current.played && rotating && scripts.length > 1) {
    return { ...current, run: (current.run + 1) % scripts.length, step: FIRST_FRAME_STEP, played: false };
  }
  if (current.step + 1 < length) return { ...current, step: current.step + 1 };
  return { ...current, step: 0, played: true };
}

function modeAfterChoice(current: PlayMode, playing: boolean): PlayMode {
  if (playing) return "playing";
  return current === "auto" ? "auto" : "paused";
}

export function useHeroReplay(reels: readonly HeroReel[], active: boolean, autoplay: boolean): HeroReplay {
  const reducedMotion = usePrefersReducedMotion();
  const scripts = useMemo(() => reels.map(buildReplay), [reels]);
  const [state, setState] = useState<ReplayState>(INITIAL_STATE);
  const playing = autoplay && (state.mode === "playing" || (state.mode === "auto" && !reducedMotion));
  const rotating = autoplay && state.mode === "auto" && !reducedMotion;
  const script = scripts[state.run] ?? [];

  useEffect(() => {
    if (!playing || !active || state.pinned) return;
    const wait = script[state.step]?.wait ?? 0;
    const timer = window.setTimeout(() => setState((current) => advance(current, scripts, rotating)), wait);
    return () => window.clearTimeout(timer);
  }, [playing, active, rotating, state.pinned, state.step, script, scripts]);

  const toggle = useCallback(() => {
    setState((current) =>
      playing
        ? { ...current, mode: "paused" }
        : { ...current, step: current.pinned ? 0 : current.step, pinned: null, mode: "playing" },
    );
  }, [playing]);

  const jumpTo = useCallback(
    (frame: number) =>
      setState((current) => ({ ...current, step: 0, pinned: settledView(frame), mode: "paused" })),
    [],
  );

  const choose = useCallback(
    (run: number) =>
      setState((current) => ({
        run,
        step: playing ? FIRST_FRAME_STEP : 0,
        played: false,
        pinned: null,
        mode: modeAfterChoice(current.mode, playing),
      })),
    [playing],
  );

  const reel = reels[state.run];
  const scripted = script[state.step]?.view ?? settledView(reel?.poster ?? 0);
  return {
    run: state.run,
    view: state.pinned ?? scripted,
    playing: playing && !state.pinned,
    toggle,
    jumpTo,
    choose,
  };
}
