export type ColorMode = "light" | "dark";

export interface CapturedFrame {
  caption: string;
  hold: number;
  sidecar: string;
  agent?: string | undefined;
}

export interface FrameSet {
  id: string;
  example: string;
  theme: string;
  themeName: string;
  mode: ColorMode;
  cols: number;
  rows: number;
  agentCols?: number | undefined;
  command: string;
  background: string;
  foreground: string;
  border: string;
  sample?: string | undefined;
  capturedAt: string;
  frames: CapturedFrame[];
}
