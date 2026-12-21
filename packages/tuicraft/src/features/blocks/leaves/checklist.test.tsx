import { afterEach, describe, expect, mock, test } from "bun:test";
import {
  blockContext,
  createLiveValue,
  destroyRendered,
  type LiveValue,
  loadingSource,
  readySource,
  renderBlock,
  useLiveValue,
  VARIANTS,
} from "../../../../test/block-harness.tsx";
import type { LeafProps } from "../../spec/schema.ts";
import type { BlockContext } from "../types.ts";
import {
  asChecklistItems,
  Checklist,
  checklistMessage,
  checklistReducer,
  clampCursor,
} from "./checklist.tsx";

afterEach(destroyRendered);

const props: LeafProps<"checklist"> = {
  items: [
    { label: "Write the session migration", checked: true },
    { label: "Backfill refresh tokens for every active account in production" },
    { label: "Update the runbook" },
  ],
  send: "Checked: {checked}. Still open: {unchecked}",
};

function BoundChecklist({ store, context }: { store: LiveValue<unknown>; context: BlockContext }) {
  const data = useLiveValue(store);
  return (
    <Checklist
      props={{ bind: "todo", send: "{checked}" }}
      data={data}
      source={readySource(data)}
      context={context}
    />
  );
}

describe("checklist helpers", () => {
  test("reads strings and objects with common label and done keys", () => {
    expect(asChecklistItems(["a", { title: "b", done: true }, { name: "c" }, { nope: 1 }, 3])).toEqual([
      { label: "a", checked: false },
      { label: "b", checked: true },
      { label: "c", checked: false },
    ]);
  });

  test("fills checked and unchecked labels as comma separated lists", () => {
    const items = [
      { label: "a", checked: true },
      { label: "b", checked: false },
      { label: "c", checked: true },
    ];
    expect(checklistMessage("done {checked} open {unchecked}", items)).toBe("done a, c open b");
  });
});

describe("checklist state", () => {
  const initial = { overrides: {}, cursor: 0, sent: undefined };

  test("clamps cursor moves to the list", () => {
    expect(checklistReducer(initial, { type: "move", to: 5, count: 3 }).cursor).toBe(2);
    expect(checklistReducer(initial, { type: "move", to: -1, count: 3 }).cursor).toBe(0);
    expect(clampCursor(4, 0)).toBe(0);
  });

  test("flips an item by label and records the sent message", () => {
    const toggled = checklistReducer(initial, { type: "toggle", item: { label: "a", checked: false } });
    expect(toggled.overrides).toEqual({ a: true });
    expect(checklistReducer(toggled, { type: "sent", message: "hi" }).sent).toBe("hi");
  });
});

describe("checklist block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders items at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Checklist props={props} data={undefined} source={undefined} context={context} />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("moves, toggles and sends when focused", async () => {
    const send = mock((_text: string) => undefined);
    const context = blockContext({ width: 60, focused: true, send });
    const block = await renderBlock(
      <Checklist props={props} data={undefined} source={undefined} context={context} />,
      { width: 60, tokens: context.theme.tokens },
    );
    await block.press("ARROW_DOWN");
    await block.press(" ");
    await block.press("j");
    await block.press(" ");
    await block.press("k");
    await block.press("k");
    await block.press(" ");
    expect(block.frame()).toMatchSnapshot();
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0]).toBe(
      "Checked: Backfill refresh tokens for every active account in production, Update the runbook. Still open: Write the session migration",
    );
    expect(block.frame()).toContain("sent: Checked:");
  });

  test("shows the exact cleaned text it sends for labels from bound data", async () => {
    const send = mock((_text: string) => undefined);
    const context = blockContext({ width: 80, focused: true, send });
    const data = [{ label: "lint\recho INJECTED\u001b[31m", checked: true }];
    const block = await renderBlock(
      <Checklist props={{ send: "Done: {checked}" }} data={data} source={undefined} context={context} />,
      { width: 80, tokens: context.theme.tokens },
    );
    expect(block.frame()).toContain("sends: Done: lint echo INJECTED");
    await block.press("RETURN");
    expect(send.mock.calls[0]?.[0]).toBe("Done: lint echo INJECTED");
  });

  test("ignores keys when not focused", async () => {
    const send = mock((_text: string) => undefined);
    const context = blockContext({ width: 60, send });
    const block = await renderBlock(
      <Checklist props={props} data={undefined} source={undefined} context={context} />,
      { width: 60, tokens: context.theme.tokens },
    );
    await block.press(" ");
    await block.press("RETURN");
    expect(send).not.toHaveBeenCalled();
    expect(block.frame()).toContain("1/3 checked");
  });

  test("toggles locally without a send template", async () => {
    const send = mock((_text: string) => undefined);
    const context = blockContext({ width: 60, focused: true, send });
    const block = await renderBlock(
      <Checklist
        props={{ items: [{ label: "a" }, { label: "b" }] }}
        data={undefined}
        source={undefined}
        context={context}
      />,
      { width: 60, tokens: context.theme.tokens },
    );
    await block.press(" ");
    await block.press("RETURN");
    expect(send).not.toHaveBeenCalled();
    expect(block.frame()).toContain("1/2 checked");
    expect(block.frame()).not.toContain("enter send");
  });

  test("keeps toggles by label and clamps the cursor when bound data changes", async () => {
    const send = mock((_text: string) => undefined);
    const store = createLiveValue<unknown>(["a", "b", "c"]);
    const context = blockContext({ width: 60, focused: true, send });
    const block = await renderBlock(<BoundChecklist store={store} context={context} />, {
      width: 60,
      tokens: context.theme.tokens,
    });
    await block.press("ARROW_DOWN");
    await block.press("ARROW_DOWN");
    await block.press(" ");
    await store.set(["c", "d"]);
    await block.rerender();
    expect(block.frame()).toContain("1/2 checked");
    await block.press(" ");
    await block.press("RETURN");
    expect(send.mock.calls[0]?.[0]).toBe("c, d");
  });

  test("shows a loading line before the first value", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Checklist props={{ bind: "todo" }} data={undefined} source={loadingSource()} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("⠋ Loading");
  });
});
