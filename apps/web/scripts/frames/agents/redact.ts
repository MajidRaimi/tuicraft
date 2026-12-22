import type { TerminalLine } from "../../../src/shared/terminal/ansi";
import { PRIVATE_PATTERNS } from "../crop";
import { lineText } from "../terminal-text";
import { type AgentProfile, FORBIDDEN_TEXT } from "./profiles";

interface Range {
  start: number;
  end: number;
}

function matchRanges(text: string, pattern: RegExp): Range[] {
  const global = pattern.global ? pattern : new RegExp(pattern.source, `${pattern.flags}g`);
  return [...text.matchAll(global)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }));
}

function blankRanges(line: TerminalLine, ranges: Range[]): TerminalLine {
  if (ranges.length === 0) return line;
  let offset = 0;
  return line.map((span) => {
    const chars = [...span.text];
    const start = offset;
    offset += span.text.length;
    let index = start;
    const text = chars
      .map((char) => {
        const at = index;
        index += char.length;
        return ranges.some((range) => at >= range.start && at < range.end) ? " ".repeat(char.length) : char;
      })
      .join("");
    return { ...span, text };
  });
}

function blankInLine(line: TerminalLine, patterns: readonly RegExp[]): TerminalLine {
  const text = lineText(line);
  return blankRanges(
    line,
    patterns.flatMap((pattern) => matchRanges(text, pattern)),
  );
}

export function forbiddenMatch(text: string, extra: readonly RegExp[] = []): RegExp | undefined {
  return [...PRIVATE_PATTERNS, ...FORBIDDEN_TEXT, ...extra].find((pattern) => pattern.test(text));
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function modelPatterns(model: string): RegExp[] {
  return model
    .split("/")
    .flatMap((part) => [part, ...part.split(/[-_ ]/)])
    .filter((part) => part.length >= 3 && /[a-z]/i.test(part))
    .map((part) => new RegExp(`\\b${escapeRegExp(part).replace(/[-_ ]/g, "[-_ ]?")}\\b`, "i"));
}

function blankSidebar(line: TerminalLine, profile: AgentProfile, paneWidth: number): TerminalLine {
  const { sidebar } = profile;
  if (!sidebar || paneWidth < sidebar.minPaneWidth) return line;
  return blankRanges(line, [{ start: sidebar.fromColumn, end: Number.POSITIVE_INFINITY }]);
}

export function redactAgentLines(
  lines: TerminalLine[],
  profile: AgentProfile,
  paneWidth: number,
  extra: RegExp[],
): TerminalLine[] {
  const drop = [...profile.dropRows, ...extra];
  return lines.map((line) => {
    const blanked = blankInLine(blankSidebar(line, profile, paneWidth), profile.blankInLine);
    return forbiddenMatch(lineText(blanked), drop) ? [] : blanked;
  });
}

export function redactSidecarLines(lines: TerminalLine[], extra: RegExp[]): TerminalLine[] {
  return lines.map((line) => (forbiddenMatch(lineText(line), extra) ? [] : line));
}
