import { z } from "zod";
import { hexColorPattern } from "./color.ts";
import type { ThemeDefinition, ThemeTokens } from "./types.ts";

const themeIdPattern = /^[a-z0-9][a-z0-9-]*$/;

const hexColor = z.string().regex(hexColorPattern, "expected a hex colour like #1a2b3c");

const tokenShape: Record<keyof ThemeTokens, typeof hexColor> = {
  background: hexColor,
  surface: hexColor,
  raised: hexColor,
  border: hexColor,
  borderStrong: hexColor,
  text: hexColor,
  textStrong: hexColor,
  textMuted: hexColor,
  textFaint: hexColor,
  accent: hexColor,
  accentStrong: hexColor,
  accentSoft: hexColor,
  onAccent: hexColor,
  connector: hexColor,
  selection: hexColor,
  selectionText: hexColor,
  info: hexColor,
  success: hexColor,
  warning: hexColor,
  danger: hexColor,
  working: hexColor,
  waiting: hexColor,
  idle: hexColor,
};

export const themeTokensSchema = z.strictObject(tokenShape) satisfies z.ZodType<ThemeTokens>;

export const themeDefinitionSchema = z.object({
  id: z.string().regex(themeIdPattern, "use lowercase letters, digits and dashes"),
  name: z.string().min(1, "give the theme a name"),
  description: z.string().default(""),
  light: themeTokensSchema,
  dark: themeTokensSchema,
}) satisfies z.ZodType<ThemeDefinition>;
