import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";

const STALE_AFTER_MS = 60 * 60 * 1000;

function removeStaleRoots(parent: string): void {
  for (const name of readdirSync(parent)) {
    const path = join(parent, name);
    if (Date.now() - statSync(path).mtimeMs > STALE_AFTER_MS) rmSync(path, { recursive: true, force: true });
  }
}

function createRoot(): string {
  const existing = process.env.TUICRAFT_TEST_ROOT;
  if (existing) return existing;
  const parent = join(tmpdir(), `tc-${userInfo().uid}`);
  mkdirSync(parent, { recursive: true, mode: 0o700 });
  removeStaleRoots(parent);
  const root = mkdtempSync(join(parent, "t"));
  process.env.TUICRAFT_TEST_ROOT = root;
  process.env.XDG_CONFIG_HOME = join(root, "c");
  process.env.XDG_STATE_HOME = join(root, "s");
  process.env.XDG_RUNTIME_DIR = join(root, "r");
  return root;
}

export const sandboxRoot = createRoot();

export function sandboxEnv(extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH,
    XDG_CONFIG_HOME: join(sandboxRoot, "c"),
    XDG_STATE_HOME: join(sandboxRoot, "s"),
    XDG_RUNTIME_DIR: join(sandboxRoot, "r"),
    ...extra,
  };
}

export function tempDir(prefix: string): string {
  return mkdtempSync(join(sandboxRoot, `${prefix}-`));
}

export async function waitFor(check: () => boolean, timeoutMs = 3_000, label = "condition"): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!check()) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${label}`);
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
}
