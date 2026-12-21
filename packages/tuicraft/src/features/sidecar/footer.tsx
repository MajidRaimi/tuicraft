import { cellWidth, clipCells } from "../blocks/grid/width.ts";
import type { ThemeTokens } from "../themes/types.ts";

export const FOOTER_HINT = "tab focus · [ ] apps · ctrl+w close";

const GAP = 2;

export interface FooterLayout {
  status: string;
  hint: string;
}

export function footerLayout(status: string, width: number): FooterLayout {
  const usable = Math.max(0, width);
  if (!status) return { status: "", hint: clipCells(FOOTER_HINT, usable) };
  const withHint = usable - cellWidth(FOOTER_HINT) - GAP;
  if (cellWidth(status) <= withHint) return { status, hint: FOOTER_HINT };
  return { status: clipCells(status, usable), hint: "" };
}

interface FooterProps {
  status: string;
  statusColor: string;
  width: number;
  tokens: ThemeTokens;
}

export function Footer({ status, statusColor, width, tokens }: FooterProps) {
  const layout = footerLayout(status, width);
  return (
    <box flexDirection="row" flexShrink={0}>
      <text fg={statusColor}>{layout.status}</text>
      <box flexGrow={1} />
      <text fg={tokens.textFaint}>{layout.hint}</text>
    </box>
  );
}
