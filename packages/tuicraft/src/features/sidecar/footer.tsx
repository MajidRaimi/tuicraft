import { cellWidth, clipCells } from "../blocks/grid/width.ts";
import type { ThemeTokens } from "../themes/types.ts";

export const KEY_HINT = "tab focus · ctrl+w close";
export const SWITCH_HINT = "[ ] apps";

const GAP = 2;

export interface FooterLayout {
  status: string;
  hint: string;
}

export function footerHint(count: number, active: number): string {
  if (count < 2) return KEY_HINT;
  return `${active + 1}/${count} ${SWITCH_HINT} · ${KEY_HINT}`;
}

export function footerLayout(status: string, hint: string, width: number): FooterLayout {
  const usable = Math.max(0, width);
  if (!status) return { status: "", hint: clipCells(hint, usable) };
  const withHint = usable - cellWidth(hint) - GAP;
  if (cellWidth(status) <= withHint) return { status, hint };
  return { status: clipCells(status, usable), hint: "" };
}

interface FooterProps {
  status: string;
  statusColor: string;
  hint: string;
  width: number;
  tokens: ThemeTokens;
}

export function Footer({ status, statusColor, hint, width, tokens }: FooterProps) {
  const layout = footerLayout(status, hint, width);
  return (
    <box flexDirection="row" flexShrink={0}>
      <text fg={statusColor}>{layout.status}</text>
      <box flexGrow={1} />
      <text fg={tokens.textFaint}>{layout.hint}</text>
    </box>
  );
}
