import { type FSWatcher, watch } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { errorCode, errorMessage } from "../../../shared/errors.ts";
import type { FileSourceSpec } from "../../spec/schema.ts";
import { decode } from "../decode.ts";
import type { SourceContext, SourceDriver } from "../types.ts";

const DEBOUNCE_MS = 60;

function describeReadError(error: unknown, file: string): string {
  if (errorCode(error) === "ENOENT") return `${file} does not exist yet; waiting for it`;
  if (error instanceof SyntaxError) return `${file} is not valid JSON: ${error.message}`;
  return `cannot read ${file}: ${errorMessage(error)}`;
}

function watchFile(path: string, onChange: () => void, context: SourceContext): FSWatcher | undefined {
  const name = basename(path);
  try {
    const watcher = watch(dirname(path), (_event, changed) => {
      if (!changed || String(changed) === name) onChange();
    });
    watcher.on("error", (error) => context.fail(`stopped watching ${name}: ${errorMessage(error)}`));
    return watcher;
  } catch (error) {
    context.fail(`cannot watch ${dirname(path)}: ${errorMessage(error)}`);
    return undefined;
  }
}

export const fileDriver: SourceDriver<FileSourceSpec> = (spec, context) => {
  const path = resolve(context.cwd, spec.file);
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastFailure: string | undefined;

  const read = async () => {
    try {
      const value = decode(await readFile(path, "utf8"), spec.parse);
      lastFailure = undefined;
      if (!stopped) context.emit(value);
    } catch (error) {
      const message = describeReadError(error, spec.file);
      if (stopped || message === lastFailure) return;
      lastFailure = message;
      context.fail(message);
    }
  };

  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(read, DEBOUNCE_MS);
  };

  const watcher = watchFile(path, schedule, context);
  void read();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    watcher?.close();
  };
};
