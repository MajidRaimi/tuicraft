import { type ChildProcessByStdio, spawn } from "node:child_process";
import { resolve } from "node:path";
import type { Readable } from "node:stream";

export type ShellProcess = ChildProcessByStdio<null, Readable, Readable>;

export function spawnShell(command: string, cwd: string, subdir: string | undefined): ShellProcess {
  return spawn("sh", ["-c", command], {
    cwd: resolve(cwd, subdir ?? "."),
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
}

export function stopShell(child: ShellProcess): void {
  if (child.pid === undefined) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
}
