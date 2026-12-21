export type ThemeMode = "light" | "dark";

export interface ThemeTokens {
  background: string;
  surface: string;
  raised: string;
  border: string;
  borderStrong: string;
  text: string;
  textStrong: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  onAccent: string;
  connector: string;
  selection: string;
  selectionText: string;
  info: string;
  success: string;
  warning: string;
  danger: string;
  working: string;
  waiting: string;
  idle: string;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  light: ThemeTokens;
  dark: ThemeTokens;
}

export interface ResolvedTheme {
  id: string;
  name: string;
  mode: ThemeMode;
  tokens: ThemeTokens;
}
