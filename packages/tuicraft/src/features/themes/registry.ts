import { defaultTheme, presets } from "./presets/catalog.ts";
import type { ResolvedTheme, ThemeDefinition, ThemeMode } from "./types.ts";

const themes = new Map<string, ThemeDefinition>(presets.map((theme) => [theme.id, theme]));

export function registerTheme(theme: ThemeDefinition): void {
  themes.set(theme.id, theme);
}

export function listThemes(): ThemeDefinition[] {
  return [...themes.values()];
}

function findTheme(id: string | undefined): ThemeDefinition {
  return (id && themes.get(id)) || themes.get(defaultTheme.id) || defaultTheme;
}

export function resolveTheme(id: string | undefined, mode: ThemeMode): ResolvedTheme {
  const theme = findTheme(id);
  return { id: theme.id, name: theme.name, mode, tokens: theme[mode] };
}
