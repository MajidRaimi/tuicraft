import type { ColorMode } from "../../src/shared/terminal/types";
import { pressKey, typeLine } from "./tmux";

export interface Panes {
  agent: string;
  sidecar: string;
}

export interface Step {
  caption: string;
  settle: number;
  hold: number;
  action?: (panes: Panes) => void;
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

const approveTrust = ({ sidecar }: Panes) => pressKey(sidecar, "y");

const PUSHED_STEPS = JSON.stringify([
  { title: "Read the current auth flow", status: "done" },
  { title: "Add the OAuth provider", status: "done" },
  { title: "Migrate existing sessions", status: "active" },
]);

export function heroSteps(): Step[] {
  return [
    {
      caption: "The agent runs tuicraft open. The sidecar lists what the app will run and asks once.",
      settle: 900,
      hold: 3200,
    },
    {
      caption: "You press Y. Sources start: the clock runs date every second.",
      settle: 1600,
      hold: 1300,
      action: approveTrust,
    },
    { caption: "You press Y. Sources start: the clock runs date every second.", settle: 1000, hold: 1300 },
    {
      caption: "The agent runs tuicraft push. The plan updates in place.",
      settle: 1800,
      hold: 1600,
      action: ({ agent }) => typeLine(agent, `tuicraft push steps '${PUSHED_STEPS}'`),
    },
    { caption: "The agent runs tuicraft push. The plan updates in place.", settle: 1000, hold: 1600 },
    {
      caption: "You press Y on the approve block. The answer is typed into the agent's pane.",
      settle: 1800,
      hold: 4200,
      action: ({ sidecar }) => pressKey(sidecar, "y"),
    },
  ];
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
