import type { ColorMode } from "../../../src/shared/terminal/types";
import type { PaneInfo } from "./session";

export const MARKERS = [
  "prompt-typed",
  "prompt-sent",
  "sidecar-opened",
  "trust-armed",
  "trust-approved",
  "approve-ready",
  "approve-pressed",
  "answer-landed",
  "steps-done",
] as const;

export type Marker = (typeof MARKERS)[number];

export interface RawPane extends PaneInfo {
  ansi: string;
}

export interface RawSample {
  at: number;
  panes: RawPane[];
}

export interface RawMeta {
  mode: ColorMode;
  cols: number;
  rows: number;
  intervalMs: number;
  prompt: string;
  startedAt: string;
  markers: Partial<Record<Marker, number>>;
}

export const SAMPLES_FILE = "samples.jsonl";
export const META_FILE = "meta.json";
