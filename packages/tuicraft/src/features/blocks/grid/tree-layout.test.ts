import { describe, expect, test } from "bun:test";
import { brokenVerticalJoints, columnsOf, widestLine } from "../../../../test/grid-joints.ts";
import { resolveTheme } from "../../themes/registry.ts";
import { type Row, rowText } from "./row.ts";
import { drawTree, resolveTreeShape } from "./tree-layout.ts";
import { effectiveStatus, type TreeNode, toTreeRoots } from "./tree-model.ts";
import { cellWidth } from "./width.ts";

const tokens = resolveTheme("neutral", "dark").tokens;
const style = { tokens, tick: 0 };

const rollout: TreeNode = {
  label: "Auth rollout",
  detail: "3 phases",
  children: [
    {
      label: "API",
      status: "working",
      detail: "adding provider",
      children: [
        { label: "Schema", status: "done", detail: "migrated" },
        {
          label: "Handlers",
          status: "working",
          children: [
            { label: "Callback", status: "working" },
            { label: "Refresh", status: "waiting" },
          ],
        },
      ],
    },
    {
      label: "Web",
      children: [
        { label: "Login page", status: "done" },
        { label: "Settings", status: "failed", detail: "type error" },
      ],
    },
    { label: "Docs 📝", status: "idle" },
  ],
};

const lines = (rows: readonly Row[]) => rows.map(rowText);
const draw = (root: TreeNode, width: number, choice: "auto" | "chart" | "indent" = "auto") =>
  drawTree(root, width, choice, style);

function colorAt(row: Row | undefined, column: number): string | undefined {
  let start = 0;
  for (const part of row?.segments ?? []) {
    const end = start + cellWidth(part.text);
    if (column >= start && column < end) return part.color;
    start = end;
  }
  return undefined;
}

const leaves = (count: number, status?: "done" | "working"): TreeNode[] =>
  Array.from({ length: count }, (_, index) => ({
    label: `Task ${index + 1}`,
    ...(status ? { status } : {}),
  }));

describe("tree layout choice", () => {
  test("auto picks chart only when every column gets 28 cells", () => {
    expect(resolveTreeShape(rollout, 60, "auto")).toBe("indent");
    expect(resolveTreeShape(rollout, 83, "auto")).toBe("indent");
    expect(resolveTreeShape(rollout, 84, "auto")).toBe("chart");
    expect(resolveTreeShape({ label: "solo" }, 200, "auto")).toBe("indent");
    expect(resolveTreeShape(rollout, 20, "chart")).toBe("chart");
    expect(resolveTreeShape(rollout, 200, "indent")).toBe("indent");
  });
});

