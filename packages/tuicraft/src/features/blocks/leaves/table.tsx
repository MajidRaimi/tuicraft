import type { LeafProps } from "../../spec/schema.ts";
import type { ThemeTokens } from "../../themes/types.ts";
import {
  type Align,
  displayValue,
  fitText,
  isNumeric,
  isRecord,
  placeholderText,
  textWidth,
} from "../resolve.ts";
import type { LeafBlock } from "../types.ts";

type ColumnSpec = LeafProps<"table">["columns"][number];

export interface Column {
  key: string;
  label: string;
  align: Align | undefined;
}

interface Cell {
  key: string;
  text: string;
  color: string;
}

const GAP = 2;
const MIN_COLUMN = 4;

const STATUS_TONES: [RegExp, keyof ThemeTokens][] = [
  [/^(done|success|succeeded|passed|pass|ok|completed?|healthy|ready|merged|up)$/i, "success"],
  [/^(failed|failure|error|errored|broken|down|crashed|timed[ _]out)$/i, "danger"],
  [/^(running|in[ _]progress|building|deploying|active|working)$/i, "working"],
  [/^(pending|queued|waiting|blocked|warning|degraded)$/i, "warning"],
  [/^(skipped|cancell?ed|neutral|stale)$/i, "textFaint"],
];

export function normalizeColumns(columns: ColumnSpec[], rows: unknown[]): Column[] {
  if (columns.length === 0) {
    const first = rows.find(isRecord);
    return Object.keys(first ?? {}).map((key) => ({ key, label: key, align: undefined }));
  }
  return columns.map((column) =>
    typeof column === "string"
      ? { key: column, label: column, align: undefined }
      : { key: column.key, label: column.label ?? column.key, align: column.align },
  );
}

export function asRows(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  return isRecord(value) ? [value] : [];
}

export function cellValue(row: unknown, column: Column, index: number): unknown {
  if (Array.isArray(row)) return row[index];
  if (isRecord(row)) return row[column.key];
  return index === 0 ? row : undefined;
}

export function columnAlign(column: Column, values: unknown[]): Align {
  if (column.align) return column.align;
  const filled = values.filter((value) => displayValue(value) !== "");
  return filled.length > 0 && filled.every(isNumeric) ? "right" : "left";
}

export function fitWidths(natural: number[], available: number, minimum = MIN_COLUMN): number[] {
  const total = natural.reduce((sum, width) => sum + width, 0);
  if (total <= available) return natural;
  const order = natural.map((width, index) => ({ width, index })).sort((a, b) => a.width - b.width);
  const widths = [...natural];
  let remaining = available;
  order.forEach(({ width, index }, position) => {
    const share = Math.floor(remaining / (order.length - position));
    const fitted = Math.max(Math.min(minimum, width), Math.min(width, share));
    widths[index] = fitted;
    remaining -= fitted;
  });
  return widths;
}

export function visibleColumnCount(columnCount: number, width: number): number {
  return Math.max(1, Math.min(columnCount, Math.floor((width + GAP) / (MIN_COLUMN + GAP))));
}

function toneFor(text: string, tokens: ThemeTokens): string {
  const match = STATUS_TONES.find(([pattern]) => pattern.test(text.trim()));
  return match ? tokens[match[1]] : tokens.text;
}

interface TableModel {
  columns: Column[];
  aligns: Align[];
  widths: number[];
  rows: { key: string; cells: string[] }[];
  hidden: number;
}

export function buildTable(props: LeafProps<"table">, data: unknown, width: number): TableModel {
  const allRows = props.rows ?? asRows(data);
  const shownRows = props.limit ? allRows.slice(0, props.limit) : allRows;
  const allColumns = normalizeColumns(props.columns, allRows);
  const columns = allColumns.slice(0, visibleColumnCount(allColumns.length, width));
  const values = columns.map((column, index) => shownRows.map((row) => cellValue(row, column, index)));
  const texts = values.map((column) => column.map((value) => displayValue(value).replace(/\s+/g, " ")));
  const natural = columns.map((column, index) =>
    Math.max(textWidth(column.label), ...(texts[index] ?? []).map(textWidth)),
  );
  const available = width - GAP * Math.max(0, columns.length - 1);
  return {
    columns,
    aligns: columns.map((column, index) => columnAlign(column, values[index] ?? [])),
    widths: fitWidths(natural, available),
    rows: shownRows.map((_, rowIndex) => ({
      key: `row-${rowIndex}`,
      cells: texts.map((column) => column[rowIndex] ?? ""),
    })),
    hidden: allRows.length - shownRows.length,
  };
}

function layoutCells(texts: string[], model: TableModel, colorOf: (text: string) => string): Cell[] {
  return model.columns.map((column, index) => ({
    key: `${index}:${column.key}`,
    text: fitText(texts[index] ?? "", model.widths[index] ?? 0, model.aligns[index] ?? "left"),
    color: colorOf(texts[index] ?? ""),
  }));
}

function TableLine({ cells }: { cells: Cell[] }) {
  return (
    <text>
      {cells.map((cell, index) => (
        <span key={cell.key} fg={cell.color}>
          {index === 0 ? cell.text : `${" ".repeat(GAP)}${cell.text}`}
        </span>
      ))}
    </text>
  );
}

export const Table: LeafBlock<"table"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const model = buildTable(props, data, context.width);
  const header = layoutCells(
    model.columns.map((column) => column.label),
    model,
    () => tokens.textMuted,
  );
  const ruleWidth = model.widths.reduce((sum, width) => sum + width, 0) + GAP * (model.widths.length - 1);
  return (
    <box flexDirection="column">
      <TableLine cells={header} />
      <text fg={tokens.border}>{"─".repeat(Math.max(0, Math.min(ruleWidth, context.width)))}</text>
      {model.rows.length === 0 ? (
        <text fg={tokens.textFaint}>{placeholderText(source, context.tick, "No rows yet")}</text>
      ) : (
        model.rows.map((row) => (
          <TableLine key={row.key} cells={layoutCells(row.cells, model, (text) => toneFor(text, tokens))} />
        ))
      )}
      {model.hidden > 0 ? <text fg={tokens.textFaint}>{`+${model.hidden} more`}</text> : null}
    </box>
  );
};
