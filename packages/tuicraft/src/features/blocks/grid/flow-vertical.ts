import { type Canvas, canvasRows, createCanvas, horizontal, putGlyph, putText, vertical } from "./canvas.ts";
import type { FlowEdge, FlowGraph, Link, Slot } from "./flow-graph.ts";
import {
  ambiguousEdges,
  busSpan,
  byPaintOrder,
  drawNode,
  edgeColor,
  edgeLabel,
  type FlowStyle,
  LABEL_OFFSET,
  NODE_BOTTOM,
  NODE_PADDING,
  nodeBoxWidth,
  soleTargets,
} from "./flow-style.ts";
import type { Row } from "./row.ts";
import { clipCells } from "./width.ts";

const RANK_STRIDE = 5;
const NODE_GAP = 2;
const LABEL_BUDGET = 40;
const MIN_LABEL_BUDGET = 3;
const MIN_EDGE_LABEL = 3;

interface Placement {
  x: number;
  center: number;
  top: number;
  budget: number;
}

function labelBudget(layer: readonly Slot[], width: number): number {
  const real = layer.filter((slot) => slot.node).length;
  const fixed = (layer.length - 1) * NODE_GAP + (layer.length - real);
  if (layerWidth(layer, LABEL_BUDGET) <= width || real === 0) return LABEL_BUDGET;
  return Math.max(MIN_LABEL_BUDGET, Math.floor((width - fixed - NODE_PADDING * real) / real));
}

function layerWidth(layer: readonly Slot[], budget: number): number {
  const widths = layer.map((slot) => (slot.node ? nodeBoxWidth(slot.node, budget) : 1));
  return widths.reduce((sum, width) => sum + width, 0) + Math.max(0, layer.length - 1) * NODE_GAP;
}

function placeLayer(
  layer: readonly Slot[],
  rank: number,
  axis: number,
  budget: number,
  placed: Map<string, Placement>,
) {
  let cursor = Math.max(0, axis - Math.floor(layerWidth(layer, budget) / 2));
  for (const slot of layer) {
    const slotWidth = slot.node ? nodeBoxWidth(slot.node, budget) : 1;
    const center = slot.node ? cursor + Math.floor(slotWidth / 2) : cursor;
    placed.set(slot.id, { x: cursor, center, top: rank * RANK_STRIDE, budget });
    cursor += slotWidth + NODE_GAP;
  }
}

function drawSlots(canvas: Canvas, graph: FlowGraph, placed: Map<string, Placement>, style: FlowStyle) {
  for (const slot of graph.layers.flat()) {
    const at = placed.get(slot.id);
    if (!at) continue;
    if (slot.node) drawNode(canvas, slot.node, at.x, at.top, at.budget, style);
    else if (slot.edge)
      vertical(canvas, at.center, at.top, at.top + NODE_BOTTOM, edgeColor(slot.edge, graph, style.tokens));
  }
}

function drawLink(canvas: Canvas, link: Link, placed: Map<string, Placement>, color: string) {
  const from = placed.get(link.from);
  const to = placed.get(link.to);
  if (!from || !to) return;
  const bottom = from.top + NODE_BOTTOM;
  const turn = bottom + 1;
  vertical(canvas, from.center, bottom, turn, color);
  horizontal(canvas, from.center, to.center, turn, color);
  if (!link.final) {
    vertical(canvas, to.center, turn, to.top, color);
    return;
  }
  vertical(canvas, to.center, turn, to.top - 1, color);
  putGlyph(canvas, to.center, to.top - 1, "▼", color);
}

function placeLabels(
  canvas: Canvas,
  links: readonly Link[],
  placed: Map<string, Placement>,
  style: FlowStyle,
) {
  const sole = soleTargets(links);
  const arrows = [
    ...new Set(links.filter((link) => link.final).map((link) => placed.get(link.to)?.center ?? 0)),
  ];
  const unlabelled: FlowEdge[] = [];
  for (const link of links.filter((candidate) => candidate.final && candidate.edge.label)) {
    const to = placed.get(link.to);
    if (!to) continue;
    const start = to.center + LABEL_OFFSET;
    const limit = Math.min(canvas.width, ...arrows.filter((x) => x > to.center).map((x) => x - 1));
    const room = limit - start;
    if (!sole.has(link.to) || room < MIN_EDGE_LABEL) {
      unlabelled.push(link.edge);
      continue;
    }
    putText(canvas, start, to.top - 1, clipCells(edgeLabel(link.edge), room), style.tokens.textMuted);
  }
  return unlabelled;
}

export function verticalFlow(
  graph: FlowGraph,
  width: number,
  style: FlowStyle,
): { rows: Row[]; spelledOut: FlowEdge[] } {
  const placed = new Map<string, Placement>();
  const budgets = graph.layers.map((layer) => labelBudget(layer, width));
  const widest = Math.max(
    1,
    ...graph.layers.map((layer, rank) => layerWidth(layer, budgets[rank] ?? LABEL_BUDGET)),
  );
  graph.layers.forEach((layer, rank) => {
    placeLayer(layer, rank, Math.floor(widest / 2), budgets[rank] ?? LABEL_BUDGET, placed);
  });
  const canvas = createCanvas(Math.max(width, widest), Math.max(1, graph.layers.length * RANK_STRIDE - 2));
  drawSlots(canvas, graph, placed, style);
  const spelledOut = graph.links.flatMap((links) => {
    for (const link of [...links].sort(byPaintOrder(graph, style.tokens))) {
      drawLink(canvas, link, placed, edgeColor(link.edge, graph, style.tokens));
    }
    const spans = links.map((link) =>
      busSpan(link, placed.get(link.from)?.center ?? 0, placed.get(link.to)?.center ?? 0),
    );
    return [...placeLabels(canvas, links, placed, style), ...ambiguousEdges(spans)];
  });
  return { rows: canvasRows(canvas), spelledOut };
}
