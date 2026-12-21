import { buildFlowGraph, type FlowEdge, type FlowNode } from "./flow-graph.ts";
import { horizontalFlow, horizontalFlowWidth } from "./flow-horizontal.ts";
import { type FlowStyle, footnoteRows } from "./flow-style.ts";
import { verticalFlow } from "./flow-vertical.ts";
import { compactRow, type Row, trimRows } from "./row.ts";

export type FlowDirection = "across" | "down";

export interface DrawnFlow {
  direction: FlowDirection;
  rows: Row[];
  notes: Row[];
}

export function drawFlow(
  nodes: readonly FlowNode[],
  edges: readonly FlowEdge[],
  width: number,
  style: FlowStyle,
): DrawnFlow {
  const graph = buildFlowGraph(nodes, edges);
  const direction: FlowDirection = horizontalFlowWidth(graph) <= width ? "across" : "down";
  const drawn = direction === "across" ? horizontalFlow(graph, style) : verticalFlow(graph, width, style);
  return {
    direction,
    rows: trimRows(drawn.rows).map(compactRow),
    notes: footnoteRows(graph, drawn.spelledOut, width, style.tokens),
  };
}
