import { afterEach, describe, expect, mock, test } from "bun:test";
import {
  blockContext,
  createLiveValue,
  destroyRendered,
  errorSource,
  type LiveValue,
  readySource,
  renderBlock,
  useLiveValue,
  VARIANTS,
  WIDTHS,
} from "../../../test/block-harness.tsx";
import type { SourceHub, SourceState } from "../sources/types.ts";
import { formatIssues, parseAppText } from "../spec/parse.ts";
import type { BlockNode } from "../spec/schema.ts";
import { digitIndex, Layout, shouldStack, splitWidth } from "./layout.tsx";

afterEach(destroyRendered);

function staticHub(states: Record<string, SourceState>): SourceHub {
  return {
    get: (name) => states[name],
    subscribe: () => () => undefined,
    push: () => false,
    stop: () => undefined,
  };
}

const runs = [
  { name: "deploy api", status: "completed", secs: 142 },
  { name: "lint and typecheck", status: "in_progress", secs: 38 },
];

const hub = staticHub({ ci: readySource(runs), broken: errorSource("gh: not logged in") });

const dashboard: BlockNode[] = [
  { kind: "leaf", type: "text", id: "intro", props: { text: "## Auth rollout\nPhase **2** of 3" } },
  {
    kind: "columns",
    type: "columns",
    id: "cols",
    children: [
      {
        kind: "card",
        type: "card",
        id: "ci-card",
        title: "Checks",
        children: [
          {
            kind: "leaf",
            type: "table",
            id: "ci",
            props: { bind: "ci", columns: ["name", "status", "secs"] },
          },
        ],
      },
      {
        kind: "card",
        type: "card",
        id: "todo-card",
        title: "Follow ups",
        children: [
          {
            kind: "leaf",
            type: "checklist",
            id: "todo",
            props: {
              items: [{ label: "Rotate signing keys", checked: true }, { label: "Email the beta group" }],
            },
          },
        ],
      },
    ],
  },
  { kind: "leaf", type: "progress", id: "bar", props: { value: 0.6, label: "Sessions migrated" } },
];

const tabbed: BlockNode[] = [
  {
    kind: "tabs",
    type: "tabs",
    id: "tabs",
    tabs: [
      { title: "Plan", children: [{ kind: "leaf", type: "text", id: "plan", props: { text: "plan body" } }] },
      {
        title: "Checks",
        children: [
          {
            kind: "leaf",
            type: "checklist",
            id: "list",
            props: { items: [{ label: "first" }, { label: "second" }], send: "done {checked}" },
          },
          { kind: "leaf", type: "checklist", id: "extra", props: { items: [{ label: "third" }] } },
        ],
      },
      {
        title: "Notes",
        children: [{ kind: "leaf", type: "input", id: "note", props: { prompt: "Note", send: "{value}" } }],
      },
    ],
  },
];

function layoutContext(options: { width: number; mode?: "light" | "dark"; send?: (text: string) => void }) {
  const { focused: _focused, ...context } = blockContext(options);
  return context;
}

interface Scene {
  focusedId: string | undefined;
  width: number;
  states: Record<string, SourceState>;
}

function createScene(initial: Partial<Scene>): LiveValue<Scene> {
  return createLiveValue<Scene>({ focusedId: undefined, width: 60, states: {}, ...initial });
}

type SceneStore = LiveValue<Scene>;

interface LiveLayoutProps {
  nodes: BlockNode[];
  scene: SceneStore;
  send?: (text: string) => void;
}

function LiveLayout({ nodes, scene, send }: LiveLayoutProps) {
  const { focusedId, width, states } = useLiveValue(scene);
  const context = layoutContext({ width, ...(send ? { send } : {}) });
  return <Layout nodes={nodes} hub={staticHub(states)} context={context} focusedId={focusedId} />;
}

async function renderScene(nodes: BlockNode[], scene: SceneStore, send?: (text: string) => void) {
  const { tokens } = blockContext().theme;
  const view = await renderBlock(<LiveLayout nodes={nodes} scene={scene} {...(send ? { send } : {})} />, {
    width: scene.get().width,
    tokens,
  });
  return {
    ...view,
    update: async (next: Partial<Scene>) => {
      await scene.set({ ...scene.get(), ...next });
      await view.rerender();
    },
  };
}

describe("layout helpers", () => {
  test("splits width into columns and spreads the remainder", () => {
    expect(splitWidth(80, 2)).toEqual([39, 39]);
    expect(splitWidth(81, 2)).toEqual([40, 39]);
    expect(splitWidth(120, 3)).toEqual([39, 39, 38]);
  });

  test("stacks narrow layouts and columns that would get too thin", () => {
    expect(shouldStack(69, 2)).toBe(true);
    expect(shouldStack(70, 2)).toBe(false);
    expect(shouldStack(80, 4)).toBe(true);
    expect(shouldStack(120, 4)).toBe(false);
  });

  test("maps number keys to tab indexes", () => {
    expect(digitIndex("1")).toBe(0);
    expect(digitIndex("9")).toBe(8);
    expect(digitIndex("0")).toBeUndefined();
    expect(digitIndex("a")).toBeUndefined();
  });
});

