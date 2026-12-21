import type { ThemeTokens } from "../../themes/types.ts";
import { type Canvas, frame, putText } from "./canvas.ts";
import type { FlowEdge, FlowGraph, FlowNode, Link, LooseEdge } from "./flow-graph.ts";
import { type Row, rowOf, segment } from "./row.ts";
import { MARK_CELLS, statusLabelColor, statusMark } from "./status.ts";
import { cellWidth, clipCells } from "./width.ts";

export interface FlowStyle {
  tokens: ThemeTokens;
  tick: number;
}

export const NODE_PADDING = 6;
export const NODE_HEIGHT = 3;
export const NODE_BOTTOM = NODE_HEIGHT - 1;
export const MAX_EDGE_LABEL = 16;
export const LABEL_OFFSET = 2;
const NODE_INSET = 2;
const NODE_MIDDLE = 1;

export const nodeBoxWidth = (node: FlowNode, budget: number): number =>
  cellWidth(clipCells(node.label, budget)) + NODE_PADDING;

export function drawNode(
  canvas: Canvas,
  node: FlowNode,
  x: number,
  y: number,
  budget: number,
  style: FlowStyle,
) {
  const { tokens, tick } = style;
  const mark = statusMark(node.status, tick, tokens);
  const label = clipCells(node.label, budget);
  frame(canvas, x, y, cellWidth(label) + NODE_PADDING, NODE_HEIGHT, borderColor(node, tokens));
  putText(canvas, x + NODE_INSET, y + NODE_MIDDLE, `${mark.icon} `, mark.color);
  putText(
    canvas,
    x + NODE_INSET + MARK_CELLS,
    y + NODE_MIDDLE,
    label,
    statusLabelColor(node.status, tokens),
    true,
  );
}

function borderColor(node: FlowNode, tokens: ThemeTokens): string {
  if (node.status === "working") return tokens.working;
  if (node.status === "failed") return tokens.danger;
  return tokens.borderStrong;
}

export function edgeColor(edge: FlowEdge, graph: FlowGraph, tokens: ThemeTokens): string {
  const from = graph.nodes.get(edge.from)?.status;
  const to = graph.nodes.get(edge.to)?.status;
  if (to === "working") return tokens.working;
  if (from === "done" && to === "done") return tokens.success;
  return tokens.connector;
}

export function byPaintOrder(graph: FlowGraph, tokens: ThemeTokens) {
  const rank = (link: Link) =>
    [tokens.connector, tokens.success, tokens.working].indexOf(edgeColor(link.edge, graph, tokens));
  return (a: Link, b: Link) => rank(a) - rank(b);
}

export function soleTargets(links: readonly Link[]): Set<string> {
  const counts = new Map<string, number>();
  for (const link of links) if (link.final) counts.set(link.to, (counts.get(link.to) ?? 0) + 1);
  return new Set([...counts].filter(([, count]) => count === 1).map(([id]) => id));
}

export interface BusSpan {
  link: Link;
  low: number;
  high: number;
}

export const busSpan = (link: Link, from: number, to: number): BusSpan => ({
  link,
  low: Math.min(from, to),
  high: Math.max(from, to),
});

function touchingGroups(spans: readonly BusSpan[]): BusSpan[][] {
  const groups: BusSpan[][] = [];
  let reach = Number.NEGATIVE_INFINITY;
  for (const span of [...spans].sort((a, b) => a.low - b.low)) {
    const current = groups[groups.length - 1];
    if (current && span.low <= reach) {
      current.push(span);
      reach = Math.max(reach, span.high);
    } else {
      groups.push([span]);
      reach = span.high;
    }
  }
  return groups;
}

function impliesMissingLinks(group: readonly BusSpan[]): boolean {
  const sources = new Set(group.map((span) => span.link.from));
  const targets = new Set(group.map((span) => span.link.to));
  const pairs = new Set(group.map((span) => JSON.stringify([span.link.from, span.link.to])));
  return pairs.size < sources.size * targets.size;
}

export function ambiguousEdges(spans: readonly BusSpan[]): FlowEdge[] {
  return touchingGroups(spans)
    .filter(impliesMissingLinks)
    .flatMap((group) => group.map((span) => span.link.edge));
}

export const edgeLabel = (edge: FlowEdge): string => clipCells(edge.label ?? "", MAX_EDGE_LABEL);

const nameOf = (graph: FlowGraph, id: string): string => graph.nodes.get(id)?.label ?? id;

const LOOSE_MARK: Record<LooseEdge["reason"], string> = { loop: "↩", unknown: "?" };

export function footnoteRows(
  graph: FlowGraph,
  spelledOut: readonly FlowEdge[],
  width: number,
  tokens: ThemeTokens,
): Row[] {
  const describe = (edge: FlowEdge) =>
    `${nameOf(graph, edge.from)} → ${nameOf(graph, edge.to)}${edge.label ? `: ${edge.label}` : ""}`;
  const loose = graph.loose.map(({ edge, reason }) => `${LOOSE_MARK[reason]} ${describe(edge)}`);
  const listed = [...new Set(spelledOut)].map((edge) => `· ${describe(edge)}`);
  return [...loose, ...listed].map((text) => rowOf(segment(clipCells(text, width), tokens.textMuted)));
}
