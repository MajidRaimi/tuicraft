import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isFile } from "../../shared/fs.ts";
import { globalAppsDir, projectAppsDir } from "../../shared/paths.ts";

export const APP_EXTENSIONS = [".yaml", ".yml", ".json"] as const;

export interface FoundApp {
  path: string;
  text: string;
}

export function findApp(ref: string, cwd: string, env: NodeJS.ProcessEnv): FoundApp | null {
  const bases = [resolve(cwd, ref), join(projectAppsDir(cwd), ref), join(globalAppsDir(env), ref)];
  for (const base of bases) {
    for (const extension of ["", ...APP_EXTENSIONS]) {
      const path = `${base}${extension}`;
      if (isFile(path)) return { path, text: readFileSync(path, "utf8") };
    }
  }
  return null;
}
