import { afterEach, describe, expect, test } from "bun:test";
import { SidecarApp } from "../../src/features/sidecar/app.tsx";
import { createSidecarStore, type SidecarStore, TRUST_ARM_MS } from "../../src/features/sidecar/store.ts";
import { parseApp } from "../../src/features/spec/parse.ts";
import { resolveTheme } from "../../src/features/themes/registry.ts";
import { destroyRendered, renderBlock } from "../block-harness.tsx";
import { tempDir } from "../helpers/sandbox.ts";

afterEach(destroyRendered);

const SPEC = {
  title: "Rollout",
  theme: "neutral",
  layout: [
    { text: { text: "Phase 2" } },
    {
      columns: [
        { card: { title: "Left", children: [{ text: { text: "left body" } }] } },
        {
          card: {
            title: "Right",
            children: [{ checklist: { items: [{ label: "one" }, { label: "two" }] } }],
          },
        },
      ],
    },
    {
      tabs: [
        {
          title: "Plan",
          children: [
            {
              rows: [
                { card: { title: "Nested", children: [{ text: { text: "nested body" } }] } },
                { progress: { value: 0.5, label: "Half" } },
              ],
            },
          ],
        },
        { title: "Notes", children: [{ text: { text: "notes body" } }] },
      ],
    },
    { choose: { prompt: "Which store?", options: ["Postgres", "MySQL"], send: "Use {value}" } },
    { approve: { prompt: "Ship?", send: "ship it" } },
    { input: { prompt: "Note", send: "{text}" } },
  ],
};

function rolloutApp(extra: Record<string, unknown> = {}) {
  const parsed = parseApp({ ...SPEC, ...extra });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues));
  return parsed.app;
}

async function renderPending(width: number, extra: Record<string, unknown> = {}) {
  let time = 0;
  const store = createSidecarStore({ now: () => time });
  await store.open("rollout", rolloutApp(extra), tempDir("app-layout"));
  const { tokens } = resolveTheme("neutral", "dark");
  const view = await renderBlock(<SidecarApp store={store} send={() => undefined} />, {
    width,
    height: 60,
    tokens,
  });
  const advance = (ms: number) => {
    time += ms;
  };
  return { view, store, advance };
}

async function renderSidecar(width: number) {
  const pending = await renderPending(width);
  pending.advance(TRUST_ARM_MS);
  pending.store.answerTrust(true);
  await pending.view.rerender();
  return pending;
}

const approved = (store: SidecarStore) => store.getState().apps[0]?.trust.approved;

function rightEdges(frame: string, corner: string): number[] {
  return frame
    .split("\n")
    .filter((line) => line.trimEnd().endsWith(corner))
    .map((line) => line.trimEnd().length);
}

describe("sidecar layout", () => {
  for (const width of [80, 160]) {
    test(`fills ${width} columns`, async () => {
      const { view, store } = await renderSidecar(width);
      await view.settle(() => view.frame().includes("Which store?"));
      const frame = view.frame();
      store.stopAll();
      const edge = rightEdges(frame, "╮");
      expect(edge.length).toBeGreaterThanOrEqual(4);
      for (const column of edge) expect(column).toBeGreaterThanOrEqual(width - 3);
      expect(frame).toMatchSnapshot();
    });
  }

  test("the header shows the mark and app tabs without the theme label", async () => {
    const { view, store } = await renderSidecar(80);
    const header =
      view
        .frame()
        .split("\n")
        .find((line) => line.includes("tuicraft")) ?? "";
    store.stopAll();
    expect(header.trim()).toBe("tuicraft [1 Rollout]");
  });

  test("the trust screen ignores y until it unlocks, then approves", async () => {
    const fresh = { sources: { clock: { cmd: `echo ${Date.now()}-${Math.random()}` } } };
    const { view, store, advance } = await renderPending(80, fresh);
    expect(view.frame()).toContain("Keys unlock in a moment");
    await view.press("y");
    expect(approved(store)).toBe(false);
    advance(TRUST_ARM_MS);
    expect(await view.settle(() => view.frame().includes("Y allow and run"))).toBe(true);
    await view.press("y");
    expect(approved(store)).toBe(true);
    store.stopAll();
  });
});
