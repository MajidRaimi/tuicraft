"use client";

import type { RefObject } from "react";
import { useMotionEffect } from "@/shared/motion/use-motion-effect";

const WINDOWS = ".moment-shot .window, .scene-shot .window";
const TAB_PANEL = "[role='tabpanel']";
const CLOSED = "inset(9% 6% 9% 6% round 14px)";
const OPEN = "inset(-48px -48px -72px -48px round 14px)";
const CLOSED_SCALE = 0.95;
const REVEAL_SCRUB = 0.8;

export function useWindowReveals(scope: RefObject<HTMLDivElement | null>): void {
  useMotionEffect(scope, ({ gsap }, root) => {
    for (const frame of root.querySelectorAll<HTMLElement>(WINDOWS)) {
      gsap.fromTo(
        frame,
        { clipPath: CLOSED, scale: CLOSED_SCALE },
        {
          clipPath: OPEN,
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: frame.closest(TAB_PANEL)?.parentElement ?? frame,
            start: "top 94%",
            end: "top 46%",
            scrub: REVEAL_SCRUB,
          },
        },
      );
    }
    return undefined;
  });
}
