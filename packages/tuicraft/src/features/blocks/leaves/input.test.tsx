import { afterEach, describe, expect, mock, test } from "bun:test";
import { act } from "react";
import { blockContext, destroyRendered, renderBlock, VARIANTS } from "../../../../test/block-harness.tsx";
import type { LeafProps } from "../../spec/schema.ts";
import { Input } from "./input.tsx";

afterEach(destroyRendered);

const props: LeafProps<"input"> = {
  prompt: "Name the release branch",
  placeholder: "release/x.y",
  send: "Create branch {text}",
};

async function renderInput(focused: boolean, send = mock((_text: string) => undefined)) {
  const context = blockContext({ width: 60, focused, send });
  const block = await renderBlock(
    <Input props={props} data={undefined} source={undefined} context={context} />,
    {
      width: 60,
      tokens: context.theme.tokens,
    },
  );
  const type = async (text: string) => {
    await act(async () => {
      await block.setup.mockInput.typeText(text);
    });
    await block.setup.renderOnce();
  };
  return { block, send, type };
}

describe("input block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width, focused: true });
      const block = await renderBlock(
        <Input props={props} data={undefined} source={undefined} context={context} />,
        {
          width,
          tokens: context.theme.tokens,
        },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("sends the typed text on enter", async () => {
    const { block, send, type } = await renderInput(true);
    await type("release/2.4");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("Create branch release/2.4");
    expect(block.frame()).toContain("✓ sent: Create branch release/2.4");
  });

  test("shows the exact text it will send while typing", async () => {
    const { block, send, type } = await renderInput(true);
    expect(block.frame()).not.toContain("sends:");
    await type("release/2.4");
    expect(block.frame()).toContain("sends: Create branch release/2.4");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledWith("Create branch release/2.4");
  });

  test("does nothing when the input is empty or blank", async () => {
    const { block, send, type } = await renderInput(true);
    await block.press("RETURN");
    await type("   ");
    await block.press("RETURN");
    expect(send).not.toHaveBeenCalled();
  });

  test("locks after sending", async () => {
    const { block, send, type } = await renderInput(true);
    await type("one");
    await block.press("RETURN");
    await type("two");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("ignores typing while unfocused", async () => {
    const { block, send, type } = await renderInput(false);
    await type("hello");
    await block.press("RETURN");
    expect(send).not.toHaveBeenCalled();
    expect(block.frame()).not.toContain("hello");
  });
});
