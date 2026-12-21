"use client";

import { IconMoon, IconSun } from "@tabler/icons-react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const next = resolvedTheme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label="Switch between light and dark theme"
      className="inline-flex size-9 items-center justify-center rounded-md text-soft transition-colors hover:bg-surface hover:text-ink"
    >
      <IconSun className="when-dark" size={18} stroke={1.75} aria-hidden />
      <IconMoon className="when-light" size={18} stroke={1.75} aria-hidden />
    </button>
  );
}
