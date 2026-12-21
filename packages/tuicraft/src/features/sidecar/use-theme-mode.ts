import type { CliRenderer, TerminalColors } from "@opentui/core";
import { useRenderer } from "@opentui/react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { detectBackgroundMode } from "../themes/background.ts";
import { envModeSignals, modeFromBackground, resolveThemeMode } from "../themes/mode.ts";
import type { ThemeMode } from "../themes/types.ts";

function useReportedThemeMode(renderer: CliRenderer): ThemeMode | null {
  const subscribe = useCallback(
    (notify: () => void) => {
      renderer.on("theme_mode", notify);
      return () => {
        renderer.off("theme_mode", notify);
      };
    },
    [renderer],
  );
  const snapshot = useCallback(() => renderer.themeMode, [renderer]);
  return useSyncExternalStore(subscribe, snapshot);
}

function useBackgroundThemeMode(renderer: CliRenderer, enabled: boolean): ThemeMode | null {
  const [mode, setMode] = useState<ThemeMode | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const apply = (next: ThemeMode | null) => {
      if (active && next) setMode(next);
    };
    const onPalette = (colors: TerminalColors) => apply(modeFromBackground(colors.defaultBackground));
    detectBackgroundMode(renderer).then(apply);
    renderer.on("palette", onPalette);
    return () => {
      active = false;
      renderer.off("palette", onPalette);
    };
  }, [renderer, enabled]);
  return mode;
}

export function useThemeMode(): ThemeMode {
  const renderer = useRenderer();
  const env = useMemo(() => envModeSignals(process.env), []);
  const terminal = useReportedThemeMode(renderer);
  const background = useBackgroundThemeMode(renderer, env.forced === null && terminal === null);
  return resolveThemeMode({ ...env, terminal, background });
}
