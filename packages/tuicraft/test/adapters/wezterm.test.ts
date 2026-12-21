import { describe, expect, test } from "bun:test";
import { createWeztermAdapter } from "../../src/features/adapters/wezterm.ts";
import { fakeExec, noWait } from "../helpers/fake-exec.ts";

describe("wezterm adapter", () => {
  test("detects wezterm from WEZTERM_PANE", () => {
    const adapter = createWeztermAdapter(fakeExec().exec, noWait);
    expect(adapter.detect({ WEZTERM_PANE: "4" })).toBe(true);
    expect(adapter.detect({})).toBe(false);
    expect(adapter.originPane({ WEZTERM_PANE: "4" })).toBe("4");
  });

  test("splits the origin pane to the right and gives focus back to it", async () => {
    const { exec, calls } = fakeExec((call) =>
      call.args[1] === "split-pane" ? { stdout: "9\n" } : undefined,
    );
    const pane = await createWeztermAdapter(exec, noWait).openSplit({
      command: ["bun", "cli.ts", "sidecar", "--key", "k"],
      cwd: "/work",
      origin: "4",
      label: "tuicraft",
    });
    expect(pane).toBe("9");
    expect(calls).toEqual([
      {
        command: "wezterm",
        args: [
          "cli",
          "split-pane",
          "--pane-id",
          "4",
          "--right",
          "--percent",
          "42",
          "--cwd",
          "/work",
          "--",
          "bun",
          "cli.ts",
          "sidecar",
          "--key",
          "k",
        ],
      },
      { command: "wezterm", args: ["cli", "activate-pane", "--pane-id", "4"] },
    ]);
  });

  test("rejects a split that did not print a pane id", async () => {
    const { exec } = fakeExec(() => ({ code: 1, stderr: "no mux server" }));
    await expect(
      createWeztermAdapter(exec, noWait).openSplit({ command: ["x"], cwd: "/", origin: "4", label: "t" }),
    ).rejects.toThrow("wezterm could not open a split: no mux server");
  });

  test("sends text without bracketed paste to the origin pane, then a carriage return", async () => {
    const { exec, calls } = fakeExec((call) =>
      call.args[1] === "get-text" ? { stdout: "$ -n approve phase 2" } : undefined,
    );
    const delivery = await createWeztermAdapter(exec, noWait).sendText("4", "-n approve phase 2");
    expect(delivery).toEqual({ sent: true, confirmed: true });
    expect(calls.map((call) => call.args)).toEqual([
      ["cli", "send-text", "--pane-id", "4", "--no-paste", "--", "-n approve phase 2"],
      ["cli", "send-text", "--pane-id", "4", "--no-paste", "--", "\r"],
      ["cli", "get-text", "--pane-id", "4", "--start-line=-60"],
    ]);
  });

  test("finds live panes in the json pane list", async () => {
    const { exec, calls } = fakeExec(() => ({ stdout: JSON.stringify([{ pane_id: 4 }, { pane_id: 9 }]) }));
    const adapter = createWeztermAdapter(exec, noWait);
    expect(await adapter.isAlive("9")).toBe(true);
    expect(await adapter.isAlive("10")).toBe(false);
    await adapter.focus("9");
    expect(calls.map((call) => call.args)).toEqual([
      ["cli", "list", "--format", "json"],
      ["cli", "list", "--format", "json"],
      ["cli", "activate-pane", "--pane-id", "9"],
    ]);
  });

  test("treats unreadable pane lists as dead panes", async () => {
    const { exec } = fakeExec(() => ({ stdout: "not json" }));
    expect(await createWeztermAdapter(exec, noWait).isAlive("4")).toBe(false);
  });
});
