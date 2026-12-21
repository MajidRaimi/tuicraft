import { closeSync, openSync, readFileSync, statSync, unlinkSync, writeSync } from "node:fs";
import { errorCode } from "./errors.ts";

export const LOCK_STALE_MS = 15_000;

interface LockSnapshot {
  content: string;
  ageMs: number;
}

function hasCode(error: unknown, code: string): boolean {
  return errorCode(error) === code;
}

function ignoreMissing(action: () => void): void {
  try {
    action();
  } catch (error) {
    if (!hasCode(error, "ENOENT")) throw error;
  }
}

function snapshot(path: string): LockSnapshot | undefined {
  try {
    const { mtimeMs } = statSync(path);
    return { content: readFileSync(path, "utf8"), ageMs: Date.now() - mtimeMs };
  } catch (error) {
    if (hasCode(error, "ENOENT")) return undefined;
    throw error;
  }
}

function ownerPid(content: string): number | undefined {
  const pid = Number.parseInt(content.trim(), 10);
  return Number.isInteger(pid) && pid > 0 ? pid : undefined;
}

export function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return hasCode(error, "EPERM");
  }
}

function isStale({ content, ageMs }: LockSnapshot, staleMs: number): boolean {
  if (ageMs > staleMs) return true;
  const pid = ownerPid(content);
  return pid !== undefined && !isProcessAlive(pid);
}

function create(path: string): boolean {
  try {
    const fd = openSync(path, "wx", 0o600);
    writeSync(fd, `${process.pid}\n`);
    closeSync(fd);
    return true;
  } catch (error) {
    if (hasCode(error, "EEXIST")) return false;
    throw error;
  }
}

function clearAbandonedGuard(guard: string, staleMs: number): void {
  const current = snapshot(guard);
  if (current && current.ageMs > staleMs) ignoreMissing(() => unlinkSync(guard));
}

function removeStaleUnderGuard(path: string, staleMs: number): void {
  const guard = `${path}.takeover`;
  if (!create(guard)) {
    clearAbandonedGuard(guard, staleMs);
    return;
  }
  try {
    const current = snapshot(path);
    if (current && isStale(current, staleMs)) ignoreMissing(() => unlinkSync(path));
  } finally {
    ignoreMissing(() => unlinkSync(guard));
  }
}

export function acquireLock(path: string, staleMs = LOCK_STALE_MS): boolean {
  if (create(path)) return true;
  const current = snapshot(path);
  if (!current || !isStale(current, staleMs)) return false;
  removeStaleUnderGuard(path, staleMs);
  return create(path);
}

export function releaseLock(path: string): void {
  if (ownerPid(snapshot(path)?.content ?? "") === process.pid) ignoreMissing(() => unlinkSync(path));
}
