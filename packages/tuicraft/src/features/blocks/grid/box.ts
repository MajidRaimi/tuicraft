import { append, concat, EMPTY_ROW, padTo, type Row, segment } from "./row.ts";

export interface Join {
  color: string;
}

export interface BoxSpec {
  content: readonly Row[];
  center: number;
  color: string;
  topJoin?: Join | undefined;
  bottomJoin?: (Join & { at: "center" | "rail" }) | undefined;
}

export interface DrawnBox {
  rows: Row[];
  left: number;
  width: number;
  rail: number;
}

export const BOX_PADDING = 4;
const RAIL_OFFSET = 2;

function border(
  left: number,
  width: number,
  corners: [string, string],
  color: string,
  join?: { x: number; glyph: string; color: string },
): Row {
  let row = padTo(EMPTY_ROW, left);
  row = append(row, segment(corners[0], color));
  for (let x = 1; x < width - 1; x += 1) {
    row =
      join && x === join.x ? append(row, segment(join.glyph, join.color)) : append(row, segment("─", color));
  }
  return append(row, segment(corners[1], color));
}

export function drawBox(spec: BoxSpec): DrawnBox {
  const inner = Math.max(1, ...spec.content.map((row) => row.width));
  const width = inner + BOX_PADDING;
  const left = Math.max(0, spec.center - Math.floor(width / 2));
  const middle = spec.center - left;
  const top = border(
    left,
    width,
    ["╭", "╮"],
    spec.color,
    spec.topJoin ? { x: middle, glyph: "┴", color: spec.topJoin.color } : undefined,
  );
  const body = spec.content.map((row) =>
    append(
      concat(append(padTo(EMPTY_ROW, left), segment("│ ", spec.color)), padTo(row, inner)),
      segment(" │", spec.color),
    ),
  );
  const bottomJoin = spec.bottomJoin;
  const bottom = border(
    left,
    width,
    ["╰", "╯"],
    spec.color,
    bottomJoin
      ? { x: bottomJoin.at === "center" ? middle : RAIL_OFFSET, glyph: "┬", color: bottomJoin.color }
      : undefined,
  );
  return { rows: [top, ...body, bottom], left, width, rail: left + RAIL_OFFSET };
}
