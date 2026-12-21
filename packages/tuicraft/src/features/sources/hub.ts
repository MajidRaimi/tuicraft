import { errorMessage } from "../../shared/errors.ts";
import type {
  CmdSourceSpec,
  FileSourceSpec,
  HttpSourceSpec,
  SourceSpec,
  StreamSourceSpec,
} from "../spec/schema.ts";
import { cmdDriver } from "./drivers/cmd.ts";
import { fileDriver } from "./drivers/file.ts";
import { httpDriver } from "./drivers/http.ts";
import { streamDriver } from "./drivers/stream.ts";
import type { SourceContext, SourceDriver, SourceHub, SourceState, StopSource } from "./types.ts";

export interface DriverTable {
  cmd: SourceDriver<CmdSourceSpec>;
  file: SourceDriver<FileSourceSpec>;
  http: SourceDriver<HttpSourceSpec>;
  stream: SourceDriver<StreamSourceSpec>;
}

export const builtinDrivers: DriverTable = {
  cmd: cmdDriver,
  file: fileDriver,
  http: httpDriver,
  stream: streamDriver,
};

function startDriver(spec: SourceSpec, context: SourceContext, drivers: DriverTable): StopSource {
  if ("cmd" in spec) return drivers.cmd(spec, context);
  if ("file" in spec) return drivers.file(spec, context);
  if ("http" in spec) return drivers.http(spec, context);
  if ("stream" in spec) return drivers.stream(spec, context);
  return () => undefined;
}

export function createSourceHub(
  sources: Record<string, SourceSpec>,
  cwd: string,
  drivers: DriverTable = builtinDrivers,
): SourceHub {
  const states = new Map<string, SourceState>();
  const listeners = new Map<string, Set<(state: SourceState) => void>>();
  const stops: StopSource[] = [];
  const pushable = new Set<string>();

  const set = (name: string, next: SourceState) => {
    states.set(name, next);
    for (const listener of listeners.get(name) ?? []) listener(next);
  };

  const contextFor = (name: string): SourceContext => ({
    cwd,
    emit: (value) => set(name, { status: "ready", value, updatedAt: Date.now() }),
    fail: (message) =>
      set(name, { status: "error", value: states.get(name)?.value, error: message, updatedAt: Date.now() }),
  });

  for (const [name, spec] of Object.entries(sources)) {
    if ("push" in spec) {
      pushable.add(name);
      set(name, { status: "ready", value: spec.push, updatedAt: Date.now() });
      continue;
    }
    set(name, { status: "loading", value: undefined, updatedAt: Date.now() });
    const context = contextFor(name);
    try {
      stops.push(startDriver(spec, context, drivers));
    } catch (error) {
      context.fail(errorMessage(error));
    }
  }

  return {
    get: (name) => states.get(name),
    subscribe(name, listener) {
      let bucket = listeners.get(name);
      if (!bucket) {
        bucket = new Set();
        listeners.set(name, bucket);
      }
      bucket.add(listener);
      return () => bucket?.delete(listener);
    },
    push(name, value) {
      if (!pushable.has(name)) return false;
      set(name, { status: "ready", value, updatedAt: Date.now() });
      return true;
    },
    stop() {
      for (const stop of stops.splice(0)) stop();
    },
  };
}
