import { stripVTControlCharacters } from "node:util";
import type { ThemeTokens } from "../../themes/types.ts";
import { asList, displayValue, isRecord, truncate } from "../resolve.ts";
import { spin } from "../spinner.ts";
import type { LeafBlock } from "../types.ts";

export interface LogLine {
  key: string;
  timestamp: string;
  message: string;
}

const DEFAULT_LINES = 10;
const MESSAGE_KEYS = ["line", "message", "msg", "text"] as const;
const TIMESTAMP =
  /^(\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:[.,]\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?\]?|\[?\d{2}:\d{2}:\d{2}(?:[.,]\d+)?\]?)\s+/;
const ERROR = /\b(error|err|fatal|panic|fail)\b/i;
const CLOCK = /\d{2}:\d{2}(?::\d{2})?/;
const COMPACT_BELOW = 60;
const WARNING = /\b(warn|warning|deprecated)\b/i;

function entryText(entry: unknown): string {
  if (!isRecord(entry)) return displayValue(entry);
  const message = MESSAGE_KEYS.map((key) => entry[key]).find((value) => typeof value === "string");
  return typeof message === "string" ? message : displayValue(entry);
}

export function asLogLines(value: unknown): string[] {
  const entries = typeof value === "string" ? value.split(/\r?\n/) : asList(value).map(entryText);
  const lines = entries.flatMap((entry) => entry.split(/\r?\n/));
  while (lines.length > 0 && lines.at(-1)?.trim() === "") lines.pop();
  return lines.map((line) => stripVTControlCharacters(line).replace(/\t/g, "  "));
}

export function splitTimestamp(line: string): { timestamp: string; message: string } {
  const match = TIMESTAMP.exec(line);
  return match
    ? { timestamp: match[1] ?? "", message: line.slice(match[0].length) }
    : { timestamp: "", message: line };
}

export function tail(lines: string[], count: number): LogLine[] {
  const start = Math.max(0, lines.length - count);
  return lines.slice(start).map((line, offset) => ({ key: `${start + offset}`, ...splitTimestamp(line) }));
}

export function compactStamp(timestamp: string, width: number): string {
  if (width >= COMPACT_BELOW) return timestamp;
  return CLOCK.exec(timestamp)?.[0] ?? timestamp;
}

function messageColor(message: string, tokens: ThemeTokens): string {
  if (ERROR.test(message)) return tokens.danger;
  return WARNING.test(message) ? tokens.warning : tokens.text;
}

function LogRow({ line, width, tokens }: { line: LogLine; width: number; tokens: ThemeTokens }) {
  const stamp = line.timestamp ? `${compactStamp(line.timestamp, width)} ` : "";
  const room = Math.max(0, width - stamp.length);
  return (
    <text>
      <span fg={tokens.textFaint}>{truncate(stamp, width)}</span>
      <span fg={messageColor(line.message, tokens)}>{truncate(line.message, room)}</span>
    </text>
  );
}

export const Log: LeafBlock<"log"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const lines = tail(asLogLines(data), props.lines ?? DEFAULT_LINES);
  if (lines.length === 0) {
    const waiting = source?.status === "loading";
    return (
      <text fg={tokens.textFaint}>
        {waiting ? `${spin(context.tick)} Waiting for output` : "No output yet"}
      </text>
    );
  }
  return (
    <box flexDirection="column">
      {lines.map((line) => (
        <LogRow key={line.key} line={line} width={context.width} tokens={tokens} />
      ))}
    </box>
  );
};
