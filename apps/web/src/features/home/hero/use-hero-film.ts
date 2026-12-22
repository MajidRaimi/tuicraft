"use client";

import type { ScrollTrigger } from "gsap/ScrollTrigger";
import { type RefObject, useCallback, useEffectEvent, useMemo, useRef, useState } from "react";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { FILM_QUERY } from "@/shared/motion/motion-queries";
import { useMotionStore } from "@/shared/motion/motion-store";
import { pinnedRange, stickyOffset } from "@/shared/motion/sticky-offset";
import { useMotionEffect } from "@/shared/motion/use-motion-effect";
import { buildFilm, chapterIndexAt, cueIndexAt, type FilmScript, seekPoint } from "./film-script";
import type { HeroReel, HeroView } from "./types";

interface FilmParts {
  track: RefObject<HTMLDivElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  lift: RefObject<HTMLDivElement | null>;
  rail: RefObject<HTMLDivElement | null>;
}

export interface HeroFilm {
  capable: boolean;
  view: HeroView | null;
  chapter: number | null;
  spans: FilmScript["spans"];
  seek: (frame: number) => boolean;
}

interface ShownCue {
  script: FilmScript | null;
  index: number;
}

const TILT_DEGREES = 13;
const TILT_SCALE = 0.93;
const TILT_PERSPECTIVE = 2200;
const FILM_SCRUB = 0.55;
const TILT_SCRUB = 0.4;
const SEEK_NUDGE = 2;
const NOTHING_SHOWN: ShownCue = { script: null, index: -1 };

export function useFilmCapable(): boolean {
  const matches = useMediaQuery(FILM_QUERY);
  const failed = useMotionStore((state) => state.failed);
  return matches && !failed;
}

export function useHeroFilm(parts: FilmParts, reel: HeroReel | undefined): HeroFilm {
  const capable = useFilmCapable();
  const runtime = useMotionStore((state) => state.runtime);
  const script = useMemo(() => (reel ? buildFilm(reel) : null), [reel]);
  const [settled, setSettled] = useState<number | null>(null);
  const shown = useRef<ShownCue>(NOTHING_SHOWN);
  const trigger = useRef<ScrollTrigger | null>(null);

  const place = useEffectEvent((progress: number) => {
    parts.rail.current?.style.setProperty("--film", progress.toFixed(4));
    const index = script ? cueIndexAt(script, progress) : -1;
    if (shown.current.script === script && shown.current.index === index) return;
    shown.current = { script, index };
    setSettled(index < 0 ? null : progress);
  });

  const reset = useEffectEvent(() => {
    trigger.current = null;
    shown.current = NOTHING_SHOWN;
    setSettled(null);
    parts.rail.current?.style.removeProperty("--film");
  });

  useMotionEffect(parts.track, ({ gsap }, track) => {
    const stage = parts.stage.current;
    const lift = parts.lift.current;
    if (!stage || !lift) return undefined;
    const media = gsap.matchMedia();
    media.add(FILM_QUERY, () => {
      gsap.fromTo(
        lift,
        { rotationX: TILT_DEGREES, scale: TILT_SCALE, transformPerspective: TILT_PERSPECTIVE },
        {
          rotationX: 0,
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: track,
            start: 0,
            end: () => `top top+=${stickyOffset(stage)}`,
            scrub: TILT_SCRUB,
            invalidateOnRefresh: true,
          },
        },
      );
      const playhead = { progress: 0 };
      const film = gsap.to(playhead, {
        progress: 1,
        ease: "none",
        onUpdate: () => place(playhead.progress),
        scrollTrigger: {
          trigger: track,
          ...pinnedRange(stage),
          scrub: FILM_SCRUB,
          invalidateOnRefresh: true,
        },
      });
      trigger.current = film.scrollTrigger ?? null;
      return () => reset();
    });
    return () => media.revert();
  });

  const seek = useCallback(
    (frame: number) => {
      const active = trigger.current;
      if (!runtime || !active || !script) return false;
      const point = seekPoint(script, frame);
      runtime.scrollTo(active.start + (active.end - active.start) * point + SEEK_NUDGE);
      return true;
    },
    [runtime, script],
  );

  const index = script && settled !== null ? cueIndexAt(script, settled) : -1;
  const playing = index >= 0 && settled !== null;
  return {
    capable,
    view: playing ? (script?.cues[index]?.view ?? null) : null,
    chapter: playing && script ? chapterIndexAt(script, settled) : null,
    spans: script?.spans ?? [],
    seek,
  };
}
