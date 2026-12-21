import { describe, expect, test } from "bun:test";
import { streamDriver } from "../../src/features/sources/drivers/stream.ts";
import { splitLines } from "../../src/features/sources/line-splitter.ts";
import { tempDir, waitFor } from "../helpers/sandbox.ts";
import { sourceProbe } from "../helpers/source-probe.ts";

describe("stream driver", () => {
  test("emits an empty list at once, then a rolling window of the last lines", async () => {
    const probe = sourceProbe(tempDir("stream"));
    streamDriver({ stream: "printf 'one\\ntwo\\nthree\\nfour\\nfive\\n'", keep: 3 }, probe.context);
    expect(probe.values()[0]).toEqual([]);
    await waitFor(() => JSON.stringify(probe.values().at(-1)) === '["three","four","five"]', 3_000, "window");
  });

  test("parses json-lines and skips lines that are not JSON", async () => {
    const probe = sourceProbe(tempDir("stream"));
    streamDriver(
      { stream: 'printf \'{"a":1}\\nnoise\\n\\n{"a":2}\\n\'', parse: "json-lines" },
      probe.context,
    );
    await waitFor(() => (probe.values().at(-1) as unknown[]).length === 2, 3_000, "json lines");
    expect(probe.values().at(-1)).toEqual([{ a: 1 }, { a: 2 }]);
  });

  test("keeps the lines and reports the exit code and last stderr line when the stream fails", async () => {
    const probe = sourceProbe(tempDir("stream"));
    streamDriver(
      { stream: "echo started; echo 'tail: deploy.log: no such file' >&2; exit 1" },
      probe.context,
    );
    await waitFor(() => probe.errors().length === 1, 3_000, "stream failure");
    expect(probe.values().at(-1)).toEqual(["started"]);
    expect(probe.errors()[0]).toBe("stream exited with code 1: tail: deploy.log: no such file");
  });

  test("delivers lines from a long-running stream and kills it on stop", async () => {
    const cwd = tempDir("stream");
    const probe = sourceProbe(cwd);
    const stop = streamDriver(
      { stream: "i=0; while true; do i=$((i+1)); echo tick $i; sleep 0.02; done" },
      probe.context,
    );
    await waitFor(() => (probe.values().at(-1) as unknown[]).length >= 3, 3_000, "ticks");
    stop();
    const count = probe.events.length;
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(probe.events.length).toBe(count);
    expect(probe.errors()).toEqual([]);
  });
});

describe("line splitter", () => {
  test("splits across chunks, strips carriage returns and flushes the tail", () => {
    const lines: string[] = [];
    const splitter = splitLines((line) => lines.push(line));
    splitter.push("al");
    splitter.push("pha\r\nbe");
    splitter.push("ta\n\ngam");
    splitter.end();
    expect(lines).toEqual(["alpha", "beta", "", "gam"]);
  });
});
