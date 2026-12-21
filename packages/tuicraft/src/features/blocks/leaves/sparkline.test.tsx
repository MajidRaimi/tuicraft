import { afterEach, describe, expect, test } from "bun:test";
import {
  blockContext,
  destroyRendered,
  loadingSource,
  readySource,
  renderBlock,
  VARIANTS,
} from "../../../../test/block-harness.tsx";
import { asSeries, Sparkline, sparkline, summarize } from "./sparkline.tsx";

afterEach(destroyRendered);

const latency = Array.from({ length: 150 }, (_, index) =>
  Math.round(120 + 60 * Math.sin(index / 6) + (index % 7) * 4),
);

describe("sparkline helpers", () => {
  test("maps values onto eight bar heights", () => {
    expect(sparkline([0, 1, 2, 3, 4, 5, 6, 7])).toBe("▁▂▃▄▅▆▇█");
    expect(sparkline([5, 5, 5])).toBe("▄▄▄");
  });

  test("reads numbers, numeric strings and point objects", () => {
    expect(asSeries([1, "2", { value: 3 }, { y: "4" }, "x", null])).toEqual([1, 2, 3, 4]);
    expect(asSeries("1, 2 3")).toEqual([1, 2, 3]);
    expect(asSeries(undefined)).toEqual([]);
  });

  test("summarizes min, max and last", () => {
    expect(summarize([3, 9, 1, 4])).toEqual({ min: 1, max: 9, last: 4 });
    expect(summarize([])).toBeUndefined();
  });
});

describe("sparkline block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`keeps the newest values that fit at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Sparkline
          props={{ values: latency, label: "p95 latency (ms)" }}
          data={undefined}
          source={undefined}
          context={context}
        />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.frame().split("\n")[1]?.length).toBe(width);
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("reads bound series", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Sparkline
        props={{ bind: "cpu" }}
        data={[0.2, 0.5, 0.9]}
        source={readySource([0.2, 0.5, 0.9])}
        context={context}
      />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("▁▄█\nmin 0.2 max 0.9 last 0.9");
  });

  test("shows a loading line before the first value", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Sparkline
        props={{ bind: "cpu", label: "CPU" }}
        data={undefined}
        source={loadingSource()}
        context={context}
      />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("CPU\n⠋ Loading");
  });
});
