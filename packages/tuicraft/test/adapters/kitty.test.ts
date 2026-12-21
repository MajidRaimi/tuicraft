import { describe, expect, test } from "bun:test";
import {
  createKittyAdapter,
  escapeKittyText,
  KITTY_REMOTE_CONTROL_HELP,
  KITTY_SOCKET_HELP,
} from "../../src/features/adapters/kitty.ts";
import { fakeExec, noWait } from "../helpers/fake-exec.ts";

describe("kitty adapter", () => {
  test("detects kitty from KITTY_WINDOW_ID", () => {
    const adapter = createKittyAdapter(fakeExec().exec, noWait);
    expect(adapter.detect({ KITTY_WINDOW_ID: "2" })).toBe(true);
    expect(adapter.detect({})).toBe(false);
    expect(adapter.originPane({ KITTY_WINDOW_ID: "2" })).toBe("2");
  });

  test("requires a remote control socket so it never talks over the agent's terminal", () => {
    const adapter = createKittyAdapter(fakeExec().exec, noWait);
    expect(adapter.preflight?.({ KITTY_WINDOW_ID: "2" })).toBe(KITTY_SOCKET_HELP);
    expect(adapter.preflight?.({ KITTY_WINDOW_ID: "2", KITTY_LISTEN_ON: "unix:/tmp/kitty-1" })).toBeNull();
    expect(KITTY_SOCKET_HELP).toContain("listen_on unix:/tmp/kitty-{kitty_pid}");
  });

  test("launches a vertical split next to the origin window without taking focus", async () => {
    const { exec, calls } = fakeExec(() => ({ stdout: "5\n" }));
    const pane = await createKittyAdapter(exec, noWait).openSplit({
      command: ["bun", "cli.ts", "sidecar", "--key", "k"],
      cwd: "/work",
      origin: "2",
      label: "tuicraft",
    });
    expect(pane).toBe("5");
    expect(calls).toEqual([
      {
        command: "kitten",
        args: [
          "@",
          "launch",
          "--type=window",
          "--match=window_id:2",
          "--next-to=id:2",
          "--location=vsplit",
          "--bias=42",
          "--keep-focus",
          "--cwd=/work",
          "--title=tuicraft",
          "--",
          "bun",
          "cli.ts",
          "sidecar",
          "--key",
          "k",
        ],
      },
    ]);
  });

  test("explains how to enable remote control when kitty refuses", async () => {
    const { exec } = fakeExec(() => ({ code: 1, stderr: "Error: Remote control is disabled" }));
    const adapter = createKittyAdapter(exec, noWait);
    await expect(adapter.openSplit({ command: ["x"], cwd: "/", origin: "2", label: "t" })).rejects.toThrow(
      KITTY_REMOTE_CONTROL_HELP,
    );
    const delivery = await adapter.sendText("2", "hello");
    expect(delivery.sent).toBe(false);
    expect(delivery.detail).toContain(KITTY_REMOTE_CONTROL_HELP);
  });

  test("sends escaped text to the origin window by id, then a carriage return", async () => {
    const { exec, calls } = fakeExec((call) =>
      call.args[1] === "get-text" ? { stdout: "$ echo a\\b done" } : undefined,
    );
    const delivery = await createKittyAdapter(exec, noWait).sendText("2", "echo a\\b done");
    expect(delivery).toEqual({ sent: true, confirmed: true });
    expect(calls.map((call) => call.args)).toEqual([
      ["@", "send-text", "--match=id:2", "--", "echo a\\\\b done"],
      ["@", "send-text", "--match=id:2", "--", "\\r"],
      ["@", "get-text", "--match=id:2", "--extent=screen"],
    ]);
  });

  test("escapes backslashes so kitty does not read them as escapes", () => {
    expect(escapeKittyText("a\\nb")).toBe("a\\\\nb");
    expect(escapeKittyText("plain")).toBe("plain");
  });

  test("checks liveness and focuses by window id", async () => {
    const { exec, calls } = fakeExec((call) => (call.args[1] === "ls" ? { code: 1 } : undefined));
    const adapter = createKittyAdapter(exec, noWait);
    expect(await adapter.isAlive("5")).toBe(false);
    await adapter.focus("5");
    expect(calls.map((call) => call.args)).toEqual([
      ["@", "ls", "--match=id:5"],
      ["@", "focus-window", "--match=id:5"],
    ]);
  });
});
