import type { ThemeTokens } from "../../themes/types.ts";
import { append, EMPTY_ROW, type Row, segment } from "./row.ts";
import { MARK_CELLS, statusLabelColor, statusMark } from "./status.ts";
import { childrenOf, effectiveStatus, hasWorking, type TreeNode } from "./tree-model.ts";
import { clipCells } from "./width.ts";

export interface TreeStyle {
  tokens: ThemeTokens;
  tick: number;
}

export interface BranchFrame {
  prefix: Row;
  width: number;
  style: TreeStyle;
}

export const lineColor = (tokens: ThemeTokens, busy: boolean): string =>
  busy ? tokens.working : tokens.connector;

export function labelRow(lead: Row, node: TreeNode, frame: BranchFrame, bold = false): Row {
  const { tokens, tick } = frame.style;
  const status = effectiveStatus(node);
  const mark = statusMark(status, tick, frame.style.tokens);
  const room = frame.width - lead.width - MARK_CELLS;
  return append(
    append(lead, segment(`${mark.icon} `, mark.color)),
    segment(clipCells(node.label, room), statusLabelColor(status, tokens), bold),
  );
}

export function detailRows(lead: Row, node: TreeNode, frame: BranchFrame): Row[] {
  if (!node.detail) return [];
  const { tokens } = frame.style;
  const children = childrenOf(node);
  const stem = segment(children.length > 0 ? "│ " : "  ", lineColor(tokens, children.some(hasWorking)));
  const withStem = append(lead, stem);
  return [append(withStem, segment(clipCells(node.detail, frame.width - withStem.width), tokens.textMuted))];
}

export function branchRows(nodes: readonly TreeNode[], frame: BranchFrame): Row[] {
  const { tokens } = frame.style;
  return nodes.flatMap((node, index) => {
    const last = index === nodes.length - 1;
    const laterBusy = nodes.slice(index + 1).some(hasWorking);
    const branch = segment(last ? "╰─ " : "├─ ", lineColor(tokens, hasWorking(node)));
    const rail = append(frame.prefix, segment(last ? "   " : "│  ", lineColor(tokens, laterBusy)));
    return [
      labelRow(append(frame.prefix, branch), node, frame),
      ...detailRows(rail, node, frame),
      ...branchRows(childrenOf(node), { ...frame, prefix: rail }),
    ];
  });
}

export function indentTree(root: TreeNode, width: number, style: TreeStyle): Row[] {
  const frame: BranchFrame = { prefix: EMPTY_ROW, width, style };
  return [
    labelRow(EMPTY_ROW, root, frame, true),
    ...detailRows(EMPTY_ROW, root, frame),
    ...branchRows(childrenOf(root), frame),
  ];
}
