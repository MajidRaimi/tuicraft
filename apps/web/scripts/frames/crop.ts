import type { TerminalLine } from "../../src/shared/terminal/ansi";
import { localPrivatePatterns } from "./private-patterns";
import { lineText } from "./terminal-text";

export const PRIVATE_PATTERNS: readonly RegExp[] = [
  /\/home\//,
  /\/Users\//,
  ...localPrivatePatterns(),
  /claude-tmp|scratchpad/,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
];

export const PERMISSION_MODE_ROW = /bypass permissions|shift\+tab to cycle/i;

const ACCOUNT_PATTERNS: readonly RegExp[] = [
  /login expires|run \/login|\/logout/i,
  /You've got mail|\/letter to open/i,
  /more notices? hidden/i,
  /focus-events/i,
  /\b\d+% (?:used|of your)|session limit|weekly limit|usage limit|resets (?:at|in)|API Usage Billing/i,
  /\bClaude (?:Pro|Max|Ultra|Team|Enterprise)\b(?! Code)/,
  PERMISSION_MODE_ROW,
];

const PLAN_SUFFIX = / · Claude (?:Pro|Max|Ultra|Team|Enterprise)\b/;
const RULE_LINE = /^─{20,}$/;

export function redactInLine(line: TerminalLine, pattern: RegExp): TerminalLine {
  return line.map((span) => ({ ...span, text: span.text.replace(pattern, "") }));
}

function isDropped(line: TerminalLine): boolean {
  const text = lineText(line);
  return [...PRIVATE_PATTERNS, ...ACCOUNT_PATTERNS].some((pattern) => pattern.test(text));
}

function inputBoxTop(lines: TerminalLine[]): number {
  const rules = lines.flatMap((line, index) => (RULE_LINE.test(lineText(line).trim()) ? [index] : []));
  return rules.length >= 2 ? (rules.at(-2) ?? lines.length) : lines.length;
}

export interface CropResult {
  lines: TerminalLine[];
  dropped: number;
}

export function cropAgentPane(source: TerminalLine[]): CropResult {
  const redacted = source.map((line) => redactInLine(line, PLAN_SUFFIX));
  const anchor = inputBoxTop(redacted);
  const above = redacted.slice(0, anchor).filter((line) => !isDropped(line));
  const below = redacted.slice(anchor).filter((line) => !isDropped(line));
  const dropped = source.length - above.length - below.length;
  const padding: TerminalLine[] = Array.from({ length: dropped }, () => []);
  return { lines: [...above, ...padding, ...below], dropped };
}

export function containsPrivateText(text: string): RegExp | undefined {
  return PRIVATE_PATTERNS.find((pattern) => pattern.test(text));
}
