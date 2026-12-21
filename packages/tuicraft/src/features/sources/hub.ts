import type { SourceSpec } from "../spec/schema.ts";
import { cmdDriver } from "./drivers/cmd.ts";
import type { SourceContext, SourceDriver, SourceHub, SourceState, StopSource } from "./types.ts";

export type DriverTable = Partial<Record<"cmd" | "file" | "http" | "stream", SourceDriver>>;

export const builtinDrivers: DriverTable = { cmd: cmdDriver as SourceDriver };

function driverKey(spec: SourceSpec): keyof DriverTable | "push" {
  if ("cmd" in spec) return "cmd";
  if ("file" in spec) return "file";
  if ("http" in spec) return "http";
  if ("stream" in spec) return "stream";
  return "push";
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

  for (const [name, spec] of Object.entries(sources)) {
    const key = driverKey(spec);
    if (key === "push") {
      pushable.add(name);
      set(name, { status: "ready", value: "push" in spec ? spec.push : undefined, updatedAt: Date.now() });
      continue;
    }
    const driver = drivers[key];
    if (!driver) {
      set(name, {
        status: "error",
        value: undefined,
        error: `${key} sources are not available`,
        updatedAt: Date.now(),
      });
      continue;
    }
    set(name, { status: "loading", value: undefined, updatedAt: Date.now() });
    const context: SourceContext = {
      cwd,
      emit: (value) => set(name, { status: "ready", value, updatedAt: Date.now() }),
      fail: (message) => {
        const previous = states.get(name);
        set(name, { status: "error", value: previous?.value, error: message, updatedAt: Date.now() });
      },
    };
    stops.push(driver(spec, context));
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
