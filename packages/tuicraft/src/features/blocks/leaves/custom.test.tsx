import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { act, useSyncExternalStore } from "react";
import { blockContext, destroyRendered, renderBlock } from "../../../../test/block-harness.tsx";
import type { BlockContext } from "../types.ts";
import { Custom } from "./custom.tsx";
import { bundleCustomBlock, resolveBlockPath, stageCustomBundles } from "./custom-bundle.ts";
import { preloadCustomBlock } from "./custom-loader.ts";

const FIXTURES: Record<string, string> = {
  "lib/format.tsx": `
export const percent = (value: number) => \`\${Math.round(value * 100)}%\`;
export function Badge({ text, color }: { text: string; color: string }) {
  return <span fg={color}>{text}</span>;
}
`,
  "burndown.tsx": `
import { useTerminalDimensions } from "@opentui/react";
import { useEffect, useState } from "react";
import { Badge, percent } from "./lib/format.tsx";

export default function Burndown({ data, props, theme, send }: {
  data: { left: number };
  props: { title: string };
  theme: { tokens: { accent: string; text: string } };
  send: (text: string) => void;
}) {
  const [ratio] = useState(0.25);
  const { width } = useTerminalDimensions();
  useEffect(() => send("burndown mounted"), [send]);
  return (
    <text fg={theme.tokens.text}>
      {props.title} {data.left} left <Badge text={percent(ratio)} color={theme.tokens.accent} /> in {width}
    </text>
  );
}
`,
  "broken.tsx": "export default function Broken( { return <text>; }\n",
  "number.ts": "export default 42;\n",
  "version.tsx": "export default function Version() { return <text>first</text>; }\n",
  "deleted.tsx": "export default function Deleted() { return <text>approved</text>; }\n",
  "throws.tsx": `
export default function Throws(): never {
  throw new Error("burndown exploded");
}
`,
};

let directory = "";

beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "tuicraft-custom-"));
  for (const [name, source] of Object.entries(FIXTURES)) {
    mkdirSync(join(directory, name, ".."), { recursive: true });
    writeFileSync(join(directory, name), source);
  }
});

afterAll(() => rmSync(directory, { recursive: true, force: true }));

async function approveBlock(path: string, revision: string): Promise<void> {
  stageCustomBundles(revision, new Map([[path, await bundleCustomBlock(path)]]));
}

afterEach(destroyRendered);

async function renderCustomAt(path: string, revision: string, send = mock((_text: string) => undefined)) {
  const context = { ...blockContext({ width: 60, send }), appRevision: revision };
  const block = await renderBlock(
    <Custom
      props={{ file: path, props: { title: "Sprint 4" } }}
      data={{ left: 7 }}
      source={undefined}
      context={context}
    />,
    { width: 60, tokens: context.theme.tokens },
  );
  await act(async () => {
    await preloadCustomBlock(path, revision);
  });
  await block.setup.renderOnce();
  return { block, send };
}

async function renderCustom(file: string) {
  const path = join(directory, file);
  await approveBlock(path, path);
  return renderCustomAt(path, path);
}

function createCounter() {
  let count = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => count,
    bump: () => {
      count += 1;
      for (const listener of listeners) listener();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function Rerendering({
  counter,
  context,
  path,
  sent,
}: {
  counter: ReturnType<typeof createCounter>;
  context: BlockContext;
  path: string;
  sent: string[];
}) {
  const renders = useSyncExternalStore(counter.subscribe, counter.get);
  const fresh: BlockContext = { ...context, tick: renders, actions: { send: (text) => sent.push(text) } };
  return (
    <Custom
      props={{ file: path, props: { title: "Live" } }}
      data={{ left: 1 }}
      source={undefined}
      context={fresh}
    />
  );
}

describe("custom block", () => {
  test("loads a tsx file with local imports and hooks that share the host React", async () => {
    const { block, send } = await renderCustom("burndown.tsx");
    expect(block.frame()).toBe("Sprint 4 7 left 25% in 60");
    expect(block.colorOf("25%")).toBe("accent");
    expect(send).toHaveBeenCalledWith("burndown mounted");
  });

  const failures = [
    ["a syntax error", "broken.tsx", /Expected/],
    ["a missing file", "missing.tsx", /file not found/],
    [
      "a default export that is not a component",
      "number.ts",
      /default export must be a React function component/,
    ],
    ["a component that throws while rendering", "throws.tsx", /burndown exploded/],
  ] as const;

  for (const [name, file, message] of failures) {
    test(`shows ${name} inline in the danger colour`, async () => {
      const quiet = spyOn(console, "error").mockImplementation(() => undefined);
      const { block } = await renderCustom(file);
      quiet.mockRestore();
      const frame = block.frame();
      expect(frame).toContain("✕ custom block failed");
      expect(frame).toMatch(message);
      expect(block.colorOf("✕ custom block failed")).toBe("danger");
    });
  }

  test("hands the user block a stable send across host re-renders", async () => {
    const path = join(directory, "burndown.tsx");
    await approveBlock(path, "test");
    await preloadCustomBlock(path, "test");
    const counter = createCounter();
    const sent: string[] = [];
    const context = blockContext({ width: 60 });
    const block = await renderBlock(
      <Rerendering counter={counter} context={context} path={path} sent={sent} />,
      {
        width: 60,
        tokens: context.theme.tokens,
      },
    );
    for (const _ of [1, 2, 3]) {
      await act(async () => counter.bump());
      await block.setup.renderOnce();
    }
    expect(sent).toEqual(["burndown mounted"]);
  });

  test("keeps the approved code until the app is approved again", async () => {
    const path = join(directory, "version.tsx");
    await approveBlock(path, "approval-1");
    const approved = await preloadCustomBlock(path, "approval-1");
    writeFileSync(path, "export default function Version() { return <text>second</text>; }\n");
    const unchanged = await preloadCustomBlock(path, "approval-1");
    await approveBlock(path, "approval-2");
    const reapproved = await preloadCustomBlock(path, "approval-2");
    expect(unchanged).toBe(approved);
    expect(reapproved).not.toBe(approved);
    expect(reapproved.status).toBe("ready");
  });

  test("runs the approved bundle without building the file again", async () => {
    const path = join(directory, "deleted.tsx");
    await approveBlock(path, "deleted-approval");
    unlinkSync(path);
    const { block } = await renderCustomAt(path, "deleted-approval");
    expect(block.frame()).toBe("approved");
  });

  test("refuses a block that was never approved", async () => {
    const path = join(directory, "burndown.tsx");
    const state = await preloadCustomBlock(path, "never-approved");
    expect(state).toEqual({ status: "error", message: "this custom block was not part of the approved app" });
  });

  test("resolves relative paths against the working directory", () => {
    expect(resolveBlockPath("./blocks/a.tsx", "/work/app")).toBe("/work/app/blocks/a.tsx");
    expect(resolveBlockPath("/abs/a.tsx", "/work/app")).toBe("/abs/a.tsx");
  });
});
