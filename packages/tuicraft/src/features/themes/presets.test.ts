import { describe, expect, test } from "bun:test";
import { contrastRatio, hexToRgb, type Rgb } from "./color.ts";
import { presets } from "./presets/catalog.ts";
import { themeDefinitionSchema } from "./schema.ts";
import type { ThemeMode, ThemeTokens } from "./types.ts";

type ContrastRule = readonly [foreground: keyof ThemeTokens, background: keyof ThemeTokens, minimum: number];

const modes: readonly ThemeMode[] = ["dark", "light"];

const rules: readonly ContrastRule[] = [
  ["text", "background", 4.5],
  ["textStrong", "background", 4.5],
  ["textMuted", "background", 3],
  ["accent", "background", 3],
  ["success", "background", 3],
  ["warning", "background", 3],
  ["danger", "background", 3],
  ["info", "background", 3],
  ["onAccent", "accent", 4.5],
  ["selectionText", "selection", 4.5],
];

function rgbOf(hex: string): Rgb {
  const rgb = hexToRgb(hex);
  if (!rgb) throw new Error(`not a hex colour: ${hex}`);
  return rgb;
}

test("ships the six presets", () => {
  expect(presets.map((theme) => theme.id)).toEqual([
    "neutral",
    "wavez",
    "fuse",
    "catppuccin",
    "tokyo-night",
    "gruvbox",
  ]);
});

for (const theme of presets) {
  describe(`${theme.id} preset`, () => {
    test("matches the theme schema", () => {
      expect(themeDefinitionSchema.safeParse(theme).success).toBe(true);
    });

    for (const mode of modes) {
      for (const [foreground, background, minimum] of rules) {
        test(`${mode} ${foreground} reaches ${minimum}:1 on ${background}`, () => {
          const tokens = theme[mode];
          const ratio = contrastRatio(rgbOf(tokens[foreground]), rgbOf(tokens[background]));
          expect(ratio).toBeGreaterThanOrEqual(minimum);
        });
      }
    }
  });
}
