import { describe, expect, test } from "bun:test";
import { createRexAdapter } from "../../src/features/adapters/rex.ts";
import { fakeExec, noWait } from "../helpers/fake-exec.ts";

const origin = "block:0001";

describe("rex adapter", () => {
  test("detects rex from REX_BLOCK", () => {
    const adapter = createRexAdapter(fakeExec().exec, noWait);
    expect(adapter.detect({ REX_BLOCK: origin })).toBe(true);
    expect(adapter.detect({})).toBe(false);
    expect(adapter.originPane({ REX_BLOCK: origin })).toBe(origin);
  });

  test("opens an unfocused split next to the origin block", async () => {
    const { exec, calls } = fakeExec(() => ({ stdout: "opened\nblock:0002\n" }));
    const pane = await createRexAdapter(exec, noWait).openSplit({
      command: ["bun", "cli.ts", "sidecar"],
      cwd: "/work",
      origin,
      label: "tuicraft",
    });
    expect(pane).toBe("block:0002");
    expect(calls[0]).toEqual({
      command: "rex",
      args: [
        "split",
        "-s",
        origin,
        "-b",
        origin,
        "--split=right",
        "--ratio",
        "42",
        "--label",
        "tuicraft",
        "--focus=false",
        "--cwd",
        "/work",
        "--",
        "bun",
        "cli.ts",
        "sidecar",
      ],
    });
  });

  test("sends text to the origin block by id and confirms it on screen", async () => {
    const { exec, calls } = fakeExec((call) =>
      call.args[0] === "capture" ? { stdout: "> ship it" } : undefined,
    );
    expect(await createRexAdapter(exec, noWait).sendText(origin, "ship it")).toEqual({
      sent: true,
      confirmed: true,
    });
    expect(calls.map((call) => call.args)).toEqual([
      ["send", "-s", origin, "-b", origin, "--", "ship it"],
      ["send-key", "-s", origin, "-b", origin, "Enter"],
      ["capture", "-s", origin, "-b", origin, "--trim"],
    ]);
  });

  test("marks a delivery unconfirmed when the text is not on screen", async () => {
    const { exec } = fakeExec(() => ({ stdout: "something else" }));
    expect(await createRexAdapter(exec, noWait).sendText(origin, "ship it")).toEqual({
      sent: true,
      confirmed: false,
    });
  });
});
