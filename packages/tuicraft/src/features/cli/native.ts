import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export interface NativeRenderer {
  name: string;
  path: string | null;
}

export function nativePackageName(env: NodeJS.ProcessEnv, platform: string, arch: string): string {
  const musl = platform === "linux" && env.OPENTUI_LIBC === "musl" ? "-musl" : "";
  return `@opentui/core-${platform}-${arch}${musl}`;
}

function resolveCoreDir(): string | null {
  try {
    const resolved = import.meta.resolve("@opentui/core");
    return dirname(resolved.startsWith("file:") ? fileURLToPath(resolved) : resolved);
  } catch {
    return null;
  }
}

function searchUpwards(start: string, name: string): string | null {
  let dir = start;
  while (true) {
    const candidate = join(dir, "node_modules", name);
    if (existsSync(join(candidate, "package.json"))) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export function findNativeRenderer(env: NodeJS.ProcessEnv): NativeRenderer {
  const name = nativePackageName(env, process.platform, process.arch);
  if (env.OPENTUI_LIB_PATH) {
    return { name: "OPENTUI_LIB_PATH", path: existsSync(env.OPENTUI_LIB_PATH) ? env.OPENTUI_LIB_PATH : null };
  }
  const coreDir = resolveCoreDir();
  return { name, path: coreDir ? searchUpwards(coreDir, name) : null };
}
