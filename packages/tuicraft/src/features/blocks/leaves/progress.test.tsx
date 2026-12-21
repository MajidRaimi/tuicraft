import { afterEach, describe, expect, test } from "bun:test";
import {
  blockContext,
  destroyRendered,
  loadingSource,
  readySource,
  renderBlock,
  VARIANTS,
} from "../../../../test/block-harness.tsx";
import { asFraction, determinateBar, indeterminateBar, Progress } from "./progress.tsx";

afterEach(destroyRendered);

describe("progress helpers", () => {
  test("reads fractions, percentages and objects", () => {
    expect(asFraction(0.25)).toBe(0.25);
    expect(asFraction(40)).toBe(0.4);
    expect(asFraction("75%")).toBe(0.75);
    expect(asFraction("0.5")).toBe(0.5);
    expect(asFraction({ value: 0.1, label: "x" })).toBe(0.1);
    expect(asFraction(250)).toBe(1);
    expect(asFraction("soon")).toBeUndefined();
    expect(asFraction(undefined)).toBeUndefined();
  });

  test("fills whole and half cells", () => {
    expect(determinateBar(0.5, 10)).toEqual({ before: "", fill: "━━━━━", after: "━━━━━" });
    expect(determinateBar(0.25, 10)).toEqual({ before: "", fill: "━━╸", after: "━━━━━━━" });
    expect(determinateBar(1, 4)).toEqual({ before: "", fill: "━━━━", after: "" });
  });

  test("bounces the indeterminate segment across the track", () => {
    const positions = [0, 1, 7, 8, 9, 13, 14].map((tick) => indeterminateBar(tick, 10).before.length);
    expect(positions).toEqual([0, 1, 7, 6, 5, 1, 0]);
    expect(
      indeterminateBar(3, 10).before.length +
        indeterminateBar(3, 10).fill.length +
        indeterminateBar(3, 10).after.length,
    ).toBe(10);
  });
});

describe("progress block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders a labelled bar at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <box flexDirection="column" gap={1}>
          <Progress
            props={{ value: 0.42, label: "Migrating sessions" }}
            data={undefined}
            source={undefined}
            context={context}
          />
          <Progress props={{ value: 1 }} data={undefined} source={undefined} context={context} />
          <Progress
            props={{ label: "Waiting for the build" }}
            data={undefined}
            source={loadingSource()}
            context={{ ...context, tick: 3 }}
          />
        </box>,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("reads bound values with labels", async () => {
    const context = blockContext({ width: 40 });
    const data = { value: 0.8, label: "Uploading" };
    const block = await renderBlock(
      <Progress props={{ bind: "upload" }} data={data} source={readySource(data)} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame().split("\n")[0]).toBe("Uploading                            80%");
  });
});
