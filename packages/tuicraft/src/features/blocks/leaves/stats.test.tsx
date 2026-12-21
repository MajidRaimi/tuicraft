import { afterEach, describe, expect, test } from "bun:test";
import {
  blockContext,
  destroyRendered,
  loadingSource,
  readySource,
  renderBlock,
  VARIANTS,
} from "../../../../test/block-harness.tsx";
import type { LeafProps } from "../../spec/schema.ts";
import { asStatItems, Stats, tileGrid } from "./stats.tsx";

afterEach(destroyRendered);

const props: LeafProps<"stats"> = {
  items: [
    { label: "Deploys today", value: 14, tone: "accent", trend: "up" },
    { label: "Error rate", value: "0.42%", tone: "danger", trend: "down" },
    { label: "p95 latency", value: "182 ms", trend: "flat" },
    { label: "Open incidents", value: 0, tone: "success" },
    { label: "Queue depth", value: 12840, tone: "warning", trend: "up" },
  ],
};

describe("stats helpers", () => {
  test("reads arrays of items and plain records", () => {
    expect(asStatItems([{ label: "a", value: 1, tone: "info", trend: "up" }, { nope: true }])).toEqual([
      { label: "a", value: 1, tone: "info", trend: "up" },
    ]);
    expect(asStatItems({ users: 12, region: "eu", cpu: { value: 0.5, tone: "warning" } })).toEqual([
      { label: "users", value: 12 },
      { label: "region", value: "eu" },
      { label: "cpu", value: 0.5, tone: "warning" },
    ]);
    expect(asStatItems("nope")).toEqual([]);
  });

  test("fits as many tiles per row as the width allows", () => {
    expect(tileGrid(5, 40)).toEqual({ perRow: 2, tileWidth: 19 });
    expect(tileGrid(5, 80)).toEqual({ perRow: 4, tileWidth: 19 });
    expect(tileGrid(5, 120)).toEqual({ perRow: 5, tileWidth: 23 });
    expect(tileGrid(2, 120)).toEqual({ perRow: 2, tileWidth: 59 });
    expect(tileGrid(3, 10)).toEqual({ perRow: 1, tileWidth: 10 });
  });
});

describe("stats block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders tiles at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Stats props={props} data={undefined} source={undefined} context={context} />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("renders bound records", async () => {
    const context = blockContext({ width: 80 });
    const data = { users: 1204, region: "eu-west" };
    const block = await renderBlock(
      <Stats props={{ bind: "metrics" }} data={data} source={readySource(data)} context={context} />,
      { width: 80, tokens: context.theme.tokens },
    );
    expect(block.frame()).toContain("1,204");
    expect(block.frame()).toContain("eu-west");
  });

  test("shows a loading line before the first value", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Stats props={{ bind: "metrics" }} data={undefined} source={loadingSource()} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("⠋ Loading");
  });
});
