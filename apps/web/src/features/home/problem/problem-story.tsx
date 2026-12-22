"use client";

import { type ReactNode, useRef } from "react";
import { useProblemStory } from "./use-problem-story";

interface ProblemStoryProps {
  labelledBy: string;
  children: ReactNode;
}

export function ProblemStory({ labelledBy, children }: ProblemStoryProps) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useProblemStory(section, stage);
  return (
    <section ref={section} className="problem" aria-labelledby={labelledBy}>
      <div ref={stage} className="problem-stage">
        {children}
      </div>
    </section>
  );
}
