"use client";

import { IconMoon, IconSun } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";
import { useTabs } from "@/shared/hooks/use-tabs";
import type { ColorMode } from "@/shared/terminal/types";

export interface Swatch {
  label: string;
  color: string;
}

export interface ThemeOption {
  id: string;
  name: string;
  description: string;
  swatches: Record<ColorMode, Swatch[]>;
  panels: Record<ColorMode, ReactNode>;
}

const MODES: { mode: ColorMode; label: string; Icon: typeof IconSun }[] = [
  { mode: "dark", label: "Dark", Icon: IconMoon },
  { mode: "light", label: "Light", Icon: IconSun },
];

export function ThemePicker({ themes }: { themes: ThemeOption[] }) {
  const { selected, select, register, onKeyDown } = useTabs(themes.length);
  const [mode, setMode] = useState<ColorMode>("dark");
  const theme = themes[selected];
  if (!theme) return null;
  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Themes"
          className="-mx-5 flex gap-1 overflow-x-auto px-5 md:mx-0 md:px-0"
        >
          {themes.map((option, index) => (
            <button
              key={option.id}
              ref={register(index)}
              type="button"
              role="tab"
              id={`theme-tab-${option.id}`}
              aria-selected={index === selected}
              aria-controls="theme-panel"
              tabIndex={index === selected ? 0 : -1}
              onClick={() => select(index)}
              onKeyDown={onKeyDown}
              className={`shrink-0 rounded-md px-3 py-2 text-sm whitespace-nowrap transition-colors ${
                index === selected ? "bg-ink font-bold text-bg" : "text-soft hover:bg-surface hover:text-ink"
              }`}
            >
              {option.name}
            </button>
          ))}
        </div>
        <fieldset className="flex shrink-0 gap-1 self-start rounded-md border border-line p-1">
          <legend className="sr-only">Terminal mode</legend>
          {MODES.map(({ mode: value, label, Icon }) => (
            <label
              key={value}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-spark ${
                mode === value ? "bg-surface text-ink" : "text-muted hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name="theme-mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="sr-only"
              />
              <Icon size={14} stroke={1.75} aria-hidden />
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      <div
        id="theme-panel"
        role="tabpanel"
        aria-labelledby={`theme-tab-${theme.id}`}
        className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_15rem]"
      >
        <div className="min-w-0">{theme.panels[mode]}</div>
        <div>
          <p className="text-sm leading-relaxed text-soft">{theme.description}</p>
          <ul className="mt-5 space-y-2">
            {theme.swatches[mode].map((swatch) => (
              <li key={swatch.label} className="flex items-center gap-3 text-xs">
                <span
                  aria-hidden
                  className="size-5 shrink-0 rounded-[4px] border border-line"
                  style={{ background: swatch.color }}
                />
                <span className="w-16 text-soft">{swatch.label}</span>
                <bdi className="text-muted">{swatch.color}</bdi>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
