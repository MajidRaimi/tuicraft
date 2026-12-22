import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import type { ColorMode, FrameSet } from "./types";

const FRAMES_DIR = join(process.cwd(), "content", "frames");

export class MissingFrameError extends Error {
  override name = "MissingFrameError";
}

export const loadFrameSet = cache((id: string): FrameSet => {
  try {
    return JSON.parse(readFileSync(join(FRAMES_DIR, `${id}.json`), "utf8")) as FrameSet;
  } catch (error) {
    throw new MissingFrameError(
      `frame set "${id}" is missing; run \`bun run capture\` in apps/web (${error instanceof Error ? error.message : String(error)})`,
    );
  }
});

export interface ModePair {
  dark: FrameSet;
  light: FrameSet;
}

export function loadModePair(prefix: string): ModePair {
  const pick = (mode: ColorMode) => loadFrameSet(`${prefix}-${mode}`);
  return { dark: pick("dark"), light: pick("light") };
}

export function hasModePair(prefix: string): boolean {
  return (["dark", "light"] as const).every((mode) => existsSync(join(FRAMES_DIR, `${prefix}-${mode}.json`)));
}
