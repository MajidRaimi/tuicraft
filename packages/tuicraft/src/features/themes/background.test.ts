import { describe, expect, mock, test } from "bun:test";
import type { TerminalColors } from "@opentui/core";
import { detectBackgroundMode, type TerminalColorSource } from "./background.ts";
import type { ThemeMode } from "./types.ts";

function colorsWithBackground(defaultBackground: string | null): TerminalColors {
  return {
    palette: [null],
    defaultForeground: null,
    defaultBackground,
    cursorColor: null,
    mouseForeground: null,
    mouseBackground: null,
    tekForeground: null,
    tekBackground: null,
    highlightBackground: null,
    highlightForeground: null,
  };
}

interface FakeSource {
  fake: TerminalColorSource;
  getPalette: ReturnType<typeof mock<() => Promise<TerminalColors>>>;
}

function source(reported: ThemeMode | null, palette: () => Promise<TerminalColors>): FakeSource {
  const getPalette = mock(palette);
  const fake: TerminalColorSource = { waitForThemeMode: async () => reported, getPalette };
  return { fake, getPalette };
}

describe("detectBackgroundMode", () => {
  test("skips the palette query when the terminal already reported a mode", async () => {
    const { fake, getPalette } = source("light", async () => colorsWithBackground("#000000"));
    expect(await detectBackgroundMode(fake)).toBeNull();
    expect(getPalette).not.toHaveBeenCalled();
  });

  test("reads the mode from the default background colour", async () => {
    expect(await detectBackgroundMode(source(null, async () => colorsWithBackground("#fdf6e3")).fake)).toBe(
      "light",
    );
    expect(await detectBackgroundMode(source(null, async () => colorsWithBackground("#002b36")).fake)).toBe(
      "dark",
    );
  });

  test("gives no answer when the terminal hides its background", async () => {
    expect(await detectBackgroundMode(source(null, async () => colorsWithBackground(null)).fake)).toBeNull();
  });

  test("gives no answer when the palette query fails", async () => {
    const failing = source(null, async () => {
      throw new Error("Native palette detection requires an active terminal");
    });
    expect(await detectBackgroundMode(failing.fake)).toBeNull();
  });
});
