import type { CSSProperties, ReactNode } from "react";
import { parseAnsi, type TerminalSpan, type TerminalStyle } from "../ansi";

interface TerminalScreenProps {
  ansi: string;
  cols: number;
  rows: number;
  background: string;
  foreground: string;
  label: string;
}

const BRAILLE = [0x2800, 0x28ff] as const;
const MISSING_GLYPHS = new Set([0x2139, 0x2714, 0x2716]);

function needsCell(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return MISSING_GLYPHS.has(code) || (code >= BRAILLE[0] && code <= BRAILLE[1]);
}

function renderText(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let buffer = "";
  let index = 0;
  for (const char of text) {
    if (needsCell(char)) {
      if (buffer) parts.push(buffer);
      buffer = "";
      parts.push(
        <span key={`${keyPrefix}-${index}`} className="terminal-cell">
          {char}
        </span>,
      );
    } else {
      buffer += char;
    }
    index += 1;
  }
  if (buffer) parts.push(buffer);
  return parts;
}

function spanStyle(style: TerminalStyle, background: string, foreground: string): CSSProperties | undefined {
  const fg = style.inverse ? (style.bg ?? background) : style.fg;
  const bg = style.inverse ? (style.fg ?? foreground) : style.bg;
  const css: CSSProperties = {};
  const base = fg ?? foreground;
  if (style.dim) css.color = `color-mix(in srgb, ${base} 60%, ${bg ?? background})`;
  else if (fg) css.color = fg;
  if (bg) css.backgroundColor = bg;
  if (style.bold) css.fontWeight = 700;
  if (style.italic) css.fontStyle = "italic";
  if (style.underline || style.strike) {
    css.textDecorationLine = [style.underline ? "underline" : "", style.strike ? "line-through" : ""]
      .join(" ")
      .trim();
  }
  return Object.keys(css).length > 0 ? css : undefined;
}

function Span({
  span,
  id,
  background,
  foreground,
}: {
  span: TerminalSpan;
  id: string;
  background: string;
  foreground: string;
}) {
  return <span style={spanStyle(span.style, background, foreground)}>{renderText(span.text, id)}</span>;
}

export function TerminalScreen({ ansi, cols, rows, background, foreground, label }: TerminalScreenProps) {
  const parsed = parseAnsi(ansi).slice(0, rows);
  const lines = Array.from({ length: rows }, (_, row) => ({
    id: `row-${row}`,
    spans: (parsed[row] ?? []).map((span, column) => ({ id: `${row}-${column}`, span })),
  }));
  const style = {
    "--cols": cols,
    background,
    color: foreground,
  } as CSSProperties;
  return (
    <pre role="img" aria-label={label} className="terminal-screen font-mono" style={style}>
      {lines.map((line) => (
        <span key={line.id} className="block min-h-[1lh]">
          {line.spans.map(({ id, span }) => (
            <Span key={id} span={span} id={id} background={background} foreground={foreground} />
          ))}
        </span>
      ))}
    </pre>
  );
}
