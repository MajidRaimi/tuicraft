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
  nodeBoxWidth,
  soleTargets,
} from "./flow-style.ts";
import type { Row } from "./row.ts";
import { cellWidth } from "./width.ts";

const SLOT_HEIGHT = 4;
const PORT_OFFSET = 1;
const TURN_OFFSET = 1;
const PLAIN_GUTTER = 5;
const LABEL_GUTTER_EXTRA = 7;
const LABEL_BUDGET = 40;

interface Geometry {
  columnX: number[];
  columnWidth: number[];
  width: number;
  height: number;
}

const slotWidth = (slot: Slot): number => (slot.node ? nodeBoxWidth(slot.node, LABEL_BUDGET) : 1);

function gutterWidth(links: readonly Link[]): number {
  const sole = soleTargets(links);
  const labels = links.filter((link) => link.final && link.edge.label && sole.has(link.to));
  const widest = Math.max(0, ...labels.map((link) => cellWidth(edgeLabel(link.edge))));
  return widest > 0 ? widest + LABEL_GUTTER_EXTRA : PLAIN_GUTTER;
}

function measure(graph: FlowGraph): Geometry {
  const columnWidth = graph.layers.map((layer) => Math.max(1, ...layer.map(slotWidth)));
  const columnX: number[] = [];
  let cursor = 0;
  columnWidth.forEach((width, rank) => {
    columnX.push(cursor);
    cursor += width + (rank < columnWidth.length - 1 ? gutterWidth(graph.links[rank] ?? []) : 0);
  });
  const tallest = Math.max(1, ...graph.layers.map((layer) => layer.length));
  return { columnX, columnWidth, width: cursor, height: tallest * SLOT_HEIGHT - 1 };
}

export function horizontalFlowWidth(graph: FlowGraph): number {
  return measure(graph).width;
}

interface Placement {
  x: number;
  port: number;
  width: number;
}

function placements(graph: FlowGraph, geometry: Geometry): Map<string, Placement> {
  const placed = new Map<string, Placement>();
  graph.layers.forEach((layer, rank) => {
    const x = geometry.columnX[rank] ?? 0;
    layer.forEach((slot, index) => {
      const width = slot.node ? slotWidth(slot) : (geometry.columnWidth[rank] ?? 1);
      placed.set(slot.id, { x, port: index * SLOT_HEIGHT + PORT_OFFSET, width });
    });
  });
  return placed;
}

function drawSlots(canvas: Canvas, graph: FlowGraph, placed: Map<string, Placement>, style: FlowStyle) {
  for (const slot of graph.layers.flat()) {
    const at = placed.get(slot.id);
    if (!at) continue;
    if (slot.node) drawNode(canvas, slot.node, at.x, at.port - PORT_OFFSET, LABEL_BUDGET, style);
    else if (slot.edge)
      horizontal(canvas, at.x, at.x + at.width - 1, at.port, edgeColor(slot.edge, graph, style.tokens));
  }
}

function drawLink(canvas: Canvas, link: Link, turn: number, placed: Map<string, Placement>, color: string) {
  const from = placed.get(link.from);
  const to = placed.get(link.to);
  if (!from || !to) return;
  horizontal(canvas, from.x + from.width - 1, turn, from.port, color);
  vertical(canvas, turn, from.port, to.port, color);
  if (!link.final) {
    horizontal(canvas, turn, to.x, to.port, color);
    return;
  }
  horizontal(canvas, turn, to.x - 1, to.port, color);
  putGlyph(canvas, to.x - 1, to.port, "▶", color);
}

export function horizontalFlow(graph: FlowGraph, style: FlowStyle): { rows: Row[]; spelledOut: FlowEdge[] } {
  const geometry = measure(graph);
  const placed = placements(graph, geometry);
  const canvas = createCanvas(geometry.width, geometry.height);
  drawSlots(canvas, graph, placed, style);
  const spelledOut: FlowEdge[] = [];
  graph.links.forEach((links, rank) => {
    const turn = (geometry.columnX[rank] ?? 0) + (geometry.columnWidth[rank] ?? 0) + TURN_OFFSET;
    const sole = soleTargets(links);
    for (const link of [...links].sort(byPaintOrder(graph, style.tokens))) {
      drawLink(canvas, link, turn, placed, edgeColor(link.edge, graph, style.tokens));
    }
    for (const link of links.filter((candidate) => candidate.final && candidate.edge.label)) {
      const port = placed.get(link.to)?.port ?? 0;
      if (sole.has(link.to))
        putText(canvas, turn + LABEL_OFFSET, port, ` ${edgeLabel(link.edge)} `, style.tokens.textMuted);
      else spelledOut.push(link.edge);
    }
    const spans = links.map((link) =>
      busSpan(link, placed.get(link.from)?.port ?? 0, placed.get(link.to)?.port ?? 0),
    );
    spelledOut.push(...ambiguousEdges(spans));
  });
  return { rows: canvasRows(canvas), spelledOut };
}
