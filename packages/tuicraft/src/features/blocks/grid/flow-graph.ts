import type { LeafProps } from "../../spec/schema.ts";

export type FlowNode = LeafProps<"flow">["nodes"][number];
export type FlowEdge = LeafProps<"flow">["edges"][number];

export interface Slot {
  id: string;
  node?: FlowNode | undefined;
  edge?: FlowEdge | undefined;
}

export interface Link {
  from: string;
  to: string;
  edge: FlowEdge;
  final: boolean;
}

export type LooseReason = "loop" | "unknown";

export interface LooseEdge {
  edge: FlowEdge;
  reason: LooseReason;
}

export interface FlowGraph {
  layers: Slot[][];
  links: Link[][];
  loose: LooseEdge[];
  nodes: Map<string, FlowNode>;
}

function uniqueNodes(nodes: readonly FlowNode[]): Map<string, FlowNode> {
  const byId = new Map<string, FlowNode>();
  for (const node of nodes) if (!byId.has(node.id)) byId.set(node.id, node);
  return byId;
}

function topologicalOrder(ids: readonly string[], edges: readonly FlowEdge[]): string[] {
  const indegree = new Map(ids.map((id) => [id, 0]));
  for (const edge of edges) indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
  const placed = new Set<string>();
  const order: string[] = [];
  while (order.length < ids.length) {
    const next =
      ids.find((id) => !placed.has(id) && indegree.get(id) === 0) ?? ids.find((id) => !placed.has(id));
    if (next === undefined) break;
    placed.add(next);
    order.push(next);
    for (const edge of edges) {
      if (edge.from === next) indegree.set(edge.to, (indegree.get(edge.to) ?? 0) - 1);
    }
  }
  return order;
}

function rankNodes(order: readonly string[], forward: readonly FlowEdge[]): Map<string, number> {
  const ranks = new Map(order.map((id) => [id, 0]));
  for (const id of order) {
    const rank = ranks.get(id) ?? 0;
    for (const edge of forward) {
      if (edge.from === id) ranks.set(edge.to, Math.max(ranks.get(edge.to) ?? 0, rank + 1));
    }
  }
  return ranks;
}

function routeEdges(forward: readonly FlowEdge[], ranks: Map<string, number>, layerCount: number) {
  const dummies: Slot[][] = Array.from({ length: layerCount }, () => []);
  const links: Link[][] = Array.from({ length: Math.max(0, layerCount - 1) }, () => []);
  forward.forEach((edge, index) => {
    const start = ranks.get(edge.from) ?? 0;
    const end = ranks.get(edge.to) ?? 0;
    let previous = edge.from;
    for (let rank = start + 1; rank <= end; rank += 1) {
      const final = rank === end;
      const id = final ? edge.to : `~${index}:${rank}`;
      if (!final) dummies[rank]?.push({ id, edge });
      links[rank - 1]?.push({ from: previous, to: id, edge, final });
      previous = id;
    }
  });
  return { dummies, links };
}

function orderLayers(layers: Slot[][], links: Link[][], order: readonly string[]): Slot[][] {
  const sequence = new Map(order.map((id, index) => [id, index]));
  const sorted: Slot[][] = [];
  layers.forEach((layer, rank) => {
    const above = new Map((sorted[rank - 1] ?? []).map((slot, index) => [slot.id, index]));
    const weight = (slot: Slot): number => {
      const parents = (links[rank - 1] ?? []).filter((link) => link.to === slot.id);
      const positions = parents.map((link) => above.get(link.from) ?? 0);
      return positions.length > 0 ? positions.reduce((sum, value) => sum + value, 0) / positions.length : 0;
    };
    const tiebreak = (slot: Slot): number => sequence.get(slot.id) ?? Number.MAX_SAFE_INTEGER;
    sorted.push([...layer].sort((a, b) => weight(a) - weight(b) || tiebreak(a) - tiebreak(b)));
  });
  return sorted;
}

export function buildFlowGraph(nodeList: readonly FlowNode[], edgeList: readonly FlowEdge[]): FlowGraph {
  const nodes = uniqueNodes(nodeList);
  const ids = [...nodes.keys()];
  const known = edgeList.filter(
    (edge) => nodes.has(edge.from) && nodes.has(edge.to) && edge.from !== edge.to,
  );
  const unknown = edgeList.filter((edge) => !known.includes(edge));
  const order = topologicalOrder(ids, known);
  const position = new Map(order.map((id, index) => [id, index]));
  const isForward = (edge: FlowEdge) => (position.get(edge.from) ?? 0) < (position.get(edge.to) ?? 0);
  const forward = known.filter(isForward);
  const ranks = rankNodes(order, forward);
  const layerCount = ids.length > 0 ? Math.max(...ranks.values()) + 1 : 0;
  const { dummies, links } = routeEdges(forward, ranks, layerCount);
  const real: Slot[][] = Array.from({ length: layerCount }, () => []);
  for (const id of order) real[ranks.get(id) ?? 0]?.push({ id, node: nodes.get(id) });
  const layers = orderLayers(
    real.map((layer, rank) => [...layer, ...(dummies[rank] ?? [])]),
    links,
    order,
  );
  const loose: LooseEdge[] = [
    ...known.filter((edge) => !isForward(edge)).map((edge) => ({ edge, reason: "loop" as const })),
    ...unknown.map((edge) => ({
      edge,
      reason: edge.from === edge.to ? ("loop" as const) : ("unknown" as const),
    })),
  ];
  return { layers, links, loose, nodes };
}
