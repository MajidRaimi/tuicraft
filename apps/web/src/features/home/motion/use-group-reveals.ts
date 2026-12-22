"use client";

import type { RefObject } from "react";
import { useMotionEffect } from "@/shared/motion/use-motion-effect";

const GROUPS = ".steps, .trust-facts .facts, .terms, .install-grid";
const RISE = 28;
const STAGGER = 0.08;
const DURATION = 0.9;

export function useGroupReveals(scope: RefObject<HTMLDivElement | null>): void {
  useMotionEffect(scope, ({ gsap }, root) => {
    for (const group of root.querySelectorAll<HTMLElement>(GROUPS)) {
      gsap.from(group.children, {
        y: RISE,
        opacity: 0,
        duration: DURATION,
        stagger: STAGGER,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: group, start: "top 84%", once: true },
      });
    }
    return undefined;
  });
}
