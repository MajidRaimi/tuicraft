import type { ExampleApp } from "@/shared/content/examples";
import { findShowcase, type ShowcaseEntry } from "@/shared/content/showcase";
import { hasModePair, loadModePair } from "@/shared/terminal/frames";
import {
  type RenderedScreen,
  renderScreen,
  type TerminalPalette,
  themeLabelOf,
} from "@/shared/terminal/render-html";
import type { ColorMode, FrameSet } from "@/shared/terminal/types";

export interface CaptureView {
  mode: ColorMode;
  screen: RenderedScreen;
  palette: TerminalPalette;
  border: string;
}

export interface ExampleCapture {
  views: CaptureView[];
  sample?: string | undefined;
}

interface CaptureOptions {
  rows?: number | undefined;
}

const MODES: readonly ColorMode[] = ["dark", "light"];

function viewOf(set: FrameSet, frame: number, rows: number | undefined): CaptureView | undefined {
  const captured = set.frames[frame] ?? set.frames[0];
  if (!captured) return undefined;
  const palette = { background: set.background, foreground: set.foreground };
  const screen = renderScreen(captured.sidecar, {
    cols: set.cols,
    palette,
    label: themeLabelOf(set),
    to: rows,
    trimBlank: true,
  });
  return { mode: set.mode, screen, palette, border: set.border };
}

export function showcaseOf(example: ExampleApp): ShowcaseEntry | undefined {
  return findShowcase(example.name);
}

export function loadExampleCapture(
  example: ExampleApp,
  options: CaptureOptions = {},
): ExampleCapture | undefined {
  const entry = showcaseOf(example);
  const prefix = entry?.frames ?? example.name;
  if (!hasModePair(prefix)) return undefined;
  const pair = loadModePair(prefix);
  const views = MODES.flatMap((mode) => viewOf(pair[mode], entry?.frame ?? 0, options.rows) ?? []);
  return { views, sample: pair.dark.sample || undefined };
}