describe("layout", () => {
  for (const { mode, width } of VARIANTS) {
    test(`lays out columns and cards at ${width} columns in ${mode}`, async () => {
      const context = layoutContext({ mode, width });
      const block = await renderBlock(
        <Layout nodes={dashboard} hub={hub} context={context} focusedId={undefined} />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  for (const { mode, width } of VARIANTS) {
    test(`renders a tab bar at ${width} columns in ${mode}`, async () => {
      const context = layoutContext({ mode, width });
      const block = await renderBlock(
        <Layout nodes={tabbed} hub={hub} context={context} focusedId={undefined} />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("number keys switch tabs", async () => {
    const context = layoutContext({ width: 60 });
    const block = await renderBlock(
      <Layout nodes={tabbed} hub={hub} context={context} focusedId={undefined} />,
      {
        width: 60,
        tokens: context.theme.tokens,
      },
    );
    expect(block.frame()).toContain("plan body");
    await block.press("2");
    expect(block.frame()).toContain("second");
    expect(block.frame()).not.toContain("plan body");
    await block.press("7");
    expect(block.frame()).toContain("second");
    await block.press("1");
    expect(block.frame()).toContain("plan body");
  });

  test("opens on the first tab even when focus starts in a later one", async () => {
    const view = await renderScene(tabbed, createScene({ focusedId: "list" }));
    expect(view.frame()).toContain("plan body");
  });

  test("blocks in hidden tabs lose focus so their keys do nothing", async () => {
    const send = mock((_text: string) => undefined);
    const view = await renderScene(tabbed, createScene({ focusedId: "list" }), send);
    await view.press(" ");
    await view.press("RETURN");
    expect(send).not.toHaveBeenCalled();
    await view.press("2");
    await view.press(" ");
    await view.press("RETURN");
    expect(send).toHaveBeenCalledWith("done first");
  });

  test("moving focus into a hidden tab reveals it", async () => {
    const view = await renderScene(tabbed, createScene({}));
    expect(view.frame()).toContain("plan body");
    await view.update({ focusedId: "list" });
    expect(view.frame()).toContain("second");
  });

  test("moving focus to another block in a tab you left reveals it again", async () => {
    const view = await renderScene(tabbed, createScene({}));
    await view.update({ focusedId: "list" });
    await view.press("1");
    expect(view.frame()).toContain("plan body");
    await view.update({ focusedId: "extra" });
    expect(view.frame()).toContain("third");
  });

  test("number keys are left to a focused input", async () => {
    const view = await renderScene(tabbed, createScene({}));
    await view.update({ focusedId: "note" });
    expect(view.frame()).not.toContain("plan body");
    await view.press("1");
    expect(view.frame()).not.toContain("plan body");
  });

  test("keeps block state when columns collapse into rows", async () => {
    const nodes: BlockNode[] = [
      {
        kind: "columns",
        type: "columns",
        id: "cols",
        children: [
          { kind: "leaf", type: "checklist", id: "todo", props: { items: [{ label: "a" }, { label: "b" }] } },
          { kind: "leaf", type: "text", id: "side", props: { text: "side note" } },
        ],
      },
    ];
    const view = await renderScene(nodes, createScene({ width: 80, focusedId: "todo" }));
    await view.press(" ");
    expect(view.frame()).toContain("1/2 checked");
    await view.update({ width: 60 });
    expect(view.frame()).toContain("1/2 checked");
    expect(view.frame().split("\n").at(-1)).toBe("side note");
  });

  test("keeps block state when a source fails and recovers", async () => {
    const nodes: BlockNode[] = [{ kind: "leaf", type: "checklist", id: "todo", props: { bind: "todo" } }];
    const ready = readySource(["a", "b"]);
    const view = await renderScene(nodes, createScene({ focusedId: "todo", states: { todo: ready } }));
    await view.press(" ");
    await view.update({ states: { todo: { ...ready, status: "error", error: "timed out" } } });
    expect(view.frame()).toContain("✕ todo failed: timed out");
    expect(view.frame()).toContain("1/2 checked");
    await view.update({ states: { todo: ready } });
    expect(view.frame()).not.toContain("failed");
    expect(view.frame()).toContain("1/2 checked");
  });

  for (const width of WIDTHS) {
    test(`renders the plan example at ${width} columns`, async () => {
      const parsed = parseAppText(
        await Bun.file(new URL("../../../examples/plan.yaml", import.meta.url)).text(),
      );
      if (!parsed.ok) throw new Error(formatIssues(parsed.issues));
      const steps = parsed.app.sources.steps;
      const states = {
        steps: readySource(steps && "push" in steps ? steps.push : []),
        clock: readySource("12:04:55"),
      };
      const view = await renderScene(parsed.app.layout, createScene({ width, states }));
      const frame = view.frame();
      expect(frame).toContain("Add the OAuth provider");
      expect(frame).toContain("12:04:55");
      expect(frame).toContain("Ship phase 2?");
      expect(frame.split("\n").every((line) => line.length <= width)).toBe(true);
      expect(view.strayColors()).toEqual([]);
    });
  }

  test("shows a source error above the block that binds it", async () => {
    const context = layoutContext({ width: 60 });
    const nodes: BlockNode[] = [
      { kind: "leaf", type: "table", id: "t", props: { bind: "broken", columns: ["name"] } },
    ];
    const block = await renderBlock(
      <Layout nodes={nodes} hub={hub} context={context} focusedId={undefined} />,
      {
        width: 60,
        tokens: context.theme.tokens,
      },
    );
    expect(block.frame().split("\n")[0]).toBe("✕ broken failed: gh: not logged in");
    expect(block.colorOf("broken failed")).toBe("danger");
  });
});
