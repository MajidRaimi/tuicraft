"use client";

import type { ReactNode } from "react";
import { useTabs } from "@/shared/hooks/use-tabs";

export interface UseCaseTab {
  name: string;
  label: string;
  needs: string;
  panel: ReactNode;
}

export function UseCasePicker({ tabs }: { tabs: UseCaseTab[] }) {
  const { selected, select, register, onKeyDown } = useTabs(tabs.length);
  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
      <div
        role="tablist"
        aria-label="Example apps"
        className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.name}
            ref={register(index)}
            type="button"
            role="tab"
            id={`use-case-tab-${tab.name}`}
            aria-selected={index === selected}
            aria-controls={`use-case-panel-${tab.name}`}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={onKeyDown}
            className={`shrink-0 rounded-md border px-3 py-2.5 text-left transition-colors lg:border-transparent ${
              index === selected
                ? "border-line bg-surface text-ink lg:border-line"
                : "border-line text-muted hover:bg-surface hover:text-ink"
            }`}
          >
            <span className="block text-sm font-bold whitespace-nowrap">{tab.label}</span>
            <span className="mt-0.5 hidden text-xs text-muted lg:block">Needs {tab.needs}</span>
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.name}
          role="tabpanel"
          id={`use-case-panel-${tab.name}`}
          aria-labelledby={`use-case-tab-${tab.name}`}
          hidden={index !== selected}
          className="min-w-0"
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
