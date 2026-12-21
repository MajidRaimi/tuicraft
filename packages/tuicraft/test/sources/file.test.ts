import { describe, expect, test } from "bun:test";
import { renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileDriver } from "../../src/features/sources/drivers/file.ts";
import { tempDir, waitFor } from "../helpers/sandbox.ts";
import { sourceProbe } from "../helpers/source-probe.ts";

describe("file driver", () => {
  test("reads the file relative to the app folder and re-reads it when it changes", async () => {
    const cwd = tempDir("file");
    writeFileSync(join(cwd, "status.json"), JSON.stringify({ phase: 1 }));
    const probe = sourceProbe(cwd);
    const stop = fileDriver({ file: "status.json" }, probe.context);
    await waitFor(() => probe.values().length === 1, 3_000, "first read");
    writeFileSync(join(cwd, "status.json"), JSON.stringify({ phase: 2 }));
    await waitFor(() => probe.values().length >= 2, 3_000, "re-read after change");
    stop();
    expect(probe.values()[0]).toEqual({ phase: 1 });
    expect(probe.values().at(-1)).toEqual({ phase: 2 });
  });

  test("debounces bursts of writes into one read", async () => {
    const cwd = tempDir("file");
    const path = join(cwd, "log.txt");
    writeFileSync(path, "0");
    const probe = sourceProbe(cwd);
    const stop = fileDriver({ file: "log.txt", parse: "text" }, probe.context);
    await waitFor(() => probe.values().length === 1, 3_000, "first read");
    for (let index = 1; index <= 5; index++) writeFileSync(path, String(index));
    await waitFor(() => probe.values().at(-1) === "5", 3_000, "last write");
    await new Promise((resolve) => setTimeout(resolve, 150));
    stop();
    expect(probe.values().length).toBeLessThanOrEqual(3);
  });

  test("follows files that editors replace by renaming", async () => {
    const cwd = tempDir("file");
    writeFileSync(join(cwd, "plan.txt"), "old");
    const probe = sourceProbe(cwd);
    const stop = fileDriver({ file: "plan.txt", parse: "text" }, probe.context);
    await waitFor(() => probe.values().length === 1, 3_000, "first read");
    writeFileSync(join(cwd, "plan.txt.tmp"), "new");
    renameSync(join(cwd, "plan.txt.tmp"), join(cwd, "plan.txt"));
    await waitFor(() => probe.values().at(-1) === "new", 3_000, "renamed file");
    stop();
  });

  test("waits for a missing file and picks it up once created", async () => {
    const cwd = tempDir("file");
    const probe = sourceProbe(cwd);
    const stop = fileDriver({ file: "later.json", parse: "json" }, probe.context);
    await waitFor(() => probe.errors().length >= 1, 3_000, "missing file error");
    expect(probe.errors()[0]).toBe("later.json does not exist yet; waiting for it");
    writeFileSync(join(cwd, "later.json"), "[1,2]");
    await waitFor(() => probe.values().length === 1, 3_000, "created file");
    stop();
    expect(probe.values()[0]).toEqual([1, 2]);
  });

  test("reports invalid JSON when parse is json", async () => {
    const cwd = tempDir("file");
    writeFileSync(join(cwd, "bad.json"), "{nope");
    const probe = sourceProbe(cwd);
    const stop = fileDriver({ file: "bad.json", parse: "json" }, probe.context);
    await waitFor(() => probe.errors().length >= 1, 3_000, "parse error");
    stop();
    expect(probe.errors()[0]).toStartWith("bad.json is not valid JSON");
  });

  test("does not repeat an identical failure on every change", async () => {
    const cwd = tempDir("file");
    writeFileSync(join(cwd, "bad.json"), "{nope");
    const probe = sourceProbe(cwd);
    const stop = fileDriver({ file: "bad.json", parse: "json" }, probe.context);
    await waitFor(() => probe.errors().length >= 1, 3_000, "first parse error");
    writeFileSync(join(cwd, "bad.json"), "{nope");
    await new Promise((resolve) => setTimeout(resolve, 400));
    stop();
    expect(probe.errors()).toHaveLength(1);
  });

  test("reports a folder that cannot be watched", async () => {
    const probe = sourceProbe(tempDir("file"));
    const stop = fileDriver({ file: "no/such/dir/x.json" }, probe.context);
    await waitFor(() => probe.errors().length >= 1, 3_000, "watch error");
    stop();
    expect(probe.errors()[0]).toStartWith("cannot watch");
  });
});
