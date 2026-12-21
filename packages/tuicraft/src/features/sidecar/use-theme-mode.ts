import { useRenderer } from "@opentui/react";
import { useEffect, useState } from "react";
import type { ThemeMode } from "../themes/types.ts";

export function useThemeMode(): ThemeMode {
  const renderer = useRenderer();
  const [mode, setMode] = useState<ThemeMode>(renderer.themeMode ?? "dark");
  useEffect(() => {
    const onChange = (next: ThemeMode) => setMode(next);
    renderer.on("theme_mode", onChange);
    return () => {
      renderer.off("theme_mode", onChange);
    };
  }, [renderer]);
  return mode;
}
