import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";

export interface ThemeTokens {
  background: string;
  surface: string;
  border: string;
  text: string;
  textStrong: string;
  textMuted: string;
  accent: string;
  info: string;
  success: string;
  warning: string;
  danger: string;
}

export interface ThemeEntry {
  id: string;
  name: string;
  description: string;
  light: ThemeTokens;
  dark: ThemeTokens;
}

export interface CliCommand {
  name: string;
  summary: string;
}

export interface Catalog {
  themes: ThemeEntry[];
  blocks: string[];
  containers: string[];
  twoWay: string[];
  sources: string[];
  commands: CliCommand[];
}

export const loadCatalog = cache(
  (): Catalog => JSON.parse(readFileSync(join(process.cwd(), "content", "catalog.json"), "utf8")) as Catalog,
);
