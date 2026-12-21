import { BOX_PADDING, drawBox } from "./box.ts";
import {
  compactRow,
  EMPTY_ROW,
  indent,
  padTo,
  type Row,
  rowOf,
  type Segment,
  segment,
  sideBySide,
  trimRow,
} from "./row.ts";
import { MARK_CELLS, statusLabelColor, statusMark } from "./status.ts";
import { branchRows, lineColor, type TreeStyle } from "./tree-indent.ts";
import { childrenOf, doneCount, effectiveStatus, hasWorking, type TreeNode } from "./tree-model.ts";
import { cellWidth, clipCells } from "./width.ts";

export const MIN_CHART_COLUMN = 28;
const MIN_FORCED_COLUMN = 12;
const BOX_MARGIN = 2;
const MIN_LABEL_WITH_COUNT = 4;

const centerOf = (width: number): number => Math.floor(width / 2);

function boxContent(node: TreeNode, inner: number, style: TreeStyle): Row[] {
  const { tokens, tick } = style;
  const status = effectiveStatus(node);
  const mark = statusMark(status, tick, tokens);
  const children = childrenOf(node);
  const count = children.length > 0 ? `  ${doneCount(children)}/${children.length}` : "";
  const fitsCount = inner - MARK_CELLS - cellWidth(count) >= MIN_LABEL_WITH_COUNT;
  const suffix = fitsCount ? count : "";
  const label = rowOf(
    segment(`${mark.icon} `, mark.color),
    segment(
      clipCells(node.label, inner - MARK_CELLS - cellWidth(suffix)),
      statusLabelColor(status, tokens),
      true,
    ),
    segment(suffix, tokens.textFaint),
  );
  if (!node.detail) return [label];
  return [label, rowOf(segment(clipCells(node.detail, inner), tokens.textMuted))];
}

function rootRows(root: TreeNode, total: number, style: TreeStyle): Row[] {
  const { tokens } = style;
  const hasChildren = childrenOf(root).length > 0;
  return drawBox({
    content: boxContent(root, total - BOX_PADDING - BOX_MARGIN, style),
    center: centerOf(total),
    color: tokens.accent,
    bottomJoin: hasChildren ? { at: "center", color: lineColor(tokens, hasWorking(root)) } : undefined,
  }).rows;
}

function busGlyph(index: number, count: number): string {
  if (count === 1) return "│";
  if (index === 0) return "╭";
  return index === count - 1 ? "╮" : "┬";
}

function busRows(children: readonly TreeNode[], column: number, style: TreeStyle): Row[] {
  const { tokens } = style;
  const total = column * children.length;
  const root = centerOf(total);
  const centers = children.map((_, index) => index * column + centerOf(column));
  const busy = children.map(hasWorking);
  const first = centers[0] ?? root;
  const last = centers[centers.length - 1] ?? root;
  const onBusyPath = (x: number) =>
    centers.some(
      (center, index) => busy[index] && x >= Math.min(center, root) && x <= Math.max(center, root),
    );
  const cell = (x: number): Segment => {
    const child = centers.indexOf(x);
    if (x === root && children.length > 1) {
      return segment(child >= 0 ? "┼" : "┴", lineColor(tokens, busy.some(Boolean)));
    }
    if (child >= 0) return segment(busGlyph(child, children.length), lineColor(tokens, busy[child] ?? false));
    if (x > first && x < last) return segment("─", lineColor(tokens, onBusyPath(x)));
    return segment(" ");
  };
  const drop = (x: number): Segment => {
    const child = centers.indexOf(x);
    return child >= 0 ? segment("│", lineColor(tokens, busy[child] ?? false)) : segment(" ");
  };
  const cells = Array.from({ length: last + 1 }, (_, x) => x);
  return [rowOf(...cells.map(cell)), rowOf(...cells.map(drop))];
}

function columnRows(child: TreeNode, column: number, style: TreeStyle): Row[] {
  const { tokens } = style;
  const busy = hasWorking(child);
  const grandchildren = childrenOf(child);
  const box = drawBox({
    content: boxContent(child, column - BOX_PADDING - BOX_MARGIN, style),
    center: centerOf(column),
    color: busy ? tokens.working : tokens.borderStrong,
    topJoin: { color: lineColor(tokens, busy) },
    bottomJoin:
      grandchildren.length > 0
        ? { at: "rail", color: lineColor(tokens, grandchildren.some(hasWorking)) }
        : undefined,
  });
  const prefix = padTo(EMPTY_ROW, box.rail);
  return [...box.rows, ...branchRows(grandchildren, { prefix, width: column - 1, style })];
}

export function chartColumnWidth(childCount: number, width: number): number {
  return childCount > 0 ? Math.floor(width / childCount) : width;
}

export function chartTree(root: TreeNode, width: number, style: TreeStyle): Row[] {
  const children = childrenOf(root);
  const column = Math.max(MIN_FORCED_COLUMN, chartColumnWidth(children.length, width));
  const total = children.length > 0 ? column * children.length : width;
  const body =
    children.length > 0
      ? [
          ...busRows(children, column, style),
          ...sideBySide(
            children.map((child) => columnRows(child, column, style)),
            column,
          ),
        ]
      : [];
  const offset = Math.max(0, centerOf(width - total));
  return [...rootRows(root, total, style), ...body].map((row) => compactRow(trimRow(indent(row, offset))));
}
