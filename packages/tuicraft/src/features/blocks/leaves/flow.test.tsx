import { afterEach, describe, expect, test } from "bun:test";
import { blockContext, destroyRendered, renderBlock, VARIANTS } from "../../../../test/block-harness.tsx";
import { brokenVerticalJoints } from "../../../../test/grid-joints.ts";
import type { LeafProps } from "../../spec/schema.ts";
import { Flow } from "./flow.tsx";

afterEach(destroyRendered);

const props: LeafProps<"flow"> = {
  nodes: [
    { id: "plan", label: "Plan", status: "done" },
    { id: "build", label: "Build", status: "done" },
    { id: "test", label: "Test", status: "working" },
    { id: "review", label: "Review", status: "waiting" },
    { id: "ship", label: "Ship" },
  ],
  edges: [
    { from: "plan", to: "build" },
    { from: "build", to: "test", label: "green" },
    { from: "build", to: "review" },
    { from: "test", to: "ship" },
    { from: "review", to: "ship" },
  ],
};

describe("flow block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Flow props={props} data={undefined} source={undefined} context={context} />,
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

  test("draws arrows across when wide and downward when narrow", async () => {
    const wide = blockContext({ width: 120 });
    const block = await renderBlock(
      <Flow props={props} data={undefined} source={undefined} context={wide} />,
      {
        width: 120,
        tokens: wide.theme.tokens,
      },
    );
    expect(block.frame()).toContain("▶");
    expect(block.frame()).not.toContain("▼");
  });

  test("stacks vertically in a narrow pane", async () => {
    const narrow = blockContext({ width: 40 });
    const block = await renderBlock(
      <Flow props={props} data={undefined} source={undefined} context={narrow} />,
      {
        width: 40,
        tokens: narrow.theme.tokens,
      },
    );
    expect(block.frame()).toContain("▼");
    expect(block.frame()).not.toContain("▶");
  });

  test("says so when there are no nodes", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Flow props={{ nodes: [], edges: [] }} data={undefined} source={undefined} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("No steps in this flow yet");
  });
});
