import type { CapturedFrame, FrameSet } from "../../src/shared/terminal/types";

export type HeroBeatId = "writes-plan" | "sidecar-opens" | "user-presses-y" | "answer-lands" | "steps-tick";

export interface HeroBeat {
  id: HeroBeatId;
  caption: string;
  start: number;
  end: number;
}

export interface Keypress {
  key: string;
  pane: "sidecar" | "agent";
  frame: number;
}

export interface PaneColors {
  background: string;
  foreground: string;
}

export interface SequenceFrame extends CapturedFrame {
  agent: string;
  beat: HeroBeatId;
  at: number;
  agentCols: number;
  sidecarCols: number;
}

export interface Observed {
  happened: HeroBeatId[];
  ticked: boolean;
  doneCounts: string[];
  answerSeenInPrompt: boolean;
  notes: string;
}

export interface SequenceFrameSet extends FrameSet {
  kind: "sequence";
  agentCols: number;
  window: { cols: number; rows: number };
  agentLabel: string;
  agentColors: PaneColors;
  intervalMs: number;
  durationMs: number;
  posterFrame: number;
  beats: HeroBeat[];
  keypresses: Keypress[];
  observed: Observed;
  frames: SequenceFrame[];
}
