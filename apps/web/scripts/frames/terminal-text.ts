import { parseAnsi, type TerminalLine, type TerminalStyle } from "../../src/shared/terminal/ansi";

const ESC = String.fromCharCode(27);
const BEL = String.fromCharCode(7);
const OSC_SEQUENCE = new RegExp(`${ESC}\\][^${BEL}${ESC}]*(?:${BEL}|${ESC}\\\\)`, "g");
const NON_SGR_CSI = new RegExp(`${ESC}\\[[0-9;:?]*[A-Za-ln-z]`, "g");
const LONE_ESCAPE = new RegExp(`${ESC}(?![[\\]]).?`, "g");

export const THEME_NAMES = ["Neutral", "Wavez", "Fuse", "Catppuccin", "Tokyo Night", "Gruvbox"] as const;

export const THEME_LABEL = new RegExp(`(?:${THEME_NAMES.join("|")})\\s*·\\s*(?:dark|light)`, "i");

export const TRUST_MARKERS = ['Allow "', "allow and run", "Keys unlock in a moment"] as const;

export function sanitizeAnsi(source: string): string {
  return source.replace(OSC_SEQUENCE, "").replace(NON_SGR_CSI, "").replace(LONE_ESCAPE, "");
}

export function parsePane(source: string): TerminalLine[] {
  return parseAnsi(sanitizeAnsi(source));
}

export function lineText(line: TerminalLine): string {
  return line.map((span) => span.text).join("");
}

export function plainText(source: string): string {
  return parsePane(source).map(lineText).join("\n");
}

export function isTrustScreen(source: string): boolean {
  const text = plainText(source);
  return TRUST_MARKERS.some((marker) => text.includes(marker));
}

function hexToRgb(color: string): string {
  const value = color.replace("#", "");
  return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16)).join(";");
}

function sgrFor(style: TerminalStyle): string {
  const codes: string[] = [];
  if (style.bold) codes.push("1");
  if (style.dim) codes.push("2");
  if (style.italic) codes.push("3");
  if (style.underline) codes.push("4");
  if (style.inverse) codes.push("7");
  if (style.strike) codes.push("9");
  if (style.fg) codes.push(`38;2;${hexToRgb(style.fg)}`);
  if (style.bg) codes.push(`48;2;${hexToRgb(style.bg)}`);
  return codes.length > 0 ? `${ESC}[0;${codes.join(";")}m` : `${ESC}[0m`;
}

export function emitLine(line: TerminalLine): string {
  const body = line.map((span) => `${sgrFor(span.style)}${span.text}`).join("");
  return line.length > 0 ? `${body}${ESC}[0m` : "";
}

export function emitLines(lines: TerminalLine[]): string {
  return lines.map(emitLine).join("\n");
}

export function trimTrailingBlankLines(lines: TerminalLine[]): TerminalLine[] {
  let end = lines.length;
  while (end > 0 && lineText(lines[end - 1] ?? []).trim() === "") end -= 1;
  return lines.slice(0, end);
}
