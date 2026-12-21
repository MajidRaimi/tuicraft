import type { GetPaletteOptions, TerminalColors } from "@opentui/core";
import { modeFromBackground } from "./mode.ts";
import type { ThemeMode } from "./types.ts";

export interface TerminalColorSource {
  waitForThemeMode(timeoutMs?: number): Promise<ThemeMode | null>;
  getPalette(options?: GetPaletteOptions): Promise<TerminalColors>;
}

const modeReplyTimeoutMs = 400;
const paletteTimeoutMs = 400;

async function queryDefaultBackground(source: TerminalColorSource): Promise<string | null> {
  try {
    const colors = await source.getPalette({ size: 1, timeout: paletteTimeoutMs });
    return colors.defaultBackground;
  } catch {
    return null;
  }
}

export async function detectBackgroundMode(source: TerminalColorSource): Promise<ThemeMode | null> {
  const reported = await source.waitForThemeMode(modeReplyTimeoutMs);
  if (reported) return null;
  return modeFromBackground(await queryDefaultBackground(source));
}
