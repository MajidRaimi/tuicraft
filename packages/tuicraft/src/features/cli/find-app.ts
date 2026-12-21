import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { configDir } from "../../shared/paths.ts";

const EXTENSIONS = ["", ".yaml", ".yml", ".json"];

export function findApp(ref: string, cwd: string): { path: string; text: string } | null {
  const bases = [resolve(cwd, ref), join(cwd, ".tuicraft", "apps", ref), join(configDir(), "apps", ref)];
  for (const base of bases) {
    for (const extension of EXTENSIONS) {
      const path = `${base}${extension}`;
      if (existsSync(path) && !path.endsWith("/")) {
        try {
          return { path, text: readFileSync(path, "utf8") };
        } catch {}
      }
    }
  }
  return null;
}
