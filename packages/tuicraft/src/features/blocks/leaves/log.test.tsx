import { afterEach, describe, expect, test } from "bun:test";
import {
  blockContext,
  destroyRendered,
  loadingSource,
  readySource,
  renderBlock,
  VARIANTS,
} from "../../../../test/block-harness.tsx";
import { asLogLines, compactStamp, Log, splitTimestamp, tail } from "./log.tsx";

afterEach(destroyRendered);

const stream = [
  "2026-12-22T09:14:02Z build started for commit 3b18e51",
  "2026-12-22T09:14:05Z installing 214 packages",
  "2026-12-22T09:14:31Z warn: peer dependency react@19 is newer than expected by an older plugin",
  "2026-12-22T09:14:40Z compiled 86 modules in 4.2s",
  "[09:14:41] running 312 tests",
  "[09:15:02] error: auth.test.ts > refresh rotates tokens failed",
  "09:15:03 312 tests, 1 failed",
  "deploy skipped",
];

describe("log helpers", () => {
  test("splits strings, arrays and json-lines objects into lines", () => {
    expect(asLogLines("a\nb\n\n")).toEqual(["a", "b"]);
    expect(asLogLines(["a", "b\nc"])).toEqual(["a", "b", "c"]);
    expect(asLogLines([{ message: "hi" }, { level: "info" }, 3])).toEqual(["hi", '{"level":"info"}', "3"]);
    expect(asLogLines(`\u001b[31mred\u001b[0m\tx`)).toEqual(["red  x"]);
  });

  test("separates leading timestamps", () => {
    expect(splitTimestamp("2026-12-22 09:14:02.123 started")).toEqual({
      timestamp: "2026-12-22 09:14:02.123",
      message: "started",
    });
    expect(splitTimestamp("[09:14:41] ok")).toEqual({ timestamp: "[09:14:41]", message: "ok" });
    expect(splitTimestamp("no stamp here")).toEqual({ timestamp: "", message: "no stamp here" });
  });

  test("shortens timestamps to the clock time on narrow widths", () => {
    expect(compactStamp("2026-12-22T09:14:31Z", 40)).toBe("09:14:31");
    expect(compactStamp("2026-12-22T09:14:31Z", 80)).toBe("2026-12-22T09:14:31Z");
    expect(compactStamp("[09:14:41]", 40)).toBe("09:14:41");
  });

  test("keeps the newest lines", () => {
    expect(tail(["a", "b", "c", "d"], 2).map((line) => line.message)).toEqual(["c", "d"]);
  });
});

describe("log block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`tails a stream at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Log
          props={{ bind: "deploy", lines: 6 }}
          data={stream}
          source={readySource(stream)}
          context={context}
        />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("waits for a loading stream", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Log props={{ bind: "deploy" }} data={undefined} source={loadingSource()} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("⠋ Waiting for output");
  });

  test("says when a ready stream is empty", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Log props={{ bind: "deploy" }} data={[]} source={readySource([])} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("No output yet");
  });
});
