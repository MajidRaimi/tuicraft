import { neutral } from "./presets/neutral.ts";
import type { ResolvedTheme, ThemeDefinition, ThemeMode } from "./types.ts";

const themes = new Map<string, ThemeDefinition>([[neutral.id, neutral]]);

export function registerTheme(theme: ThemeDefinition): void {
  themes.set(theme.id, theme);
}

export function listThemes(): ThemeDefinition[] {
  return [...themes.values()];
}

export function resolveTheme(id: string | undefined, mode: ThemeMode): ResolvedTheme {
  const theme = (id && themes.get(id)) || neutral;
  return { id: theme.id, name: theme.name, mode, tokens: theme[mode] };
}
