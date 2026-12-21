import type { z } from "zod";
import type { nodeStatus } from "../../spec/schema.ts";
import type { ThemeTokens } from "../../themes/types.ts";
import { spin } from "../spinner.ts";

export type NodeStatus = z.infer<typeof nodeStatus>;

export interface StatusMark {
  icon: string;
  color: string;
}

export const PULSE = ["●", "◉", "○", "◉"] as const;
export const MARK_CELLS = 2;
const PULSE_SLOWDOWN = 3;

export const pulse = (tick: number): string => PULSE[Math.floor(tick / PULSE_SLOWDOWN) % PULSE.length] ?? "●";

export function statusMark(status: NodeStatus | undefined, tick: number, tokens: ThemeTokens): StatusMark {
  switch (status) {
    case "working":
      return { icon: spin(tick), color: tokens.working };
    case "waiting":
      return { icon: pulse(tick), color: tokens.waiting };
    case "done":
      return { icon: "✓", color: tokens.success };
    case "failed":
      return { icon: "✕", color: tokens.danger };
    case "idle":
      return { icon: "●", color: tokens.idle };
    default:
      return { icon: "○", color: tokens.textFaint };
  }
}

export function statusLabelColor(status: NodeStatus | undefined, tokens: ThemeTokens): string {
  return status === undefined || status === "idle" ? tokens.text : tokens.textStrong;
}
