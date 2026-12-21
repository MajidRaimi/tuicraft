import { describe, expect, test } from "bun:test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { cmdDriver } from "../../src/features/sources/drivers/cmd.ts";
import { tempDir, waitFor } from "../helpers/sandbox.ts";
import { sourceProbe } from "../helpers/source-probe.ts";

describe("cmd driver", () => {
  test("runs the command in the app folder and parses its output", async () => {
    const cwd = tempDir("cmd");
    mkdirSync(join(cwd, "sub"));
    const probe = sourceProbe(cwd);
    const stop = cmdDriver({ cmd: 'basename "$PWD"', cwd: "sub", parse: "text" }, probe.context);
    await waitFor(() => probe.events.length > 0, 3_000, "cmd output");
    stop();
    expect(probe.values()).toEqual(["sub"]);
  });

  test("repeats on an interval until stopped", async () => {
    const probe = sourceProbe(tempDir("cmd"));
    const stop = cmdDriver({ cmd: "printf 1", every: "20ms" }, probe.context);
    await waitFor(() => probe.values().length >= 3, 3_000, "three runs");
    stop();
    const count = probe.events.length;
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(probe.events.length).toBe(count);
    expect(probe.values()[0]).toBe(1);
  });

  test("fails with the last stderr line", async () => {
    const probe = sourceProbe(tempDir("cmd"));
    cmdDriver({ cmd: "echo first >&2; echo 'gh: not logged in' >&2; exit 4" }, probe.context);
    await waitFor(() => probe.events.length > 0, 3_000, "cmd failure");
    expect(probe.errors()).toEqual(["gh: not logged in"]);
  });

  test("times out slow commands", async () => {
    const probe = sourceProbe(tempDir("cmd"));
    cmdDriver({ cmd: "sleep 5", timeout: "50ms" }, probe.context);
    await waitFor(() => probe.events.length > 0, 3_000, "cmd timeout");
    expect(probe.errors()).toEqual(["timed out after 50ms"]);
  });
});
