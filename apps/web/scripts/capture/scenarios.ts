import type { ColorMode } from "../../src/shared/terminal/types";
import { TRUST_MARKERS } from "../frames/terminal-text";
import { plainPane, pressKey, waitUntil } from "./tmux";

export interface Panes {
  agent: string;
  sidecar: string;
}

export interface Step {
  caption: string;
  settle: number;
  hold: number;
  trust?: boolean | undefined;
  expect?: string | undefined;
  action?: ((panes: Panes) => void | Promise<void>) | undefined;
}

export interface Workspace {
  repo: string;
  pkg: string;
  scratch: string;
  incidentPort: number;
}

export interface Scenario {
  id: string;
  example: string;
  mode: ColorMode;
  theme?: string | undefined;
  cwd: string;
  spec: string;
  cols: number;
  rows: number;
  agentCols: number;
  withAgent: boolean;
  sample?: string | undefined;
  prepare?: (() => void) | undefined;
  steps: Step[];
}

const TRUST_CLEARED_TIMEOUT_MS = 10_000;

export async function approveTrust({ sidecar }: Panes): Promise<void> {
  if (!plainPane(sidecar).includes('Allow "')) return;
  pressKey(sidecar, "y");
  await waitUntil(
    () => !TRUST_MARKERS.some((marker) => plainPane(sidecar).includes(marker)),
    TRUST_CLEARED_TIMEOUT_MS,
    "the trust screen to close after Y",
  );
}

export function galleryStep(settle: number): Step[] {
  return [{ caption: "", settle, hold: 0, action: approveTrust }];
}

export function twoFrames(settle: number, gap: number): Step[] {
  return [
    { caption: "", settle, hold: 1600, action: approveTrust },
    { caption: "", settle: gap, hold: 1600 },
  ];
}
