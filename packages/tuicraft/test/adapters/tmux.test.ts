import { describe, expect, test } from "bun:test";
import { createTmuxAdapter } from "../../src/features/adapters/tmux.ts";
import { fakeExec, noWait } from "../helpers/fake-exec.ts";

const split = { command: ["bun", "cli.ts", "sidecar"], cwd: "/work", origin: "%3", label: "tuicraft" };

describe("tmux adapter", () => {
  test("detects tmux from TMUX and TMUX_PANE", () => {
    const adapter = createTmuxAdapter(fakeExec().exec, noWait);
    expect(adapter.detect({ TMUX: "/tmp/tmux,1,0", TMUX_PANE: "%3" })).toBe(true);
    expect(adapter.detect({ TMUX_PANE: "%3" })).toBe(false);
    expect(adapter.originPane({ TMUX_PANE: "%3" })).toBe("%3");
  });

  test("opens a detached split to the right of the origin pane", async () => {
    const { exec, calls } = fakeExec(() => ({ stdout: "%7\n" }));
    const pane = await createTmuxAdapter(exec, noWait).openSplit(split);
    expect(pane).toBe("%7");
    expect(calls).toEqual([
      {
        command: "tmux",
        args: [
          "split-window",
          "-h",
          "-d",
          "-t",
          "%3",
          "-c",
          "/work",
          "-l",
          "42%",
          "-P",
          "-F",
          "#{pane_id}",
          "--",
          "bun",
          "cli.ts",
          "sidecar",
        ],
      },
    ]);
  });

  test("reports a failed split with the tmux error", async () => {
    const { exec } = fakeExec(() => ({ code: 1, stderr: "no space for new pane" }));
    await expect(createTmuxAdapter(exec, noWait).openSplit(split)).rejects.toThrow(
      "tmux could not open a split: no space for new pane",
    );
  });

  test("types literally into the origin pane by id, presses Enter and confirms", async () => {
    const { exec, calls } = fakeExec((call) =>
      call.args[0] === "capture-pane" ? { stdout: "$ approved phase 2\n" } : undefined,
    );
    const delivery = await createTmuxAdapter(exec, noWait).sendText("%3", "approved\nphase 2");
    expect(delivery).toEqual({ sent: true, confirmed: true });
    expect(calls.map((call) => call.args)).toEqual([
      ["send-keys", "-t", "%3", "-l", "--", "approved phase 2"],
      ["send-keys", "-t", "%3", "Enter"],
      ["capture-pane", "-p", "-t", "%3", "-S", "-60"],
    ]);
  });

  test("returns the tmux error when typing fails", async () => {
    const { exec } = fakeExec(() => ({ code: 1, stderr: "can't find pane: %3" }));
    expect(await createTmuxAdapter(exec, noWait).sendText("%3", "hi")).toEqual({
      sent: false,
      confirmed: false,
      detail: "can't find pane: %3",
    });
  });

  test("checks liveness and focuses by pane id", async () => {
    const { exec, calls } = fakeExec((call) =>
      call.args[0] === "display-message" ? { code: 1 } : undefined,
    );
    const adapter = createTmuxAdapter(exec, noWait);
    expect(await adapter.isAlive("%9")).toBe(false);
    await adapter.focus("%7");
    expect(calls.map((call) => call.args)).toEqual([
      ["display-message", "-p", "-t", "%9", "#{pane_id}"],
      ["select-pane", "-t", "%7"],
    ]);
  });
});
