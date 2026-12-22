import type { TerminalPalette } from "@/shared/terminal/render-html";

export interface HeroCue {
  pressY: boolean;
  answer: boolean;
}

export interface HeroFrame {
  caption: string;
  hold: number;
  agentCols: number;
  sidecarCols: number;
  agent: number[];
  sidecar: number[];
  cue: HeroCue;
}

export interface HeroReel {
  rows: string[];
  frames: HeroFrame[];
  poster: number;
  agentLabel: string;
  agentPalette: TerminalPalette;
  sidecarPalette: TerminalPalette;
  rowCount: number;
}

export interface HeroView {
  frame: number;
  sidecarIn: boolean;
  keyDown: boolean;
  keyVisible: boolean;
  flash: { from: number; to: number } | null;
}
