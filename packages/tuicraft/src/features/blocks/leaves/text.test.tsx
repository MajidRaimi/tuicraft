import { afterEach, describe, expect, test } from "bun:test";
import {
  blockContext,
  destroyRendered,
  loadingSource,
  readySource,
  renderBlock,
  VARIANTS,
} from "../../../../test/block-harness.tsx";
import { parseInline, parseMarkdown, Text } from "./text.tsx";

afterEach(destroyRendered);

const markdown = [
  "# Release notes",
  "The **OAuth provider** ships behind the `auth.oauth` flag. See [the runbook](https://example.com/runbook).",
  "",
  "",
  "## What changed",
  "- Sessions migrate on first login, so nobody is signed out",
  "- Tokens refresh *quietly* in the background",
  "  - nested detail stays indented under its parent bullet",
  "1. Roll out to staff",
  "### Notes",
  "Plain closing line.",
].join("\n");

describe("markdown subset", () => {
  test("splits inline bold, italic, code and links", () => {
    expect(parseInline("a **b** `c` [d](http://x) *e* f").map((token) => [token.style, token.text])).toEqual([
      ["plain", "a "],
      ["bold", "b"],
      ["plain", " "],
      ["code", "c"],
      ["plain", " "],
      ["link", "d"],
      ["plain", " "],
      ["italic", "e"],
      ["plain", " f"],
    ]);
  });

  test("leaves snake_case and lone stars alone", () => {
    expect(parseInline("my_var_name is 2 * 3")).toEqual([
      { offset: 0, style: "plain", text: "my_var_name is 2 * 3" },
    ]);
  });

  test("classifies headings, bullets and collapses blank runs", () => {
    expect(parseMarkdown(markdown).map((line) => line.kind)).toEqual([
      "heading",
      "paragraph",
      "blank",
      "heading",
      "bullet",
      "bullet",
      "bullet",
      "bullet",
      "blank",
      "heading",
      "paragraph",
    ]);
  });
});

describe("text block", () => {
  for (const { mode, width } of VARIANTS) {
    test(`renders markdown at ${width} columns in ${mode}`, async () => {
      const context = blockContext({ mode, width });
      const block = await renderBlock(
        <Text props={{ text: markdown }} data={undefined} source={undefined} context={context} />,
        { width, tokens: context.theme.tokens },
      );
      expect(block.strayColors()).toEqual([]);
      expect(block.styledFrame()).toMatchSnapshot();
    });
  }

  test("renders bound plain text", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Text props={{ bind: "clock" }} data="12:04:55" source={readySource("12:04:55")} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("12:04:55");
  });

  test("shows a loading line before the first value", async () => {
    const context = blockContext({ width: 40 });
    const block = await renderBlock(
      <Text props={{ bind: "clock" }} data={undefined} source={loadingSource()} context={context} />,
      { width: 40, tokens: context.theme.tokens },
    );
    expect(block.frame()).toBe("⠋ Loading");
  });
});
