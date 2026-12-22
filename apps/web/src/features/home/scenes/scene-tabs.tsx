"use client";

import type { ReactNode } from "react";
import { useTabs } from "@/shared/hooks/use-tabs";

interface SceneTabsProps {
  tabs: readonly { id: string; label: string }[];
  panels: readonly ReactNode[];
}

export function SceneTabs({ tabs, panels }: SceneTabsProps) {
  const { selected, select, register, onKeyDown } = useTabs(tabs.length);
  return (
    <>
      <div className="scene-tabs" role="tablist" aria-label="Scenes">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={register(index)}
            role="tab"
            type="button"
            id={`tab-${tab.id}`}
            aria-controls={`scene-${tab.id}`}
            aria-selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={onKeyDown}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          id={`scene-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          className="scene-panel"
          hidden={index !== selected}
        >
          {panels[index]}
        </div>
      ))}
    </>
  );
}
