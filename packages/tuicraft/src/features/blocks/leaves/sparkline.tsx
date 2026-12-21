import {
  asList,
  asNumbers,
  formatNumber,
  isRecord,
  placeholderText,
  toNumber,
  truncate,
} from "../resolve.ts";
import type { LeafBlock } from "../types.ts";

const BARS = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];
const FLAT_LEVEL = 3;

function pointOf(value: unknown): number | undefined {
  if (isRecord(value)) return toNumber(value.value ?? value.y);
  return toNumber(value);
}

export function asSeries(value: unknown): number[] {
  if (typeof value === "string") return asNumbers(value);
  return asList(value).flatMap((entry) => pointOf(entry) ?? []);
}

export function sparkline(values: number[]): string {
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  return values
    .map((value) => (range === 0 ? FLAT_LEVEL : Math.round(((value - min) / range) * (BARS.length - 1))))
    .map((level) => BARS[level] ?? BARS[FLAT_LEVEL])
    .join("");
}

export interface SeriesSummary {
  min: number;
  max: number;
  last: number;
}

export function summarize(values: number[]): SeriesSummary | undefined {
  const last = values.at(-1);
  if (last === undefined) return undefined;
  return { min: Math.min(...values), max: Math.max(...values), last };
}

export const Sparkline: LeafBlock<"sparkline"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const series = props.values ?? asSeries(data);
  const visible = series.slice(-Math.max(1, context.width));
  const summary = summarize(visible);
  const header = props.label ? (
    <text fg={tokens.textMuted}>{truncate(props.label, context.width)}</text>
  ) : null;
  if (!summary) {
    return (
      <box flexDirection="column">
        {header}
        <text fg={tokens.textFaint}>{placeholderText(source, context.tick, "No values yet")}</text>
      </box>
    );
  }
  const bars = sparkline(visible);
  return (
    <box flexDirection="column">
      {header}
      <text>
        <span fg={tokens.accent}>{bars.slice(0, -1)}</span>
        <span fg={tokens.accentStrong}>{bars.slice(-1)}</span>
      </text>
      <text>
        <span fg={tokens.textFaint}>min </span>
        <span fg={tokens.text}>{formatNumber(summary.min)}</span>
        <span fg={tokens.textFaint}> max </span>
        <span fg={tokens.text}>{formatNumber(summary.max)}</span>
        <span fg={tokens.textFaint}> last </span>
        <span fg={tokens.textStrong}>
          <strong>{formatNumber(summary.last)}</strong>
        </span>
      </text>
    </box>
  );
};
