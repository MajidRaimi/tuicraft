import { describe, expect, test } from "bun:test";
import { brokenVerticalJoints, widestLine } from "../../../../test/grid-joints.ts";
import { resolveTheme } from "../../themes/registry.ts";
import { buildFlowGraph, type FlowEdge, type FlowNode } from "./flow-graph.ts";
import { drawFlow } from "./flow-layout.ts";
import { rowText } from "./row.ts";

const tokens = resolveTheme("neutral", "dark").tokens;
const style = { tokens, tick: 0 };

const chainNodes: FlowNode[] = [
  { id: "build", label: "Build", status: "done" },
  { id: "test", label: "Test", status: "working" },
  { id: "deploy", label: "Deploy" },
];
const chainEdges: FlowEdge[] = [
  { from: "build", to: "test", label: "ok" },
  { from: "test", to: "deploy" },
];

const pipelineNodes: FlowNode[] = [
  { id: "fetch", label: "Fetch", status: "done" },
  { id: "lint", label: "Lint", status: "done" },
  { id: "unit", label: "Unit tests", status: "working" },
  { id: "e2e", label: "E2E", status: "failed" },
  { id: "ship", label: "Ship" },
];
const pipelineEdges: FlowEdge[] = [
  { from: "fetch", to: "lint" },
  { from: "fetch", to: "unit" },
  { from: "fetch", to: "e2e" },
  { from: "lint", to: "ship" },
  { from: "unit", to: "ship" },
  { from: "fetch", to: "ship", label: "hotfix" },
  { from: "ship", to: "fetch", label: "retry" },
  { from: "ghost", to: "ship" },
];

const text = (nodes: FlowNode[], edges: FlowEdge[], width: number) => {
  const drawn = drawFlow(nodes, edges, width, style);
  return { direction: drawn.direction, lines: drawn.rows.map(rowText), notes: drawn.notes.map(rowText) };
};

describe("flow graph", () => {
  test("ranks nodes by their longest incoming path", () => {
    const graph = buildFlowGraph(pipelineNodes, pipelineEdges);
    expect(graph.layers.map((layer) => layer.filter((slot) => slot.node).map((slot) => slot.id))).toEqual([
      ["fetch"],
      ["lint", "unit", "e2e"],
      ["ship"],
    ]);
  });

  test("routes long edges through placeholder slots", () => {
    const graph = buildFlowGraph(pipelineNodes, pipelineEdges);
    expect(graph.layers[1]?.filter((slot) => !slot.node)).toHaveLength(1);
    expect(graph.links.flat().filter((link) => link.edge.label === "hotfix")).toHaveLength(2);
  });

  test("sets aside loops and unknown ids instead of hanging", () => {
    const graph = buildFlowGraph(
      [
        { id: "a", label: "A" },
        { id: "b", label: "B" },
      ],
      [
        { from: "a", to: "b" },
        { from: "b", to: "a" },
        { from: "a", to: "a" },
        { from: "a", to: "missing" },
      ],
    );
    expect(graph.loose.map((item) => `${item.edge.from}>${item.edge.to}:${item.reason}`)).toEqual([
      "b>a:loop",
      "a>a:loop",
      "a>missing:unknown",
    ]);
  });

  test("keeps the first node when ids repeat", () => {
    const graph = buildFlowGraph(
      [
        { id: "a", label: "First" },
        { id: "a", label: "Second" },
      ],
      [],
    );
    expect(graph.nodes.get("a")?.label).toBe("First");
  });
});

describe("flow drawing", () => {
  test("draws a chain left to right with arrows and inline labels", () => {
    expect(text(chainNodes, chainEdges, 80)).toEqual({
      direction: "across",
      lines: [
        "╭─────────╮         ╭────────╮     ╭──────────╮",
        "│ ✓ Build ├─── ok ─▶│ ⠋ Test ├────▶│ ○ Deploy │",
        "╰─────────╯         ╰────────╯     ╰──────────╯",
      ],
      notes: [],
    });
  });

  test("stacks a chain vertically when the pane is narrow", () => {
    expect(text(chainNodes, chainEdges, 30)).toEqual({
      direction: "down",
      lines: [
        " ╭─────────╮",
        " │ ✓ Build │",
        " ╰────┬────╯",
        "      │",
        "      ▼ ok",
        " ╭────────╮",
        " │ ⠋ Test │",
        " ╰────┬───╯",
        "      │",
        "      ▼",
        "╭──────────╮",
        "│ ○ Deploy │",
        "╰──────────╯",
      ],
      notes: [],
    });
  });

  test("draws fan-out and fan-in with merged junctions and lists edges it cannot draw", () => {
    const drawn = text(pipelineNodes, pipelineEdges, 120);
    expect(drawn.direction).toBe("across");
    expect(drawn.lines.slice(0, 6)).toEqual([
      "╭─────────╮     ╭────────╮           ╭────────╮",
      "│ ✓ Fetch ├─┬──▶│ ✓ Lint ├───────┬──▶│ ○ Ship │",
      "╰─────────╯ │   ╰────────╯       │   ╰────────╯",
      "            │                    │",
      "            │   ╭──────────────╮ │",
      "            ├──▶│ ⠋ Unit tests ├─┤",
    ]);
    expect(drawn.notes).toEqual(["↩ Ship → Fetch: retry", "? ghost → Ship", "· Fetch → Ship: hotfix"]);
  });

  test("keeps every vertical joint connected in both directions", () => {
    for (const width of [30, 40, 80, 120]) {
      const drawn = text(pipelineNodes, pipelineEdges, width);
      expect(brokenVerticalJoints(drawn.lines)).toEqual([]);
    }
    expect(brokenVerticalJoints(text(chainNodes, chainEdges, 30).lines)).toEqual([]);
  });

  test("fits the narrow layout inside the pane by clipping labels", () => {
    for (const width of [36, 40, 46]) {
      const drawn = text(pipelineNodes, pipelineEdges, width);
      expect(drawn.direction).toBe("down");
      expect(widestLine(drawn.lines)).toBeLessThanOrEqual(width);
    }
  });

  test("counts edge labels when choosing between across and down", () => {
    const plain = text(chainNodes, [{ from: "build", to: "test" }, chainEdges[1] as FlowEdge], 50);
    const labelled = text(
      chainNodes,
      [{ from: "build", to: "test", label: "a long label" }, chainEdges[1] as FlowEdge],
      50,
    );
    expect(plain.direction).toBe("across");
    expect(labelled.direction).toBe("down");
  });

  test("spells out edges when a shared bus would imply links that do not exist", () => {
    const nodes: FlowNode[] = ["a", "b", "c", "d"].map((id) => ({ id, label: id.toUpperCase() }));
    const partial: FlowEdge[] = [
      { from: "a", to: "c" },
      { from: "a", to: "d" },
      { from: "b", to: "d" },
    ];
    expect([80, 15].map((width) => text(nodes, partial, width).direction)).toEqual(["across", "down"]);
    for (const width of [80, 15]) {
      expect(text(nodes, partial, width).notes).toEqual(["· A → C", "· A → D", "· B → D"]);
      expect(text(nodes, [...partial, { from: "b", to: "c" }], width).notes).toEqual([]);
    }
  });

  test("colours edges into working nodes with the working token", () => {
    const drawn = drawFlow(chainNodes, [{ from: "build", to: "test" }], 80, style);
    const arrow = drawn.rows[1]?.segments.find((part) => part.text.includes("▶"));
    expect(arrow?.color).toBe(tokens.working);
  });
});
