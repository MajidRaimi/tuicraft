import type { LeafProps } from "../../spec/schema.ts";
import type { ThemeTokens } from "../../themes/types.ts";
import { asList, displayValue, formatNumber, isRecord, placeholderText, truncate } from "../resolve.ts";
import type { LeafBlock } from "../types.ts";

type StatItem = NonNullable<LeafProps<"stats">["items"]>[number];
type Tone = NonNullable<StatItem["tone"]>;
type Trend = NonNullable<StatItem["trend"]>;

const TILE_MIN = 18;
const TILE_GAP = 1;
const TILE_CHROME = 4;
const TONES = new Set<string>(["neutral", "info", "success", "warning", "danger", "accent"]);
const TRENDS: Record<Trend, string> = { up: "↑", down: "↓", flat: "→" };

function statValue(value: unknown): StatItem["value"] {
  return typeof value === "number" ? value : displayValue(value);
}

function asStatItem(value: unknown): StatItem | undefined {
  if (!isRecord(value) || typeof value.label !== "string") return undefined;
  const tone = typeof value.tone === "string" && TONES.has(value.tone) ? (value.tone as Tone) : undefined;
  const trend = typeof value.trend === "string" && value.trend in TRENDS ? (value.trend as Trend) : undefined;
  return {
    label: value.label,
    value: statValue(value.value),
    ...(tone ? { tone } : {}),
    ...(trend ? { trend } : {}),
  };
}

function namedStat(label: string, entry: unknown): StatItem {
  const detailed = isRecord(entry) ? asStatItem({ label, ...entry }) : undefined;
  return detailed ?? { label, value: statValue(entry) };
}

export function asStatItems(value: unknown): StatItem[] {
  if (Array.isArray(value)) return asList(value).flatMap((entry) => asStatItem(entry) ?? []);
  if (!isRecord(value)) return [];
  return Object.entries(value).map(([label, entry]) => namedStat(label, entry));
}

export function tileGrid(count: number, width: number): { perRow: number; tileWidth: number } {
  const perRow = Math.max(1, Math.min(count, Math.floor((width + TILE_GAP) / (TILE_MIN + TILE_GAP))));
  return { perRow, tileWidth: Math.floor((width - TILE_GAP * (perRow - 1)) / perRow) };
}

function chunk<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, index * size + size),
  );
}

function toneColor(tone: Tone | undefined, tokens: ThemeTokens): string {
  if (!tone || tone === "neutral") return tokens.textStrong;
  return tone === "accent" ? tokens.accent : tokens[tone];
}

function trendColor(trend: Trend, tokens: ThemeTokens): string {
  if (trend === "flat") return tokens.textMuted;
  return trend === "up" ? tokens.success : tokens.danger;
}

function formatValue(value: StatItem["value"]): string {
  return typeof value === "number" ? formatNumber(value) : value;
}

function Tile({ item, width, tokens }: { item: StatItem; width: number; tokens: ThemeTokens }) {
  const inner = width - TILE_CHROME;
  const trend = item.trend ? ` ${TRENDS[item.trend]}` : "";
  return (
    <box
      width={width}
      border
      borderStyle="rounded"
      borderColor={tokens.border}
      paddingX={1}
      flexDirection="column"
    >
      <text fg={tokens.textMuted}>{truncate(item.label, inner)}</text>
      <text>
        <span fg={toneColor(item.tone, tokens)}>
          <strong>{truncate(formatValue(item.value), inner - trend.length)}</strong>
        </span>
        {item.trend ? <span fg={trendColor(item.trend, tokens)}>{trend}</span> : null}
      </text>
    </box>
  );
}

export const Stats: LeafBlock<"stats"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const items = props.items ?? asStatItems(data);
  if (items.length === 0) {
    return <text fg={tokens.textFaint}>{placeholderText(source, context.tick, "No metrics yet")}</text>;
  }
  const { perRow, tileWidth } = tileGrid(items.length, context.width);
  const rows = chunk(
    items.map((item, index) => ({ item, key: `${index}:${item.label}` })),
    perRow,
  );
  return (
    <box flexDirection="column">
      {rows.map((row) => (
        <box key={row.map((entry) => entry.key).join("|")} flexDirection="row" gap={TILE_GAP}>
          {row.map((entry) => (
            <Tile key={entry.key} item={entry.item} width={tileWidth} tokens={tokens} />
          ))}
        </box>
      ))}
    </box>
  );
};