describe("tree drawing", () => {
  test("draws an indented tree at 60 cells", () => {
    expect(lines(draw(rollout, 60))).toEqual([
      "⠋ Auth rollout",
      "│ 3 phases",
      "├─ ⠋ API",
      "│  │ adding provider",
      "│  ├─ ✓ Schema",
      "│  │    migrated",
      "│  ╰─ ⠋ Handlers",
      "│     ├─ ⠋ Callback",
      "│     ╰─ ● Refresh",
      "├─ ✕ Web",
      "│  ├─ ✓ Login page",
      "│  ╰─ ✕ Settings",
      "│       type error",
      "╰─ ● Docs 📝",
    ]);
  });

  test("draws an org chart at 100 cells", () => {
    expect(lines(draw(rollout, 100))).toEqual([
      "                                      ╭─────────────────────╮",
      "                                      │ ⠋ Auth rollout  0/3 │",
      "                                      │ 3 phases            │",
      "                                      ╰──────────┬──────────╯",
      "                ╭────────────────────────────────┼────────────────────────────────╮",
      "                │                                │                                │",
      "       ╭────────┴────────╮                ╭──────┴─────╮                    ╭─────┴─────╮",
      "       │ ⠋ API  1/2      │                │ ✕ Web  1/2 │                    │ ● Docs 📝 │",
      "       │ adding provider │                ╰─┬──────────╯                    ╰───────────╯",
      "       ╰─┬───────────────╯                  ├─ ✓ Login page",
      "         ├─ ✓ Schema                        ╰─ ✕ Settings",
      "         │    migrated                           type error",
      "         ╰─ ⠋ Handlers",
      "            ├─ ⠋ Callback",
      "            ╰─ ● Refresh",
    ]);
  });

  test("draws an org chart at 160 cells", () => {
    const pad = (count: number) => " ".repeat(count);
    expect(lines(draw(rollout, 160))).toEqual([
      `${pad(68)}╭─────────────────────╮`,
      `${pad(68)}│ ⠋ Auth rollout  0/3 │`,
      `${pad(68)}│ 3 phases            │`,
      `${pad(68)}╰──────────┬──────────╯`,
      `${pad(26)}╭${"─".repeat(52)}┼${"─".repeat(52)}╮`,
      `${pad(26)}│${pad(52)}│${pad(52)}│`,
      `${pad(17)}╭────────┴────────╮${pad(36)}╭──────┴─────╮${pad(40)}╭─────┴─────╮`,
      `${pad(17)}│ ⠋ API  1/2      │${pad(36)}│ ✕ Web  1/2 │${pad(40)}│ ● Docs 📝 │`,
      `${pad(17)}│ adding provider │${pad(36)}╰─┬──────────╯${pad(40)}╰───────────╯`,
      `${pad(17)}╰─┬───────────────╯${pad(38)}├─ ✓ Login page`,
      `${pad(19)}├─ ✓ Schema${pad(44)}╰─ ✕ Settings`,
      `${pad(19)}│    migrated${pad(47)}type error`,
      `${pad(19)}╰─ ⠋ Handlers`,
      `${pad(22)}├─ ⠋ Callback`,
      `${pad(22)}╰─ ● Refresh`,
    ]);
  });

  for (const [name, children] of [
    ["one child", leaves(1)],
    ["two children", leaves(2)],
    ["three children", leaves(3)],
    ["four children", leaves(4)],
    [
      "a childless child beside a parent",
      [{ label: "Lead", children: leaves(2, "done") }, { label: "Alone" }],
    ],
  ] as const) {
    test(`chart joints connect for ${name}`, () => {
      for (const width of [60, 100, 160]) {
        const drawn = lines(draw({ label: "Root", children: [...children] }, width, "chart"));
        expect(brokenVerticalJoints(drawn)).toEqual([]);
        expect(widestLine(drawn)).toBeLessThanOrEqual(Math.max(width, 12 * children.length));
      }
    });
  }

  test("the root joint meets the bus on a cross for odd counts and a tee for even counts", () => {
    const odd = lines(draw({ label: "Root", children: leaves(3) }, 120, "chart"));
    const even = lines(draw({ label: "Root", children: leaves(2) }, 120, "chart"));
    expect(columnsOf(odd[2] ?? "", "┬")).toEqual(columnsOf(odd[3] ?? "", "┼"));
    expect(columnsOf(even[2] ?? "", "┬")).toEqual(columnsOf(even[3] ?? "", "┴"));
  });

  test("each drop lands on the centre of its child box", () => {
    const drawn = lines(draw({ label: "Root", children: leaves(3) }, 120, "chart"));
    const drops = columnsOf(drawn[4] ?? "", "│");
    expect(columnsOf(drawn[5] ?? "", "┴")).toEqual(drops);
    for (const [index, drop] of drops.entries()) {
      const box = columnsOf(drawn[5] ?? "", "╭╮").slice(index * 2, index * 2 + 2);
      expect(Math.abs(drop - ((box[0] ?? 0) + (box[1] ?? 0)) / 2)).toBeLessThanOrEqual(0.5);
    }
  });

  test("grandchildren hang from the rail under the child box", () => {
    const drawn = lines(draw(rollout, 100));
    const rail = columnsOf(drawn[9] ?? "", "┬")[0];
    expect(columnsOf(drawn[10] ?? "", "├")[0]).toBe(rail);
  });

  test("keeps every joint connected in indent and chart layouts", () => {
    for (const width of [40, 60, 100, 160]) {
      expect(brokenVerticalJoints(lines(draw(rollout, width)))).toEqual([]);
    }
  });

  test("clips labels so nothing passes the requested width", () => {
    const long: TreeNode = {
      label: "A root label that is far too long for a narrow pane",
      children: [
        { label: "A child label that keeps going and going", detail: "with a long detail line as well" },
      ],
    };
    for (const width of [24, 40, 60]) {
      expect(widestLine(lines(draw(long, width, "indent")))).toBeLessThanOrEqual(width);
    }
    expect(widestLine(lines(draw(long, 30, "chart")))).toBeLessThanOrEqual(30);
  });

  test("keeps nodes deeper than three levels in chart mode", () => {
    const deep: TreeNode = {
      label: "Root",
      children: [
        { label: "A", children: [{ label: "B", children: [{ label: "C", children: [{ label: "D" }] }] }] },
      ],
    };
    const drawn = lines(draw(deep, 80, "chart")).join("\n");
    for (const label of ["A", "B", "C", "D"]) expect(drawn).toContain(`○ ${label}`);
  });

  test("colours the branch that holds working nodes with the working token", () => {
    const rows = draw(rollout, 100);
    const drops = columnsOf(rowText(rows[5] ?? { segments: [], width: 0 }), "│");
    const [api, web, docs] = drops.map((column) => colorAt(rows[5], column));
    expect(api).toBe(tokens.working);
    expect(web).toBe(tokens.connector);
    expect(docs).toBe(tokens.connector);
    expect(colorAt(rows[3], columnsOf(rowText(rows[3] ?? { segments: [], width: 0 }), "┬")[0] ?? 0)).toBe(
      tokens.working,
    );
  });

  test("animates working and waiting icons from the tick", () => {
    const node: TreeNode = {
      label: "Root",
      children: [
        { label: "W", status: "working" },
        { label: "P", status: "waiting" },
      ],
    };
    const first = lines(drawTree(node, 40, "indent", { tokens, tick: 0 }));
    const later = lines(drawTree(node, 40, "indent", { tokens, tick: 3 }));
    expect(first).not.toEqual(later);
  });
});

describe("tree model", () => {
  test("reads bound objects, arrays and loose data", () => {
    expect(toTreeRoots({ label: "a", extra: 1, status: "bogus", children: [{ label: 2 }] })).toEqual([
      { label: "a", status: undefined, children: [{ label: "2", status: undefined }] },
    ]);
    expect(toTreeRoots([{ label: "a" }, { label: "b" }]).map((node) => node.label)).toEqual(["a", "b"]);
    expect(toTreeRoots("nope")).toEqual([]);
    expect(toTreeRoots(undefined)).toEqual([]);
  });

  test("derives a parent status from its children", () => {
    expect(
      effectiveStatus({
        label: "p",
        children: [
          { label: "a", status: "done" },
          { label: "b", status: "working" },
        ],
      }),
    ).toBe("working");
    expect(effectiveStatus({ label: "p", children: [{ label: "a", status: "done" }] })).toBe("done");
    expect(effectiveStatus({ label: "p", children: [{ label: "a" }] })).toBeUndefined();
    expect(
      effectiveStatus({ label: "p", status: "idle", children: [{ label: "a", status: "failed" }] }),
    ).toBe("idle");
  });
});
