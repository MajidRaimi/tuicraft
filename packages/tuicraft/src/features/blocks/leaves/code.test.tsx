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
import type { ThemeMode } from "../../themes/types.ts";
import { Code, filetypeFor, syntaxStyleFor } from "./code.tsx";

afterEach(destroyRendered);

const source = [
  'import { db } from "./db";',
  "",
  "export async function login(user: string, token: string): Promise<boolean> {",
  "  const session = await db.sessions.find(token);",
  "  return session?.user === user;",
  "}",
].join("\n");

function LiveCode({ mode }: { mode: LiveValue<ThemeMode> }) {
  const context = blockContext({ mode: useLiveValue(mode), width: 80 });
  return (
    <Code props={{ code: source, language: "ts" }} data={undefined} source={undefined} context={context} />
  );
}

describe("code helpers", () => {
  test("maps languages to bundled filetypes and leaves unknown ones unset", () => {
    expect(filetypeFor("ts")).toEqual({ filetype: "typescript" });
    expect(filetypeFor("tsx")).toEqual({ filetype: "typescriptreact" });
    expect(filetypeFor(undefined)).toEqual({});
  });
});

describe("code block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders source at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Code
          props={{ code: source, language: "ts" }}
          data={undefined}
          source={undefined}
          context={context}
        />,
        { width, tokens: context.theme.tokens },
      );
      expect(await block.settle(() => block.colorOf("export") === "accent")).toBe(true);
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  for (const mode of ["light", "dark"] as const) {
    test(`highlights keywords with theme colours in ${mode}`, async () => {
      const context = blockContext({ mode, width: 80 });
      const block = await renderBlock(
        <Code
          props={{ code: source, language: "ts" }}
          data={undefined}
          source={undefined}
          context={context}
        />,
        { width: 80, tokens: context.theme.tokens },
      );
      const highlighted = await block.settle(() => block.colorOf("export") === "accent");
      expect(highlighted).toBe(true);
      expect(block.colorOf('"./db"')).toBe("success");
      expect(block.strayColors()).toEqual([]);
    });
  }

  test("shares one syntax style per renderer and theme variant", async () => {
    const dark = blockContext({ mode: "dark", width: 40 });
    const light = blockContext({ mode: "light", width: 40 });
    const block = await renderBlock(<text>probe</text>, { width: 40, tokens: dark.theme.tokens });
    const renderer = block.setup.renderer;
    const first = syntaxStyleFor(renderer, dark.theme.tokens);
    expect(syntaxStyleFor(renderer, { ...dark.theme.tokens })).toBe(first);
    expect(syntaxStyleFor(renderer, light.theme.tokens)).not.toBe(first);
  });

  test("re-highlights with the new theme when the mode switches live", async () => {
    const mode = createLiveValue<ThemeMode>("dark");
    const light = blockContext({ mode: "light", width: 80 });
    const block = await renderBlock(<LiveCode mode={mode} />, { width: 80, tokens: light.theme.tokens });
    const darkAccent = blockContext({ mode: "dark" }).theme.tokens.accent;
    expect(await block.settle(() => block.colorOf("export") === darkAccent)).toBe(true);
    await mode.set("light");
    const themed = () => block.colorOf("export") === "accent" && block.strayColors().length === 0;
    expect(await block.settle(themed)).toBe(true);
  });

  test("renders bound code without a language as plain text", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Code
        props={{ bind: "file" }}
        data={"echo hi\n"}
        source={readySource("echo hi\n")}
        context={context}
      />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toContain("1 echo hi");
    expect(block.strayColors()).toEqual([]);
  });

  test("shows a loading line before the first value", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Code props={{ bind: "file" }} data={undefined} source={loadingSource()} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("⠋ Loading");
  });
});
