import { afterEach, describe, expect, mock, test } from "bun:test";
import { blockContext, destroyRendered, renderBlock, VARIANTS } from "../../../../test/block-harness.tsx";
import type { LeafProps } from "../../spec/schema.ts";
import { MultiSelect } from "./multiselect.tsx";

afterEach(destroyRendered);

const props: LeafProps<"multiselect"> = {
  prompt: "Which checks should run?",
  options: ["lint", { label: "Unit tests", value: "unit" }, "e2e"],
  send: "Run {values}",
};

async function renderPicker(focused: boolean, send = mock((_text: string) => undefined)) {
  const context = blockContext({ width: 60, focused, send });
  const block = await renderBlock(
    <MultiSelect props={props} data={undefined} source={undefined} context={context} />,
    { width: 60, tokens: context.theme.tokens },
  );
  return { block, send };
}

describe("multiselect block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width, focused: true });
      const block = await renderBlock(
        <MultiSelect props={props} data={undefined} source={undefined} context={context} />,
        { width, tokens: context.theme.tokens },
      );
      await block.press(" ");
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("toggles with space and sends comma separated values on enter", async () => {
    const { block, send } = await renderPicker(true);
    await block.press(" ");
    await block.press("ARROW_DOWN");
    await block.press("ARROW_DOWN");
    await block.press(" ");
    await block.press("ARROW_DOWN");
    await block.press(" ");
    await block.press(" ");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("Run lint, e2e");
    expect(block.frame()).toContain("✓ sent: Run lint, e2e");
  });

  test("does nothing on enter with nothing picked", async () => {
    const { block, send } = await renderPicker(true);
    await block.press("RETURN");
    expect(send).not.toHaveBeenCalled();
    expect(block.frame()).toContain("[ ] lint");
  });

  test("locks after sending", async () => {
    const { block, send } = await renderPicker(true);
    await block.press(" ");
    await block.press("RETURN");
    await block.press(" ");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("ignores keys while unfocused", async () => {
    const { block, send } = await renderPicker(false);
    await block.press(" ");
    await block.press("RETURN");
    expect(send).not.toHaveBeenCalled();
    expect(block.frame()).not.toContain("[x]");
  });
});
