import { afterEach, describe, expect, test } from "bun:test";
import {
  blockContext,
  createLiveValue,
  destroyRendered,
  type LiveValue,
  loadingSource,
  readySource,
  renderBlock,
  useLiveValue,
  VARIANTS,
} from "../../../../test/block-harness.tsx";
import { resolveTheme } from "../../themes/registry.ts";
import type { ThemeMode } from "../../themes/types.ts";
import { blend, Diff, diffTints, normalizeHunks, splitPatch } from "./diff.tsx";

afterEach(destroyRendered);

const patch = [
  "diff --git a/src/auth.ts b/src/auth.ts",
  "index 3b18e51..a9c2f04 100644",
  "--- a/src/auth.ts",
  "+++ b/src/auth.ts",
  "@@ -1,5 +1,6 @@",
  ' import { db } from "./db";',
  "-export function login(user: string) {",
  "+export async function login(user: string, token: string) {",
  "+  await db.sessions.verify(token);",
  "   return db.users.find(user);",
  " }",
  "diff --git a/README.md b/README.md",
  "--- a/README.md",
  "+++ b/README.md",
  "@@ -3,2 +3,2 @@",
  "-Sign in with a password.",
  "+Sign in with a password or **OAuth**.",
  " More below.",
  "",
].join("\n");

function LiveDiff({ mode }: { mode: LiveValue<ThemeMode> }) {
  const context = blockContext({ mode: useLiveValue(mode), width: 80 });
  return <Diff props={{ diff: patch }} data={undefined} source={undefined} context={context} />;
}

describe("diff helpers", () => {
  test("splits a multi-file patch and counts changes", () => {
    const files = splitPatch(patch);
    expect(files.map(({ name, added, removed, hasHunks }) => ({ name, added, removed, hasHunks }))).toEqual([
      { name: "src/auth.ts", added: 2, removed: 1, hasHunks: true },
      { name: "README.md", added: 1, removed: 1, hasHunks: true },
    ]);
  });

  test("splits plain --- +++ patches without git headers", () => {
    const files = splitPatch(
      "--- a/x.ts\n+++ b/x.ts\n@@ -1 +1 @@\n-a\n+b\n--- a/y.ts\n+++ b/y.ts\n@@ -1 +1 @@\n-c\n+d\n",
    );
    expect(files.map((file) => file.name)).toEqual(["x.ts", "y.ts"]);
  });

  test("names new and deleted files", () => {
    expect(splitPatch("--- /dev/null\n+++ b/new.ts\n@@ -0,0 +1 @@\n+a\n")[0]?.name).toBe("new.ts");
    expect(splitPatch("--- a/old.ts\n+++ /dev/null\n@@ -1 +0,0 @@\n-a\n")[0]?.name).toBe("old.ts");
  });

  test("recounts hunk headers and repairs bare context lines", () => {
    expect(
      normalizeHunks(["--- a/x", "+++ b/x", "@@ -3,9 +3,9 @@ fn", " a", "-b", "+c", "+d", "", "e"]),
    ).toEqual(["--- a/x", "+++ b/x", "@@ -3,4 +3,5 @@ fn", " a", "-b", "+c", "+d", " ", " e"]);
  });

  test("blends a colour over a base", () => {
    expect(blend("#ffffff", "#000000", 0.5)).toBe("#808080");
    expect(blend("nope", "#123456", 0.5)).toBe("#123456");
  });

  test("tints follow the theme mode", () => {
    const dark = diffTints(resolveTheme("neutral", "dark").tokens);
    const light = diffTints(resolveTheme("neutral", "light").tokens);
    expect(dark.added).not.toBe(light.added);
    expect(dark.removed).not.toBe(light.removed);
  });
});

describe("diff block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders a unified diff at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const tints = diffTints(context.theme.tokens);
      const block = await renderBlock(
        <Diff props={{ diff: patch }} data={undefined} source={undefined} context={context} />,
        {
          width,
          tokens: context.theme.tokens,
          extraColors: { addedTint: tints.added, removedTint: tints.removed },
        },
      );
      const highlighted = () =>
        block.colorOf("async") === "accent" && block.colorOf("**OAuth**") === "textStrong";
      expect(await block.settle(highlighted)).toBe(true);
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("re-tints and re-highlights when the mode switches live", async () => {
    const mode = createLiveValue<ThemeMode>("dark");
    const light = blockContext({ mode: "light", width: 80 });
    const tints = diffTints(light.theme.tokens);
    const block = await renderBlock(<LiveDiff mode={mode} />, {
      width: 80,
      tokens: light.theme.tokens,
      extraColors: { addedTint: tints.added, removedTint: tints.removed },
    });
    const darkAccent = blockContext({ mode: "dark" }).theme.tokens.accent;
    expect(await block.settle(() => block.colorOf("async") === darkAccent)).toBe(true);
    await mode.set("light");
    const themed = () => block.colorOf("async") === "accent" && block.strayColors().length === 0;
    expect(await block.settle(themed)).toBe(true);
  });

  test("falls back to plain colouring when hunk headers are unreadable", async () => {
    const context = blockContext({ width: 60 });
    const broken = "--- a/x.ts\n+++ b/x.ts\n@@ broken @@\n-old\n+new\n";
    const block = await renderBlock(
      <Diff props={{ diff: broken }} data={undefined} source={undefined} context={context} />,
      { width: 60, tokens: context.theme.tokens },
    );
    expect(splitPatch(broken)[0]?.hasHunks).toBe(false);
    expect(block.colorOf("+new")).toBe("success");
    expect(block.frame()).not.toContain("Error");
    expect(block.strayColors()).toEqual([]);
  });

  test("colours text that is not a unified diff by line prefix", async () => {
    const context = blockContext({ width: 40 });
    const text = "+ added line\n- removed line\n  kept";
    const block = await renderBlock(
      <Diff props={{ bind: "patch" }} data={text} source={readySource(text)} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.colorOf("added line")).toBe("success");
    expect(block.colorOf("removed line")).toBe("danger");
    expect(block.strayColors()).toEqual([]);
  });

  test("shows a loading line before the first value", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Diff props={{ bind: "patch" }} data={undefined} source={loadingSource()} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("⠋ Loading");
  });
});
