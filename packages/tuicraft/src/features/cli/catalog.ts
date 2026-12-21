import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { globalAppsDir, projectAppsDir } from "../../shared/paths.ts";
import { formatIssues, parseAppText } from "../spec/parse.ts";
import { APP_EXTENSIONS } from "./find-app.ts";

export type AppScope = "project" | "global";

export interface CatalogEntry {
  scope: AppScope;
  name: string;
  path: string;
  title: string | null;
  valid: boolean;
  problem: string | null;
}

function appFiles(dir: string): string[] {
  try {
    return readdirSync(dir)
      .filter((file) => (APP_EXTENSIONS as readonly string[]).includes(extname(file)))
      .sort();
  } catch {
    return [];
  }
}

function readEntry(scope: AppScope, path: string): CatalogEntry {
  const name = basename(path, extname(path));
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return { scope, name, path, title: null, valid: false, problem: "cannot be read" };
  }
  const parsed = parseAppText(text);
  if (parsed.ok) return { scope, name, path, title: parsed.app.title, valid: true, problem: null };
  const count = parsed.issues.length;
  const first = formatIssues(parsed.issues.slice(0, 1)).trim();
  return {
    scope,
    name,
    path,
    title: null,
    valid: false,
    problem: `${count} problem${count === 1 ? "" : "s"}, first: ${first}`,
  };
}

export function catalogDirs(cwd: string, env: NodeJS.ProcessEnv): Record<AppScope, string> {
  return { project: projectAppsDir(cwd), global: globalAppsDir(env) };
}

export function listApps(cwd: string, env: NodeJS.ProcessEnv): CatalogEntry[] {
  const dirs = catalogDirs(cwd, env);
  return (Object.keys(dirs) as AppScope[]).flatMap((scope) =>
    appFiles(dirs[scope]).map((file) => readEntry(scope, join(dirs[scope], file))),
  );
}
