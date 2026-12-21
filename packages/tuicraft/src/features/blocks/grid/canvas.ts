import { compactRow, type Row, rowOf, segment } from "./row.ts";
import { graphemes, graphemeWidth } from "./width.ts";

export const UP = 1;
export const RIGHT = 2;
export const DOWN = 4;
export const LEFT = 8;

const LINE_GLYPHS: Record<number, string> = {
  [UP]: "│",
  [DOWN]: "│",
  [UP | DOWN]: "│",
  [LEFT]: "─",
  [RIGHT]: "─",
  [LEFT | RIGHT]: "─",
  [RIGHT | DOWN]: "╭",
  [LEFT | DOWN]: "╮",
  [UP | RIGHT]: "╰",
  [UP | LEFT]: "╯",
  [UP | RIGHT | DOWN]: "├",
  [UP | LEFT | DOWN]: "┤",
  [LEFT | RIGHT | DOWN]: "┬",
  [UP | LEFT | RIGHT]: "┴",
  [UP | RIGHT | DOWN | LEFT]: "┼",
};

interface Cell {
  text: string;
  lines: number;
  color?: string | undefined;
  bold?: boolean | undefined;
}

export interface Canvas {
  width: number;
  height: number;
  cells: Cell[][];
}

const blankCell = (): Cell => ({ text: " ", lines: 0 });

export function createCanvas(width: number, height: number): Canvas {
  return {
    width,
    height,
    cells: Array.from({ length: height }, () => Array.from({ length: width }, blankCell)),
  };
}

function cellAt(canvas: Canvas, x: number, y: number): Cell | undefined {
  return canvas.cells[y]?.[x];
}

export function addLine(canvas: Canvas, x: number, y: number, directions: number, color: string): void {
  const cell = cellAt(canvas, x, y);
  if (!cell) return;
  cell.lines |= directions;
  cell.text = LINE_GLYPHS[cell.lines] ?? cell.text;
  cell.color = color;
}

export function horizontal(canvas: Canvas, from: number, to: number, y: number, color: string): void {
  const [start, end] = from <= to ? [from, to] : [to, from];
  if (start === end) return;
  for (let x = start; x <= end; x += 1) {
    addLine(canvas, x, y, (x > start ? LEFT : 0) | (x < end ? RIGHT : 0), color);
  }
}

export function vertical(canvas: Canvas, x: number, from: number, to: number, color: string): void {
  const [start, end] = from <= to ? [from, to] : [to, from];
  if (start === end) return;
  for (let y = start; y <= end; y += 1) {
    addLine(canvas, x, y, (y > start ? UP : 0) | (y < end ? DOWN : 0), color);
  }
}

export function frame(
  canvas: Canvas,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): void {
  const right = x + width - 1;
  const bottom = y + height - 1;
  horizontal(canvas, x, right, y, color);
  horizontal(canvas, x, right, bottom, color);
  vertical(canvas, x, y, bottom, color);
  vertical(canvas, right, y, bottom, color);
}

export function putGlyph(canvas: Canvas, x: number, y: number, glyph: string, color: string): void {
  const cell = cellAt(canvas, x, y);
  if (!cell) return;
  cell.text = glyph;
  cell.color = color;
}

export function putText(
  canvas: Canvas,
  x: number,
  y: number,
  text: string,
  color: string,
  bold?: boolean,
): void {
  let column = x;
  for (const grapheme of graphemes(text)) {
    const width = graphemeWidth(grapheme);
    const cell = cellAt(canvas, column, y);
    if (!cell || column + width > canvas.width) return;
    Object.assign(cell, { text: grapheme, color, bold, lines: 0 });
    for (let filler = 1; filler < width; filler += 1) {
      const covered = cellAt(canvas, column + filler, y);
      if (covered) Object.assign(covered, { text: "", color, lines: 0 });
    }
    column += width;
  }
}

export function canvasRows(canvas: Canvas): Row[] {
  return canvas.cells.map((line) =>
    compactRow(rowOf(...line.map((cell) => segment(cell.text, cell.color, cell.bold)))),
  );
}
