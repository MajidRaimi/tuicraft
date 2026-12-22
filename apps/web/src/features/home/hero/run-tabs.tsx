"use client";

import { useTabKeys } from "@/shared/hooks/use-tabs";
import { Logo } from "../logos/logo";
import type { HeroRun } from "./types";

interface RunTabsProps {
  runs: readonly HeroRun[];
  selected: number;
  panelId: string;
  onSelect: (index: number) => void;
}

export function runTabId(run: HeroRun): string {
  return `hero-run-${run.id}`;
}

export function RunTabs({ runs, selected, panelId, onSelect }: RunTabsProps) {
  const { register, onKeyDown } = useTabKeys(runs.length, selected, onSelect);
  return (
    <div className="run-tabs" role="tablist" aria-label="Recorded agent runs">
      {runs.map((run, index) => (
        <button
          key={run.id}
          ref={register(index)}
          role="tab"
          type="button"
          id={runTabId(run)}
          aria-controls={panelId}
          aria-selected={index === selected}
          tabIndex={index === selected ? 0 : -1}
          onClick={() => onSelect(index)}
          onKeyDown={onKeyDown}
        >
          <span className="run-logo">
            <Logo id={run.logo} decorative />
          </span>
          <span>{run.reel.agentLabel}</span>
        </button>
      ))}
    </div>
  );
}
