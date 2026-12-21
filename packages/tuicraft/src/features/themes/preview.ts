import { hexToRgb } from "./color.ts";
import type { ThemeDefinition, ThemeTokens } from "./types.ts";

const swatchTokens = [
  "accent",
  "success",
  "warning",
  "danger",
] as const satisfies readonly (keyof ThemeTokens)[];

const reset = "\u001b[0m";

function backgroundCode(hex: string): string {
  const rgb = hexToRgb(hex);
  return rgb ? `\u001b[48;2;${rgb[0]};${rgb[1]};${rgb[2]}m` : "";
}

function swatchRow(tokens: ThemeTokens): string {
  const gap = `${backgroundCode(tokens.background)} ${reset}`;
  const chips = swatchTokens.map((token) => `${backgroundCode(tokens[token])}  ${reset}`);
  return `${gap}${chips.join(gap)}${gap}`;
}

function formatTheme(theme: ThemeDefinition, idWidth: number, nameWidth: number): string {
  const id = theme.id.padEnd(idWidth);
  const name = theme.name.padEnd(nameWidth);
  return `${id}  ${name}  dark ${swatchRow(theme.dark)}  light ${swatchRow(theme.light)}  ${theme.description}`;
}

export function formatThemeList(themes: ThemeDefinition[]): string {
  const idWidth = Math.max(0, ...themes.map((theme) => theme.id.length));
  const nameWidth = Math.max(0, ...themes.map((theme) => theme.name.length));
  return themes.map((theme) => formatTheme(theme, idWidth, nameWidth)).join("\n");
}
