import { ansiIndexToRgb } from "./ansi.ts";
import { hexToRgb, midpointLuminance, type Rgb, relativeLuminance } from "./color.ts";
import type { ThemeMode } from "./types.ts";

export interface ModeSignals {
  forced?: ThemeMode | null;
  terminal?: ThemeMode | null;
  background?: ThemeMode | null;
  colorFgBg?: ThemeMode | null;
}

const fallbackMode: ThemeMode = "dark";
const ansiIndexPattern = /^\d+$/;

export function modeFromRgb(rgb: Rgb): ThemeMode {
  return relativeLuminance(rgb) > midpointLuminance ? "light" : "dark";
}

export function modeFromBackground(hex: string | null | undefined): ThemeMode | null {
  const rgb = hex ? hexToRgb(hex) : null;
  return rgb ? modeFromRgb(rgb) : null;
}

export function modeFromColorFgBg(value: string | null | undefined): ThemeMode | null {
  const backgroundIndex = value?.split(";").at(-1)?.trim() ?? "";
  if (!ansiIndexPattern.test(backgroundIndex)) return null;
  const rgb = ansiIndexToRgb(Number(backgroundIndex));
  return rgb ? modeFromRgb(rgb) : null;
}

export function parseForcedMode(value: string | null | undefined): ThemeMode | null {
  const normalized = value?.trim().toLowerCase();
  return normalized === "light" || normalized === "dark" ? normalized : null;
}

export function envModeSignals(env: NodeJS.ProcessEnv): Pick<ModeSignals, "forced" | "colorFgBg"> {
  return { forced: parseForcedMode(env.TUICRAFT_MODE), colorFgBg: modeFromColorFgBg(env.COLORFGBG) };
}

export function resolveThemeMode(signals: ModeSignals): ThemeMode {
  return signals.forced ?? signals.terminal ?? signals.background ?? signals.colorFgBg ?? fallbackMode;
}
