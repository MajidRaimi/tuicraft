import { errorMessage } from "../../../shared/errors.ts";
import type { StreamSourceSpec } from "../../spec/schema.ts";
import { splitLines } from "../line-splitter.ts";
import { spawnShell, stopShell } from "../shell.ts";
import type { SourceDriver } from "../types.ts";

const DEFAULT_KEEP = 200;
const FLUSH_MS = 40;

function entriesFrom(line: string, mode: StreamSourceSpec["parse"]): unknown[] {
  if (mode !== "json-lines") return [line];
  if (!line.trim()) return [];
  try {
    return [JSON.parse(line)];
  } catch {
    return [];
  }
}

function rollingBuffer(keep: number) {
  const entries: unknown[] = [];
  return {
    add(entry: unknown) {
      entries.push(entry);
      if (entries.length > keep) entries.splice(0, entries.length - keep);
    },
    snapshot: () => [...entries],
  };
}

function exitMessage(code: number | null, lastError: string): string {
  const reason = code === null ? "stream was stopped by a signal" : `stream exited with code ${code}`;
  return lastError ? `${reason}: ${lastError}` : reason;
}

export const streamDriver: SourceDriver<StreamSourceSpec> = (spec, context) => {
  const buffer = rollingBuffer(spec.keep ?? DEFAULT_KEEP);
  let stopped = false;
  let flushTimer: ReturnType<typeof setTimeout> | undefined;
  let lastError = "";

  const flush = () => {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = undefined;
    if (!stopped) context.emit(buffer.snapshot());
  };
  const schedule = () => {
    flushTimer ??= setTimeout(flush, FLUSH_MS);
  };
  const stdout = splitLines((line) => {
    for (const entry of entriesFrom(line, spec.parse)) buffer.add(entry);
    schedule();
  });
  const stderr = splitLines((line) => {
    if (line.trim()) lastError = line.trim();
  });

  const child = spawnShell(spec.stream, context.cwd, spec.cwd);
  child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
  child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
  child.on("error", (error) => {
    if (!stopped) context.fail(`cannot start the stream: ${errorMessage(error)}`);
  });
  child.on("close", (code) => {
    stdout.end();
    stderr.end();
    if (stopped) return;
    flush();
    if (code !== 0) context.fail(exitMessage(code, lastError));
  });

  context.emit([]);

  return () => {
    stopped = true;
    if (flushTimer) clearTimeout(flushTimer);
    stopShell(child);
  };
};
