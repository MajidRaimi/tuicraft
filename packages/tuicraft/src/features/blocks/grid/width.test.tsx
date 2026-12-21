import { afterEach, describe, expect, test } from "bun:test";
import type { TestRendererSetup } from "@opentui/core/testing";
import { testRender } from "@opentui/react/test-utils";
import { SPINNER } from "../spinner.ts";
import { PULSE } from "./status.ts";
import { cellWidth, clipCells, cutCells, graphemes, graphemeWidth } from "./width.ts";

const DRAWN_GLYPHS = [
  ...new Set([..."─│╭╮╰╯┬┴┼├┤▶▼✓✕…↩·→❯", ...SPINNER, ...PULSE, "🚀", "⚠️", "中", "📝", "a"]),
];

let setup: TestRendererSetup | undefined;

afterEach(() => {
  setup?.renderer.destroy();
  setup = undefined;
});

describe("cell width", () => {
  test("matches the renderer for every glyph the grid draws", async () => {
    setup = await testRender(
      <text wrapMode="none">
        {DRAWN_GLYPHS.map((glyph, position) => (
          <span key={glyph} fg={position % 2 === 0 ? "#ff0000" : "#00ff00"}>
            {glyph}
          </span>
        ))}
      </text>,
      { width: 80, height: 2 },
    );
    await setup.renderOnce();
    const spans = setup.captureSpans().lines[0]?.spans ?? [];
    const rendered = spans.filter((span) => span.text.trim() !== "").map((span) => [span.text, span.width]);
    expect(rendered).toEqual(DRAWN_GLYPHS.map((glyph) => [glyph, graphemeWidth(glyph)]));
  });

  test("counts emoji and wide characters as two cells", () => {
    expect(cellWidth("ab")).toBe(2);
    expect(cellWidth("🚀 go")).toBe(5);
    expect(cellWidth("⚠️")).toBe(2);
    expect(cellWidth("中文")).toBe(4);
    expect(cellWidth("e\u0301")).toBe(1);
    expect(graphemes("👍🏽ok")).toEqual(["👍🏽", "o", "k"]);
  });

  test("clips by cells without splitting a wide glyph", () => {
    expect(cutCells("a🚀b", 2)).toBe("a");
    expect(clipCells("hello world", 6)).toBe("hello…");
    expect(clipCells("short", 10)).toBe("short");
    expect(clipCells("anything", 0)).toBe("");
    expect(clipCells("🚀🚀🚀", 4)).toBe("🚀…");
  });
});
