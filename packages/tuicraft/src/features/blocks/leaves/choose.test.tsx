import { afterEach, describe, expect, mock, test } from "bun:test";
import { blockContext, destroyRendered, renderBlock, VARIANTS } from "../../../../test/block-harness.tsx";
import type { LeafProps } from "../../spec/schema.ts";
import { Choose } from "./choose.tsx";

afterEach(destroyRendered);

const props: LeafProps<"choose"> = {
  prompt: "Which database?",
  options: ["Postgres", { label: "SQLite (local only)", value: "sqlite" }, "MySQL"],
  send: "Use {value} for the store",
};

async function renderChoose(focused: boolean, send = mock((_text: string) => undefined)) {
  const context = blockContext({ width: 60, focused, send });
  const block = await renderBlock(
    <Choose props={props} data={undefined} source={undefined} context={context} />,
    {
      width: 60,
      tokens: context.theme.tokens,
    },
  );
  return { block, send };
}

describe("choose block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width, focused: true });
      const block = await renderBlock(
        <Choose props={props} data={undefined} source={undefined} context={context} />,
        {
          width,
          tokens: context.theme.tokens,
        },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("moves with the arrows and sends the chosen value on enter", async () => {
    const { block, send } = await renderChoose(true);
    await block.press("ARROW_DOWN");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("Use sqlite for the store");
    expect(block.frame()).toContain("✓ SQLite (local only)");
    expect(block.frame()).toContain("✓ sent: Use sqlite for the store");
  });

  test("wraps around and supports j and k", async () => {
    const { block, send } = await renderChoose(true);
    await block.press("ARROW_UP");
    await block.press("k");
    await block.press("j");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledWith("Use MySQL for the store");
  });

  test("locks after sending", async () => {
    const { block, send } = await renderChoose(true);
    await block.press("RETURN");
    await block.press("ARROW_DOWN");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("Use Postgres for the store");
  });

  test("ignores keys while unfocused", async () => {
    const { block, send } = await renderChoose(false);
    await block.press("ARROW_DOWN");
    await block.press("RETURN");
    expect(send).not.toHaveBeenCalled();
    expect(block.frame()).not.toContain("❯");
  });
});
