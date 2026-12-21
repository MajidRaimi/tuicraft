import { PULSE } from "../src/features/blocks/grid/status.ts";
import { graphemes, graphemeWidth } from "../src/features/blocks/grid/width.ts";
import { SPINNER } from "../src/features/blocks/spinner.ts";

const NODE_ICONS = [...SPINNER, ...PULSE, "✓", "✕"];
const OPENS_DOWN = new Set(["┬", "┼", "╭", "╮", "├", "┤", "│", ...NODE_ICONS]);
const OPENS_UP = new Set(["┴", "┼", "╰", "╯", "├", "┤", "│", "▼"]);

export function cellsOf(line: string): string[] {
  return graphemes(line).flatMap((grapheme) => [
    grapheme,
    ...Array.from({ length: Math.max(0, graphemeWidth(grapheme) - 1) }, () => ""),
  ]);
}

export function columnsOf(line: string, glyphs: string): number[] {
  return cellsOf(line).flatMap((cell, column) => (glyphs.includes(cell) && cell !== "" ? [column] : []));
}

export interface BrokenJoint {
  row: number;
  column: number;
  glyph: string;
  neighbour: string;
}

export function brokenVerticalJoints(lines: readonly string[]): BrokenJoint[] {
  const grid = lines.map(cellsOf);
  const broken: BrokenJoint[] = [];
  grid.forEach((cells, row) => {
    cells.forEach((glyph, column) => {
      const below = grid[row + 1]?.[column] ?? " ";
      const above = grid[row - 1]?.[column] ?? " ";
      if (OPENS_DOWN.has(glyph) && !NODE_ICONS.includes(glyph) && !OPENS_UP.has(below))
        broken.push({ row, column, glyph, neighbour: below });
      if (OPENS_UP.has(glyph) && !OPENS_DOWN.has(above))
        broken.push({ row, column, glyph, neighbour: above });
    });
  });
  return broken;
}

export function widestLine(lines: readonly string[]): number {
  return Math.max(0, ...lines.map((line) => cellsOf(line).length));
}
