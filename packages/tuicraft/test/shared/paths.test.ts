import { afterEach, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, statSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runtimeDir, UnsafeDirectoryError } from "../../src/shared/paths.ts";

const made: string[] = [];

function temp(): string {
  const dir = mkdtempSync(join(tmpdir(), "tuicraft-paths-"));
  made.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("private runtime directory", () => {
  test("creates the socket folder with owner-only permissions", () => {
    const base = temp();
    const dir = runtimeDir({ XDG_RUNTIME_DIR: base });
    expect(statSync(dir).mode & 0o777).toBe(0o700);
  });

  test("tightens an existing folder that is too open", () => {
    const base = temp();
    mkdirSync(join(base, "tuicraft"), { mode: 0o755 });
    chmodSync(join(base, "tuicraft"), 0o755);
    const dir = runtimeDir({ XDG_RUNTIME_DIR: base });
    expect(statSync(dir).mode & 0o777).toBe(0o700);
  });

  test("refuses a symlinked socket folder", () => {
    const base = temp();
    const elsewhere = temp();
    symlinkSync(elsewhere, join(base, "tuicraft"));
    expect(() => runtimeDir({ XDG_RUNTIME_DIR: base })).toThrow(UnsafeDirectoryError);
  });
});
