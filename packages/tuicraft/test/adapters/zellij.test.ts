import { describe, expect, test } from "bun:test";
import {
  createZellijAdapter,
  ZELLIJ_UPGRADE_HELP,
  zellijPaneId,
} from "../../src/features/adapters/zellij.ts";
import { fakeExec, noWait } from "../helpers/fake-exec.ts";

describe("zellij adapter", () => {
  test("detects zellij from ZELLIJ_PANE_ID", () => {
    const adapter = createZellijAdapter(fakeExec().exec, noWait);
    expect(adapter.detect({ ZELLIJ: "0", ZELLIJ_PANE_ID: "3" })).toBe(true);
    expect(adapter.detect({ ZELLIJ: "0" })).toBe(false);
    expect(adapter.originPane({ ZELLIJ_PANE_ID: "3" })).toBe("3");
  });

  test("normalizes bare pane numbers to terminal pane ids", () => {
    expect(zellijPaneId("3")).toBe("terminal_3");
    expect(zellijPaneId("terminal_5")).toBe("terminal_5");
  });

  const split = {
    command: ["bun", "cli.ts", "sidecar", "--key", "k"],
    cwd: "/work",
    origin: "3",
    label: "tuicraft",
  };
  const newPane = ["action", "new-pane", "--direction", "right", "--cwd", "/work", "--name", "tuicraft"];
  const sidecar = ["--", "bun", "cli.ts", "sidecar", "--key", "k"];

  test("opens an unfocused pane to the right of the pane the command ran in", async () => {
    const { exec, calls } = fakeExec(() => ({ stdout: "terminal_8\n" }));
    expect(await createZellijAdapter(exec, noWait).openSplit(split)).toBe("terminal_8");
    expect(calls).toEqual([{ command: "zellij", args: [...newPane, "--no-focus", ...sidecar] }]);
  });

  test("on zellij without --no-focus, opens the pane and focuses the origin pane again", async () => {
    const { exec, calls } = fakeExec((call) =>
      call.args.includes("--no-focus")
        ? { code: 2, stderr: "error: unexpected argument '--no-focus' found" }
        : { stdout: "terminal_8\n" },
    );
    expect(await createZellijAdapter(exec, noWait).openSplit(split)).toBe("terminal_8");
    expect(calls.map((call) => call.args)).toEqual([
      [...newPane, "--no-focus", ...sidecar],
      [...newPane, ...sidecar],
      ["action", "focus-pane-id", "terminal_3"],
    ]);
  });

  test("writes to the origin pane by id, sends Enter to it and reads its screen", async () => {
    const { exec, calls } = fakeExec((call) =>
      call.args[1] === "dump-screen" ? { stdout: "> approved phase 2" } : undefined,
    );
    const delivery = await createZellijAdapter(exec, noWait).sendText("3", "approved phase 2");
    expect(delivery).toEqual({ sent: true, confirmed: true });
    expect(calls.map((call) => call.args)).toEqual([
      ["action", "write-chars", "--pane-id", "terminal_3", "--", "approved phase 2"],
      ["action", "send-keys", "--pane-id", "terminal_3", "Enter"],
      ["action", "dump-screen", "--pane-id", "terminal_3"],
    ]);
  });

  test("refuses to fall back to the focused pane on zellij without --pane-id", async () => {
    const { exec, calls } = fakeExec(() => ({
      code: 2,
      stderr: "error: unexpected argument '--pane-id' found",
    }));
    const delivery = await createZellijAdapter(exec, noWait).sendText("3", "approved");
    expect(delivery.sent).toBe(false);
    expect(delivery.confirmed).toBe(false);
    expect(delivery.detail).toContain(ZELLIJ_UPGRADE_HELP);
    expect(calls).toHaveLength(1);
  });

  test("finds live panes in list-panes output", async () => {
    const table =
      "PANE_ID      TYPE      TITLE\nterminal_3   terminal  claude\nplugin_0     plugin    tab-bar\n";
    const { exec, calls } = fakeExec(() => ({ stdout: table }));
    const adapter = createZellijAdapter(exec, noWait);
    expect(await adapter.isAlive("3")).toBe(true);
    expect(await adapter.isAlive("terminal_9")).toBe(false);
    await adapter.focus("terminal_8");
    expect(calls.map((call) => call.args)).toEqual([
      ["action", "list-panes"],
      ["action", "list-panes"],
      ["action", "focus-pane-id", "terminal_8"],
    ]);
  });

  test("reports a failed new-pane", async () => {
    const { exec } = fakeExec(() => ({ code: 1, stderr: "not inside a zellij session" }));
    await expect(
      createZellijAdapter(exec, noWait).openSplit({ command: ["x"], cwd: "/", origin: "3", label: "t" }),
    ).rejects.toThrow("zellij could not open a split: not inside a zellij session");
  });
});
