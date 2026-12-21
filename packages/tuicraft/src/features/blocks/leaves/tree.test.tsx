import { afterEach, describe, expect, test } from "bun:test";
import {
  blockContext,
  destroyRendered,
  errorSource,
  loadingSource,
  readySource,
  renderBlock,
  VARIANTS,
} from "../../../../test/block-harness.tsx";
import { brokenVerticalJoints } from "../../../../test/grid-joints.ts";
import type { SourceHub, SourceState } from "../../sources/types.ts";
import type { BlockNode, LeafProps } from "../../spec/schema.ts";
import { Layout } from "../layout.tsx";
import { Tree } from "./tree.tsx";

afterEach(destroyRendered);

const props: LeafProps<"tree"> = {
  root: {
    label: "Release 2.4",
    detail: "rolling out",
    children: [
      {
        label: "API",
        status: "working",
        detail: "migrating",
        children: [
          { label: "Schema", status: "done" },
          { label: "Handlers", status: "working", detail: "2 left" },
        ],
      },
      {
        label: "Web",
        status: "waiting",
        children: [{ label: "Review", status: "waiting", detail: "needs you" }],
      },
      { label: "Docs", status: "done", children: [{ label: "Changelog", status: "done" }] },
    ],
  },
};

const idleHub: SourceHub = {
  get: () => undefined,
  subscribe: () => () => undefined,
  push: () => false,
  stop: () => undefined,
};

describe("tree block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Tree props={props} data={undefined} source={undefined} context={context} />,
        {
          width,
          tokens: context.theme.tokens,
        },
      );
      expect(block.strayColors()).toEqual([]);
      expect(brokenVerticalJoints(block.frame().split("\n"))).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  for (const [width, shape] of [
    [80, "indent"],
    [120, "chart"],
  ] as const) {
    test(`picks the ${shape} layout at ${width} columns`, async () => {
      const context = blockContext({ width });
      const block = await renderBlock(
        <Tree props={props} data={undefined} source={undefined} context={context} />,
        {
          width,
          tokens: context.theme.tokens,
        },
      );
      expect(block.frame().includes("┼")).toBe(shape === "chart");
    });
  }

  for (const mode of ["light", "dark"] as const) {
    test(`lights working connectors with the working token in ${mode}`, async () => {
      const context = blockContext({ mode, width: 120 });
      const { tokens } = context.theme;
      const block = await renderBlock(
        <Tree props={props} data={undefined} source={undefined} context={context} />,
        {
          width: 120,
          tokens,
        },
      );
      const spans = block.setup.captureSpans().lines.map((line) => line.spans);
      const hexOf = (row: number, glyph: string) => {
        const span = spans[row]?.find((candidate) => candidate.text.includes(glyph));
        const [red = 0, green = 0, blue = 0] = span?.fg.toInts() ?? [];
        return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
      };
      expect(hexOf(4, "┼")).toBe(tokens.working);
      expect(hexOf(4, "╮")).toBe(tokens.connector);
      expect(hexOf(10, "├")).toBe(tokens.connector);
    });
  }

  const dataCases = [
    {
      name: "bound data",
      props: { bind: "tree", layout: "indent" },
      data: { label: "Bound", children: [{ label: "Child", status: "done" }] },
      source: readySource(null),
      frame: "✓ Bound\n╰─ ✓ Child",
    },
    {
      name: "unusable data",
      props: { bind: "tree" },
      data: "not a tree",
      source: readySource("x"),
      frame: "No tree data yet",
    },
    {
      name: "a loading source",
      props: { bind: "tree" },
      data: undefined,
      source: loadingSource(),
      frame: "Loading tree…",
    },
    {
      name: "a failed source",
      props: { bind: "tree" },
      data: undefined,
      source: errorSource("exit 1"),
      frame: "exit 1",
    },
  ] satisfies { name: string; props: LeafProps<"tree">; data: unknown; source: SourceState; frame: string }[];

  for (const sample of dataCases) {
    test(`renders ${sample.name}`, async () => {
      const context = blockContext({ width: 60 });
      const block = await renderBlock(
        <Tree props={sample.props} data={sample.data} source={sample.source} context={context} />,
        { width: 60, tokens: context.theme.tokens },
      );
      expect(block.frame()).toBe(sample.frame);
      expect(block.strayColors()).toEqual([]);
    });
  }

  test("shows source errors in the danger colour", async () => {
    const context = blockContext({ width: 60 });
    const block = await renderBlock(
      <Tree props={{ bind: "tree" }} data={undefined} source={errorSource("exit 1")} context={context} />,
      { width: 60, tokens: context.theme.tokens },
    );
    expect(block.colorOf("exit 1")).toBe("danger");
  });

  test("lays out against its own box, not the whole terminal, inside columns", async () => {
    const context = blockContext({ width: 120 });
    const nodes: BlockNode[] = [
      {
        kind: "columns",
        type: "columns",
        id: "columns",
        children: [
          { kind: "leaf", type: "tree", props, id: "tree" },
          { kind: "leaf", type: "text", props: { text: "side" }, id: "side" },
        ],
      },
    ];
    const block = await renderBlock(
      <box padding={1}>
        <Layout nodes={nodes} hub={idleHub} context={context} focusedId={undefined} />
      </box>,
      { width: 120, tokens: context.theme.tokens },
    );
    await block.setup.renderOnce();
    const frame = block.frame();
    expect(frame).not.toContain("┼");
    expect(frame).toContain("├─ ⠋ API");
    expect(frame).toContain("side");
  });
});
