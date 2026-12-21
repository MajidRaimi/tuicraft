import type { ThemeTokens } from "../../themes/types.ts";
import { isRecord, toNumber, truncate } from "../resolve.ts";
import { spin } from "../spinner.ts";
import type { LeafBlock } from "../types.ts";

export interface BarSegments {
  before: string;
  fill: string;
  after: string;
}

const FULL = "━";
const HALF = "╸";
const PERCENT_WIDTH = 4;
const PERCENT_SCALE = 100;
const SEGMENT_MIN = 3;
const SEGMENT_SHARE = 5;

function rawProgress(value: unknown): unknown {
  return isRecord(value) ? (value.value ?? value.progress ?? value.percent) : value;
}

export function asFraction(value: unknown): number | undefined {
  const rawValue = rawProgress(value);
  const isPercentText = typeof rawValue === "string" && rawValue.trim().endsWith("%");
  const parsed = toNumber(isPercentText ? rawValue.trim().slice(0, -1) : rawValue);
  if (parsed === undefined) return undefined;
  const fraction = isPercentText || parsed > 1 ? parsed / PERCENT_SCALE : parsed;
  return Math.max(0, Math.min(1, fraction));
}

export function labelOf(value: unknown): string | undefined {
  return isRecord(value) && typeof value.label === "string" ? value.label : undefined;
}

export function determinateBar(fraction: number, width: number): BarSegments {
  const cells = fraction * width;
  const full = Math.floor(cells);
  const half = cells - full >= 0.5 && full < width ? HALF : "";
  return { before: "", fill: `${FULL.repeat(full)}${half}`, after: FULL.repeat(width - full - half.length) };
}

export function indeterminateBar(tick: number, width: number): BarSegments {
  const segment = Math.max(SEGMENT_MIN, Math.floor(width / SEGMENT_SHARE));
  const travel = Math.max(1, width - segment);
  const phase = tick % (travel * 2);
  const start = phase <= travel ? phase : travel * 2 - phase;
  return {
    before: FULL.repeat(start),
    fill: FULL.repeat(Math.min(segment, width)),
    after: FULL.repeat(Math.max(0, width - start - segment)),
  };
}

function statusColor(fraction: number | undefined, tokens: ThemeTokens): string {
  if (fraction === undefined) return tokens.textFaint;
  return fraction === 1 ? tokens.success : tokens.textStrong;
}

function Bar({ segments, color, tokens }: { segments: BarSegments; color: string; tokens: ThemeTokens }) {
  return (
    <text>
      <span fg={tokens.border}>{segments.before}</span>
      <span fg={color}>{segments.fill}</span>
      <span fg={tokens.border}>{segments.after}</span>
    </text>
  );
}

export const Progress: LeafBlock<"progress"> = ({ props, data, context }) => {
  const { tokens } = context.theme;
  const fraction = props.value ?? asFraction(data);
  const label = props.label ?? labelOf(data);
  const color = fraction === 1 ? tokens.success : tokens.accent;
  const status = fraction === undefined ? spin(context.tick) : `${Math.round(fraction * PERCENT_SCALE)}%`;
  const barWidth = Math.max(1, label ? context.width : context.width - PERCENT_WIDTH - 1);
  const segments =
    fraction === undefined ? indeterminateBar(context.tick, barWidth) : determinateBar(fraction, barWidth);
  const statusText = <text fg={statusColor(fraction, tokens)}>{status.padStart(PERCENT_WIDTH)}</text>;
  if (!label) {
    return (
      <box flexDirection="row" gap={1}>
        <Bar segments={segments} color={color} tokens={tokens} />
        {statusText}
      </box>
    );
  }
  return (
    <box flexDirection="column">
      <box flexDirection="row">
        <text fg={tokens.text}>{truncate(label, context.width - PERCENT_WIDTH - 1)}</text>
        <box flexGrow={1} />
        {statusText}
      </box>
      <Bar segments={segments} color={color} tokens={tokens} />
    </box>
  );
};
