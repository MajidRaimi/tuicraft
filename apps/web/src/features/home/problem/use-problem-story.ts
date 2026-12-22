"use client";

import type { RefObject } from "react";
import { STORY_QUERY } from "@/shared/motion/motion-queries";
import { useMotionEffect } from "@/shared/motion/use-motion-effect";
import { playStory } from "./story-timeline";

export function useProblemStory(
  section: RefObject<HTMLElement | null>,
  stage: RefObject<HTMLDivElement | null>,
): void {
  useMotionEffect(section, ({ gsap }, root) => {
    const pinned = stage.current;
    if (!pinned) return undefined;
    const media = gsap.matchMedia();
    media.add(STORY_QUERY, () => playStory(gsap, root, pinned));
    return () => media.revert();
  });
}
