import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { z } from "zod";
import { configDir } from "../../shared/paths.ts";
import { registerTheme } from "./registry.ts";
import { themeDefinitionSchema } from "./schema.ts";
import type { ThemeDefinition } from "./types.ts";

export interface ThemeLoadIssue {
  file: string;
  message: string;
}

export interface UserThemes {
  themes: ThemeDefinition[];
  issues: ThemeLoadIssue[];
}

type Outcome<T> = { ok: true; value: T } | { ok: false; issues: ThemeLoadIssue[] };

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

function globalThemeDir(env: NodeJS.ProcessEnv): Outcome<string> {
  try {
    return { ok: true, value: join(configDir(env), "themes") };
  } catch (error) {
    return { ok: false, issues: [{ file: "config directory", message: describeError(error) }] };
  }
}

function listJsonFiles(dir: string): Outcome<string[]> {
  try {
    const names = readdirSync(dir).filter((name) => name.endsWith(".json"));
    return { ok: true, value: names.sort().map((name) => join(dir, name)) };
  } catch (error) {
    if (isMissing(error)) return { ok: true, value: [] };
    return { ok: false, issues: [{ file: dir, message: describeError(error) }] };
  }
}

function schemaIssues(file: string, error: z.ZodError): ThemeLoadIssue[] {
  return error.issues.map((issue) => {
    const path = issue.path.map(String).join(".");
    return { file, message: path ? `${path}: ${issue.message}` : issue.message };
  });
}

function parseJson(file: string): Outcome<unknown> {
  try {
    return { ok: true, value: JSON.parse(readFileSync(file, "utf8")) };
  } catch (error) {
    return { ok: false, issues: [{ file, message: describeError(error) }] };
  }
}

function readThemeFile(file: string): Outcome<ThemeDefinition> {
  const json = parseJson(file);
  if (!json.ok) return json;
  const parsed = themeDefinitionSchema.safeParse(json.value);
  return parsed.success
    ? { ok: true, value: parsed.data }
    : { ok: false, issues: schemaIssues(file, parsed.error) };
}

function readThemeDir(dir: string): UserThemes {
  const files = listJsonFiles(dir);
  if (!files.ok) return { themes: [], issues: files.issues };
  const outcomes = files.value.map(readThemeFile);
  return {
    themes: outcomes.flatMap((outcome) => (outcome.ok ? [outcome.value] : [])),
    issues: outcomes.flatMap((outcome) => (outcome.ok ? [] : outcome.issues)),
  };
}

function themeDirs(cwd: string, env: NodeJS.ProcessEnv): Outcome<string>[] {
  return [globalThemeDir(env), { ok: true, value: join(cwd, ".tuicraft", "themes") }];
}

export function readUserThemes(cwd: string, env: NodeJS.ProcessEnv = process.env): UserThemes {
  const results = themeDirs(cwd, env).map((dir) =>
    dir.ok ? readThemeDir(dir.value) : { themes: [], issues: dir.issues },
  );
  return {
    themes: results.flatMap((result) => result.themes),
    issues: results.flatMap((result) => result.issues),
  };
}

export function loadUserThemes(
  cwd: string,
  env: NodeJS.ProcessEnv = process.env,
  register: (theme: ThemeDefinition) => void = registerTheme,
): UserThemes {
  const result = readUserThemes(cwd, env);
  for (const theme of result.themes) register(theme);
  return result;
}
