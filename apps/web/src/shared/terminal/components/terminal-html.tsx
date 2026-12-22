import type { CSSProperties, ReactNode } from "react";
import { KEYBOARD_SCROLL_TAB_INDEX } from "../../ui/keyboard-scroll";
import { RawHtml } from "../../ui/raw-html";
import type { TerminalPalette } from "../render-html";

interface TerminalHtmlProps {
  html: string;
  cols: number;
  palette: TerminalPalette;
  label: string;
  className?: string | undefined;
  scrollable?: boolean | undefined;
  style?: CSSProperties | undefined;
  children?: ReactNode;
}

export function TerminalHtml({
  html,
  cols,
  palette,
  label,
  className,
  scrollable = false,
  style,
  children,
}: TerminalHtmlProps) {
  const vars = {
    "--cols": cols,
    "--term-bg": palette.background,
    "--term-fg": palette.foreground,
    ...style,
  } as CSSProperties;
  return (
    <div
      className={["term", className].filter(Boolean).join(" ")}
      style={vars}
      role="img"
      aria-label={label}
      tabIndex={scrollable ? KEYBOARD_SCROLL_TAB_INDEX : undefined}
    >
      <RawHtml as="pre" className="term-pre" html={html} />
      {children}
    </div>
  );
}
