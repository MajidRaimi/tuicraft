"use client";

import type { ReactNode } from "react";
import { useStageStore } from "./stage-store";

interface StepCardProps {
  stages: readonly number[];
  title: string;
  children: ReactNode;
}

export function StepCard({ stages, title, children }: StepCardProps) {
  const active = useStageStore((state) => stages.includes(state.stage));
  const requestStage = useStageStore((state) => state.requestStage);
  const first = stages[0] ?? 0;
  return (
    <li className="step" data-active={active || undefined}>
      <h3>
        <button type="button" className="step-jump" onClick={() => requestStage(first)}>
          {title}
          <span className="sr-only">: show this stage in Fig 2</span>
        </button>
      </h3>
      {children}
    </li>
  );
}
