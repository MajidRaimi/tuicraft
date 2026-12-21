"use client";

import { useCallback, useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/shared/hooks/use-prefers-reduced-motion";

type PlaybackMode = "auto" | "playing" | "paused";

export interface FramePlayback {
  index: number;
  playing: boolean;
  select: (index: number) => void;
  toggle: () => void;
}

export function useFramePlayback(holds: readonly number[]): FramePlayback {
  const reducedMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<PlaybackMode>("auto");
  const playing = holds.length > 1 && (mode === "playing" || (mode === "auto" && !reducedMotion));

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => setIndex((current) => (current + 1) % holds.length),
      holds[index] ?? 1500,
    );
    return () => window.clearTimeout(timer);
  }, [playing, index, holds]);

  const select = useCallback((next: number) => {
    setMode("paused");
    setIndex(next);
  }, []);

  const toggle = useCallback(() => setMode(playing ? "paused" : "playing"), [playing]);

  return { index, playing, select, toggle };
}
