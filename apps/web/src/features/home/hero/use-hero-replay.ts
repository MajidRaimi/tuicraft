"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePrefersReducedMotion } from "@/shared/hooks/use-prefers-reduced-motion";
import { buildReplay, settledView } from "./replay-script";
import type { HeroReel, HeroView } from "./types";

type PlayMode = "auto" | "playing" | "paused";

interface ReplayState {
  step: number;
  pinned: HeroView | null;
  mode: PlayMode;
}

export interface HeroReplay {
  view: HeroView;
  playing: boolean;
  toggle: () => void;
  jumpTo: (frame: number) => void;
}

export function useHeroReplay(reel: HeroReel, active: boolean): HeroReplay {
  const reducedMotion = usePrefersReducedMotion();
  const script = useMemo(() => buildReplay(reel), [reel]);
  const [state, setState] = useState<ReplayState>({ step: 0, pinned: null, mode: "auto" });
  const playing = state.mode === "playing" || (state.mode === "auto" && !reducedMotion);

  useEffect(() => {
    if (!playing || !active || state.pinned) return;
    const wait = script[state.step]?.wait ?? 0;
    const timer = window.setTimeout(
      () => setState((current) => ({ ...current, step: (current.step + 1) % script.length })),
      wait,
    );
    return () => window.clearTimeout(timer);
  }, [playing, active, state.pinned, state.step, script]);

  const toggle = useCallback(() => {
    setState((current) =>
      playing
        ? { ...current, mode: "paused" }
        : { step: current.pinned ? 0 : current.step, pinned: null, mode: "playing" },
    );
  }, [playing]);

  const jumpTo = useCallback(
    (frame: number) => setState({ step: 0, pinned: settledView(frame), mode: "paused" }),
    [],
  );

  const scripted = script[state.step]?.view ?? settledView(reel.poster);
  return { view: state.pinned ?? scripted, playing: playing && !state.pinned, toggle, jumpTo };
}
