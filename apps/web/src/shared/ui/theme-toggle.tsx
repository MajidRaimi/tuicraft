"use client";

import { useTheme } from "next-themes";
import { useHydrated } from "../hooks/use-hydrated";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const next = resolvedTheme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(next)}
      aria-label={hydrated && resolvedTheme ? `Switch to ${next} mode` : "Switch colour theme"}
    >
      <span className="theme-toggle-mark" aria-hidden="true" />
    </button>
  );
}
