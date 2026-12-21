import { cellWidth, cutCells } from "./width.ts";

export interface Segment {
  text: string;
  color?: string | undefined;
  bold?: boolean | undefined;
}

export interface Row {
  segments: readonly Segment[];
  width: number;
}

export const EMPTY_ROW: Row = { segments: [], width: 0 };

export function segment(text: string, color?: string, bold?: boolean): Segment {
  return { text, color, bold };
}

export function rowOf(...segments: Segment[]): Row {
  return segments.reduce(append, EMPTY_ROW);
}

export function append(row: Row, next: Segment): Row {
  if (next.text === "") return row;
  return { segments: [...row.segments, next], width: row.width + cellWidth(next.text) };
}

export function concat(row: Row, tail: Row): Row {
  return tail.segments.reduce(append, row);
}

export function padTo(row: Row, column: number): Row {
  return row.width < column ? append(row, segment(" ".repeat(column - row.width))) : row;
}

export function indent(row: Row, by: number): Row {
  return by > 0 ? concat(rowOf(segment(" ".repeat(by))), row) : row;
}

export function cutRow(row: Row, max: number): Row {
  let result = EMPTY_ROW;
  for (const part of row.segments) {
    const room = max - result.width;
    if (room <= 0) break;
    const text = cutCells(part.text, room);
    result = append(result, { ...part, text });
    if (text !== part.text) break;
  }
  return padTo(result, Math.min(max, row.width));
}

export function trimRow(row: Row): Row {
  const segments = [...row.segments];
  while (segments.length > 0 && segments[segments.length - 1]?.text.trim() === "") segments.pop();
  const last = segments.pop();
  if (last) segments.push({ ...last, text: last.text.trimEnd() });
  return rowOf(...segments);
}

export function compactRow(row: Row): Row {
  const merged: Segment[] = [];
  for (const part of row.segments) {
    const previous = merged[merged.length - 1];
    if (previous && previous.color === part.color && previous.bold === part.bold) {
      merged[merged.length - 1] = { ...previous, text: previous.text + part.text };
    } else {
      merged.push(part);
    }
  }
  return { segments: merged, width: row.width };
}

export function trimRows(rows: readonly Row[]): Row[] {
  const trimmed = rows.map(trimRow);
  while (trimmed.length > 0 && (trimmed[trimmed.length - 1]?.width ?? 0) === 0) trimmed.pop();
  return trimmed;
}

export function rowText(row: Row): string {
  return row.segments.map((part) => part.text).join("");
}

export function sideBySide(columns: readonly (readonly Row[])[], width: number): Row[] {
  const height = Math.max(0, ...columns.map((column) => column.length));
  return Array.from({ length: height }, (_, index) =>
    columns.reduce(
      (line, column) => concat(line, padTo(cutRow(column[index] ?? EMPTY_ROW, width), width)),
      EMPTY_ROW,
    ),
  );
}
