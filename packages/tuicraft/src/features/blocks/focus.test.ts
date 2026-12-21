import { describe, expect, test } from "bun:test";
import type { BlockNode } from "../spec/schema.ts";
import {
  capturesTyping,
  containsId,
  findNode,
  focusOrder,
  keyboardTabsId,
  tabIndexOf,
  walk,
} from "./focus.ts";

const leaf = (id: string, type: "text" | "checklist" | "input" | "approve"): BlockNode => {
  if (type === "text") return { kind: "leaf", type, id, props: { text: id } };
  if (type === "checklist") return { kind: "leaf", type, id, props: { items: [] } };
  if (type === "input") return { kind: "leaf", type, id, props: { prompt: id, send: "{value}" } };
  return { kind: "leaf", type, id, props: { prompt: id, send: "ok" } };
};

const inner: Extract<BlockNode, { kind: "tabs" }> = {
  kind: "tabs",
  type: "tabs",
  id: "inner",
  tabs: [
    { title: "A", children: [leaf("deep", "checklist")] },
    { title: "B", children: [leaf("note", "input")] },
  ],
};

const outer: Extract<BlockNode, { kind: "tabs" }> = {
  kind: "tabs",
  type: "tabs",
  id: "outer",
  tabs: [
    { title: "One", children: [leaf("intro", "text"), leaf("ok", "approve")] },
    { title: "Two", children: [inner] },
  ],
};

const nodes: BlockNode[] = [
  { kind: "card", type: "card", id: "card", title: "Top", children: [leaf("list", "checklist")] },
  {
    kind: "columns",
    type: "columns",
    id: "cols",
    children: [{ kind: "rows", type: "rows", id: "rows", children: [] }],
  },
  outer,
];

describe("focus", () => {
  test("walks every node depth first, including all tabs", () => {
    expect(walk(nodes).map((node) => node.id)).toEqual([
      "card",
      "list",
      "cols",
      "rows",
      "outer",
      "intro",
      "ok",
      "inner",
      "deep",
      "note",
    ]);
  });

  test("orders focusable blocks in document order", () => {
    expect(focusOrder(nodes)).toEqual(["list", "ok", "deep", "note"]);
  });

  test("finds nodes by id", () => {
    expect(findNode(nodes, "deep")?.id).toBe("deep");
    expect(findNode(nodes, "missing")).toBeUndefined();
    expect(findNode(nodes, undefined)).toBeUndefined();
    expect(containsId([outer], "note")).toBe(true);
    expect(containsId([outer], "list")).toBe(false);
  });

  test("locates the tab holding a block", () => {
    expect(tabIndexOf(outer, "ok")).toBe(0);
    expect(tabIndexOf(outer, "deep")).toBe(1);
    expect(tabIndexOf(outer, "list")).toBe(-1);
  });

  test("gives number keys to the innermost tabs holding focus, else the first tabs", () => {
    expect(keyboardTabsId(nodes, "deep")).toBe("inner");
    expect(keyboardTabsId(nodes, "ok")).toBe("outer");
    expect(keyboardTabsId(nodes, "list")).toBe("outer");
    expect(keyboardTabsId(nodes, undefined)).toBe("outer");
    expect(keyboardTabsId([leaf("x", "text")], undefined)).toBeUndefined();
  });

  test("knows when a focused input is taking keystrokes", () => {
    expect(capturesTyping(nodes, "note")).toBe(true);
    expect(capturesTyping(nodes, "list")).toBe(false);
    expect(capturesTyping(nodes, undefined)).toBe(false);
  });
});
