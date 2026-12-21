import { xtermColor } from "./palette";

export interface TerminalStyle {
  fg?: string | undefined;
  bg?: string | undefined;
  bold?: boolean | undefined;
  dim?: boolean | undefined;
  italic?: boolean | undefined;
  underline?: boolean | undefined;
  inverse?: boolean | undefined;
  strike?: boolean | undefined;
}

export interface TerminalSpan {
  text: string;
  style: TerminalStyle;
}

export type TerminalLine = TerminalSpan[];

export class AnsiParseError extends Error {
  override name = "AnsiParseError";
}

const ESCAPE = "\u001b";

const FLAG_CODES: Record<number, Partial<TerminalStyle>> = {
  1: { bold: true },
  2: { dim: true },
  3: { italic: true },
  4: { underline: true },
  7: { inverse: true },
  9: { strike: true },
  21: { underline: true },
  22: { bold: false, dim: false },
  23: { italic: false },
  24: { underline: false },
  27: { inverse: false },
  29: { strike: false },
  39: { fg: undefined },
  49: { bg: undefined },
};

const IGNORED_CODES = new Set([5, 6, 25]);

function hex(value: number): string {
  return value.toString(16).padStart(2, "0");
}

function rgb(red: number, green: number, blue: number): string {
  return `#${hex(red)}${hex(green)}${hex(blue)}`;
}

interface ExtendedColor {
  color: string;
  consumed: number;
}

function readExtendedColor(params: number[], index: number): ExtendedColor {
  const kind = params[index + 1];
  if (kind === 2) {
    const [red = 0, green = 0, blue = 0] = params.slice(index + 2, index + 5);
    return { color: rgb(red, green, blue), consumed: 5 };
  }
  if (kind === 5) return { color: xtermColor(params[index + 2] ?? 0), consumed: 3 };
  throw new AnsiParseError(`unsupported extended color mode ${String(kind)}`);
}

function basicColor(code: number): Partial<TerminalStyle> | null {
  if (code >= 30 && code <= 37) return { fg: xtermColor(code - 30) };
  if (code >= 40 && code <= 47) return { bg: xtermColor(code - 40) };
  if (code >= 90 && code <= 97) return { fg: xtermColor(code - 90 + 8) };
  if (code >= 100 && code <= 107) return { bg: xtermColor(code - 100 + 8) };
  return null;
}

interface SgrStep {
  style: TerminalStyle;
  consumed: number;
}

function applyCode(style: TerminalStyle, params: number[], index: number): SgrStep {
  const code = params[index] ?? 0;
  if (code === 0) return { style: {}, consumed: 1 };
  if (code === 38 || code === 48) {
    const { color, consumed } = readExtendedColor(params, index);
    return { style: code === 38 ? { ...style, fg: color } : { ...style, bg: color }, consumed };
  }
  const change = FLAG_CODES[code] ?? basicColor(code);
  if (change) return { style: { ...style, ...change }, consumed: 1 };
  if (IGNORED_CODES.has(code)) return { style, consumed: 1 };
  throw new AnsiParseError(`unsupported SGR code ${code}`);
}

function applyColonGroup(style: TerminalStyle, group: string): TerminalStyle {
  const parts = group.split(":").map((part) => (part === "" ? 0 : Number(part)));
  const [code, mode] = parts;
  if (code === 4) return { ...style, underline: mode !== 0 };
  if ((code === 38 || code === 48) && (mode === 2 || mode === 5)) {
    const [red = 0, green = 0, blue = 0] = parts.slice(-3);
    const color = mode === 2 ? rgb(red, green, blue) : xtermColor(parts[2] ?? 0);
    return code === 38 ? { ...style, fg: color } : { ...style, bg: color };
  }
  throw new AnsiParseError(`unsupported SGR group ${group}`);
}

export function applySgr(style: TerminalStyle, raw: string): TerminalStyle {
  const groups = raw === "" ? ["0"] : raw.split(";");
  let next = style;
  let index = 0;
  while (index < groups.length) {
    const group = groups[index] ?? "0";
    if (group.includes(":")) {
      next = applyColonGroup(next, group);
      index += 1;
      continue;
    }
    const params = groups.slice(index).map((part) => (part === "" || part.includes(":") ? 0 : Number(part)));
    const step = applyCode(next, params, 0);
    next = step.style;
    index += step.consumed;
  }
  return next;
}

function pushText(line: TerminalLine, text: string, style: TerminalStyle): void {
  if (text === "") return;
  const last = line.at(-1);
  if (last && sameStyle(last.style, style)) last.text += text;
  else line.push({ text, style });
}

function sameStyle(left: TerminalStyle, right: TerminalStyle): boolean {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]) as Set<keyof TerminalStyle>;
  for (const key of keys) {
    if (left[key] !== right[key]) return false;
  }
  return true;
}

function readSequence(source: string, start: number): { params: string; end: number } {
  if (source[start + 1] !== "[") throw new AnsiParseError(`unsupported escape at offset ${start}`);
  let cursor = start + 2;
  while (cursor < source.length && /[0-9;:]/.test(source[cursor] ?? "")) cursor += 1;
  if (source[cursor] !== "m") throw new AnsiParseError(`unsupported CSI sequence at offset ${start}`);
  return { params: source.slice(start + 2, cursor), end: cursor + 1 };
}

export function parseAnsi(source: string): TerminalLine[] {
  const lines: TerminalLine[] = [];
  let style: TerminalStyle = {};
  for (const rawLine of source.replace(/\r/g, "").split("\n")) {
    const line: TerminalLine = [];
    let cursor = 0;
    while (cursor < rawLine.length) {
      const escapeAt = rawLine.indexOf(ESCAPE, cursor);
      if (escapeAt === -1) {
        pushText(line, rawLine.slice(cursor), style);
        break;
      }
      pushText(line, rawLine.slice(cursor, escapeAt), style);
      const { params, end } = readSequence(rawLine, escapeAt);
      style = applySgr(style, params);
      cursor = end;
    }
    lines.push(line);
  }
  return lines;
}

export function lineWidth(line: TerminalLine): number {
  return line.reduce((width, span) => width + [...span.text].length, 0);
}
