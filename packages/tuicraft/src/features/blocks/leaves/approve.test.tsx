import { afterEach, describe, expect, mock, test } from "bun:test";
import { blockContext, destroyRendered, renderBlock, VARIANTS } from "../../../../test/block-harness.tsx";
import type { LeafProps } from "../../spec/schema.ts";
import { Approve } from "./approve.tsx";

afterEach(destroyRendered);

const props: LeafProps<"approve"> = {
  prompt: "Ship phase 2?",
  send: "Approved phase 2",
  reject: "Hold phase 2",
  approveLabel: "Ship",
  rejectLabel: "Hold",
};

async function renderApprove(
  focused: boolean,
  overrides: Partial<LeafProps<"approve">> = {},
  send = mock((_text: string) => undefined),
) {
  const context = blockContext({ width: 60, focused, send });
  const block = await renderBlock(
    <Approve props={{ ...props, ...overrides }} data={undefined} source={undefined} context={context} />,
    { width: 60, tokens: context.theme.tokens },
  );
  return { block, send };
}

describe("approve block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width, focused: true });
      const block = await renderBlock(
        <Approve props={props} data={undefined} source={undefined} context={context} />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("approves with y", async () => {
    const { block, send } = await renderApprove(true);
    await block.press("y");
    expect(send).toHaveBeenCalledWith("Approved phase 2");
    expect(block.frame()).toContain("✓ sent: Approved phase 2");
  });

  test("rejects with n", async () => {
    const { block, send } = await renderApprove(true);
    await block.press("n");
    expect(send).toHaveBeenCalledWith("Hold phase 2");
  });

  test("moves between buttons with the arrows and answers on enter", async () => {
    const { block, send } = await renderApprove(true);
    await block.press("ARROW_RIGHT");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledWith("Hold phase 2");
  });

  test("stays on approve when there is no reject message", async () => {
    const { block, send } = await renderApprove(true, { reject: undefined });
    await block.press("ARROW_RIGHT");
    await block.press("n");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("Approved phase 2");
    expect(block.frame()).not.toContain("undefined");
    expect(block.frame()).not.toContain("Hold");
  });

  test("locks after answering", async () => {
    const { block, send } = await renderApprove(true);
    await block.press("y");
    await block.press("n");
    await block.press("RETURN");
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("ignores keys while unfocused", async () => {
    const { block, send } = await renderApprove(false);
    await block.press("y");
    await block.press("RETURN");
    expect(send).not.toHaveBeenCalled();
  });
});
