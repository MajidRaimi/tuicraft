import { parseAnsi, type TerminalLine, type TerminalSpan, type TerminalStyle } from "./ansi";
import type { FrameSet } from "./types";

export class ThemeLabelError extends Error {
  override name = "ThemeLabelError";
}

export interface TerminalPalette {
  background: string;
  foreground: string;
}

export interface RenderedScreen {
  html: string;
  lines: string[];
  cols: number;
  rows: number;
  filledRows: number;
}

export interface ScreenOptions {
  cols: number;
  palette: TerminalPalette;
  label?: string | undefined;
  from?: number | undefined;
  to?: number | undefined;
  trimBlank?: boolean | undefined;
}

const CELL_GLYPHS = new Set(["ℹ", "⎿", "⏵", "✻", "✔", "✖", "⏺", "⎯"]);
const BRAILLE_START = 0x2800;
const BRAILLE_END = 0x28ff;
const THEME_NAMES = ["Neutral", "Wavez", "Fuse", "Catppuccin", "Tokyo Night", "Gruvbox"] as const;
const LABEL_PATTERN = new RegExp(`(?:${THEME_NAMES.join("|")})\\s*·\\s*(?:dark|light)`, "i");
const ESC = String.fromCharCode(27);
const BEL = String.fromCharCode(7);
const OSC_SEQUENCE = new RegExp(`${ESC}\\][^${BEL}${ESC}]*(?:${BEL}|${ESC}\\\\)`, "g");
const NON_SGR_CSI = new RegExp(`${ESC}\\[[0-9;:?]*[A-Za-ln-z]`, "g");
const LONE_ESCAPE = new RegExp(`${ESC}(?![[\\]])`, "g");

export function sanitizeAnsi(source: string): string {
  return source.replace(OSC_SEQUENCE, "").replace(NON_SGR_CSI, "").replace(LONE_ESCAPE, "");
}

const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function needsCell(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return CELL_GLYPHS.has(char) || (code >= BRAILLE_START && code <= BRAILLE_END);
}

function glyphs(text: string): string {
  let out = "";
  for (const char of text)
    out += needsCell(char) ? `<i class="tg">${escapeHtml(char)}</i>` : escapeHtml(char);
  return out;
}

export const plainOf = (line: TerminalLine): string => line.map((span) => span.text).join("");

export function themeLabelOf(set: Pick<FrameSet, "themeName" | "mode">): string {
  return `${set.themeName} · ${set.mode}`;
}

function blankRange(line: TerminalLine, start: number, length: number): TerminalLine {
  let offset = 0;
  return line.map((span) => {
    const chars = [...span.text];
    const next = chars.map((char, index) => {
      const at = offset + index;
      return at >= start && at < start + length ? " " : char;
    });
    offset += chars.length;
    return { ...span, text: next.join("") };
  });
}

export function stripLabel(lines: TerminalLine[], label: string): TerminalLine[] {
  const width = [...label].length;
  return lines.map((line) => {
    const plain = plainOf(line);
    const index = plain.indexOf(label);
    if (index < 0) return line;
    return blankRange(line, [...plain.slice(0, index)].length, width);
  });
}

function cropColumns(line: TerminalLine, cols: number): TerminalLine {
  const out: TerminalSpan[] = [];
  let used = 0;
  for (const span of line) {
    if (used >= cols) break;
    const take = [...span.text].slice(0, cols - used);
    used += take.length;
    out.push({ ...span, text: take.join("") });
  }
  return out;
}

function trimRight(line: TerminalLine): TerminalLine {
  const copy = line.map((span) => ({ ...span }));
  for (let index = copy.length - 1; index >= 0; index--) {
    const span = copy[index];
    if (!span || span.style.bg || span.style.inverse) break;
    span.text = span.text.replace(/\s+$/, "");
    if (span.text) break;
  }
  return copy;
}

function mix(color: string, toward: string, share: number): string {
  const parse = (value: string) => [1, 3, 5].map((at) => Number.parseInt(value.slice(at, at + 2), 16));
  const [a, b] = [parse(color), parse(toward)];
  return `#${a
    .map((channel, index) =>
      Math.round(channel * share + (b[index] ?? 0) * (1 - share))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function styleOf(style: TerminalStyle, { background, foreground }: TerminalPalette): string {
  let fg = style.inverse ? (style.bg ?? background) : style.fg;
  const bg = style.inverse ? (style.fg ?? foreground) : style.bg;
  if (style.dim) fg = mix(fg ?? foreground, bg ?? background, 0.6);
  const css: string[] = [];
  if (fg) css.push(`color:${fg}`);
  if (bg) css.push(`background:${bg}`);
  if (style.bold) css.push("font-weight:700");
  if (style.italic) css.push("font-style:italic");
  const decoration = [style.underline ? "underline" : "", style.strike ? "line-through" : ""]
    .join(" ")
    .trim();
  if (decoration) css.push(`text-decoration:${decoration}`);
  return css.join(";");
}

function lineHtml(line: TerminalLine, palette: TerminalPalette): string {
  const body = line
    .map((span) => {
      if (!span.text) return "";
      const css = styleOf(span.style, palette);
      return css ? `<span style="${css}">${glyphs(span.text)}</span>` : glyphs(span.text);
    })
    .join("");
  return `<span class="tl">${body || " "}</span>`;
}

function assertNoLabel(lines: TerminalLine[]): void {
  for (const line of lines) {
    const match = plainOf(line).match(LABEL_PATTERN);
    if (match) throw new ThemeLabelError(`a theme label survived in a rendered frame: "${match[0]}"`);
  }
}

export function lastFilledRow(lines: TerminalLine[]): number {
  return lines.findLastIndex((line) => plainOf(line).trim() !== "") + 1;
}

export function renderScreen(ansi: string, options: ScreenOptions): RenderedScreen {
  const parsed = parseAnsi(sanitizeAnsi(ansi));
  const labelled = options.label ? stripLabel(parsed, options.label) : parsed;
  let lines = labelled
    .slice(options.from ?? 0, options.to)
    .map((line) => trimRight(cropColumns(line, options.cols)));
  if (options.trimBlank) {
    while (lines.length && !plainOf(lines[0] ?? []).trim()) lines = lines.slice(1);
    lines = lines.slice(0, lastFilledRow(lines));
  }
  assertNoLabel(lines);
  const html = lines.map((line) => lineHtml(line, options.palette));
  return {
    html: html.join(""),
    lines: html,
    cols: options.cols,
    rows: lines.length,
    filledRows: lastFilledRow(lines),
  };
}
