import type { TerminalPalette } from "@/shared/terminal/render-html";
import type { LogoKey } from "../logos/logos";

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

export interface HeroRun {
  id: string;
  logo: LogoKey;
  reel: HeroReel;
  note: string;
}

export interface HeroView {
  frame: number;
  sidecarIn: boolean;
  keyDown: boolean;
  keyVisible: boolean;
  flash: { from: number; to: number } | null;
}
