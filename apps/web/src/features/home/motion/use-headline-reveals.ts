"use client";

import type { RefObject } from "react";
import { useMotionEffect } from "@/shared/motion/use-motion-effect";

const HEADLINES = "h2";
const WORD_RISE = 112;
const WORD_STAGGER = 0.045;
const RISE_SECONDS = 1;
const RISE_START = "top 86%";

export function useHeadlineReveals(scope: RefObject<HTMLDivElement | null>): void {
  useMotionEffect(scope, ({ gsap, SplitText }, root) => {
    const headings = Array.from(root.querySelectorAll<HTMLElement>(HEADLINES));
    const splits = headings.map((heading) => {
      const split = SplitText.create(heading, { type: "words", mask: "words", wordsClass: "split-word" });
      gsap.from(split.words, {
        yPercent: WORD_RISE,
        duration: RISE_SECONDS,
        ease: "power4.out",
        stagger: WORD_STAGGER,
        scrollTrigger: { trigger: heading, start: RISE_START, once: true },
      });
      return split;
    });
    return () => {
      for (const split of splits) split.revert();
    };
  });
}
