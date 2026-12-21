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
import { buildTable, columnAlign, fitWidths, normalizeColumns, Table, visibleColumnCount } from "./table.tsx";

afterEach(destroyRendered);

const runs = [
  { name: "deploy api", status: "completed", conclusion: "success", duration: 142, branch: "main" },
  { name: "lint and typecheck", status: "in_progress", conclusion: "", duration: 38, branch: "feat/oauth" },
  { name: "end to end tests on linux", status: "queued", conclusion: "", duration: 0, branch: "feat/oauth" },
  { name: "release", status: "completed", conclusion: "failure", duration: 1204, branch: "main" },
];

const props: LeafProps<"table"> = {
  columns: ["name", "status", "conclusion", { key: "duration", label: "secs" }, "branch"],
  bind: "ci",
};

describe("table helpers", () => {
  test("normalizes string and object columns and infers columns when empty", () => {
    expect(normalizeColumns(["a", { key: "b", label: "B", align: "right" }], [])).toEqual([
      { key: "a", label: "a", align: undefined },
      { key: "b", label: "B", align: "right" },
    ]);
    expect(normalizeColumns([], [{ x: 1, y: 2 }]).map((column) => column.key)).toEqual(["x", "y"]);
  });

  test("right-aligns numeric columns unless told otherwise", () => {
    const column = { key: "n", label: "n", align: undefined };
    expect(columnAlign(column, [1, "2,000", "", "3.5%"])).toBe("right");
    expect(columnAlign(column, [1, "two"])).toBe("left");
    expect(columnAlign({ ...column, align: "left" }, [1, 2])).toBe("left");
  });

  test("keeps natural widths that fit and shrinks the widest columns first", () => {
    expect(fitWidths([4, 6, 8], 30)).toEqual([4, 6, 8]);
    expect(fitWidths([4, 30, 40], 40)).toEqual([4, 18, 18]);
    expect(fitWidths([2, 50], 20)).toEqual([2, 18]);
  });

  test("drops columns that cannot fit at the minimum width", () => {
    expect(visibleColumnCount(10, 40)).toBe(7);
    expect(visibleColumnCount(3, 10)).toBe(2);
    expect(visibleColumnCount(3, 2)).toBe(1);
  });

  test("accepts arrays of arrays and applies the limit", () => {
    const model = buildTable(
      { columns: ["name", "count"], limit: 2 },
      [
        ["a", 1],
        ["b", 2],
        ["c", 3],
      ],
      40,
    );
    expect(model.rows.map((row) => row.cells)).toEqual([
      ["a", "1"],
      ["b", "2"],
    ]);
    expect(model.hidden).toBe(1);
    expect(model.aligns).toEqual(["left", "right"]);
  });
});

describe("table block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders bound rows at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Table props={props} data={runs} source={readySource(runs)} context={context} />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("shows a limit footer", async () => {
    const context = blockContext({ width: 80 });
    const block = await renderBlock(
      <Table props={{ ...props, limit: 2 }} data={runs} source={readySource(runs)} context={context} />,
      { width: 80, tokens: context.theme.tokens },
    );
    expect(block.frame()).toContain("+2 more");
    expect(block.frame()).not.toContain("release");
  });

  test("shows the header with a loading line while the source loads", async () => {
    const context = blockContext({ width: 60 });
    const block = await renderBlock(
      <Table props={props} data={undefined} source={loadingSource()} context={context} />,
      { width: 60, tokens: context.theme.tokens },
    );
    expect(block.frame()).toMatchSnapshot();
  });

  test("shows an empty state for an empty array", async () => {
    const context = blockContext({ width: 60 });
    const block = await renderBlock(
      <Table props={props} data={[]} source={readySource([])} context={context} />,
      { width: 60, tokens: context.theme.tokens },
    );
    expect(block.frame()).toContain("No rows yet");
  });
});
