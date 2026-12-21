import { type ReactNode, useCallback, useSyncExternalStore } from "react";
import type { ResolvedTheme } from "../../themes/types.ts";
import { bundleProblem, CustomBlockError, stagedCustomBundle } from "./custom-bundle.ts";

export interface CustomBlockProps {
  data: unknown;
  props: Record<string, unknown>;
  theme: ResolvedTheme;
  send: (text: string) => void;
}

export type CustomComponent = (props: CustomBlockProps) => ReactNode;

export type CustomModuleState =
  | { status: "loading" }
  | { status: "ready"; component: CustomComponent }
  | { status: "error"; message: string };

let virtualModuleCount = 0;

function registerVirtualModule(code: string): string {
  virtualModuleCount += 1;
  const specifier = `tuicraft-custom-block:${virtualModuleCount}`;
  Bun.plugin({
    name: specifier,
    setup(build) {
      build.module(specifier, () => ({ contents: code, loader: "js" }));
    },
  });
  return specifier;
}

function isComponent(value: unknown): value is CustomComponent {
  return typeof value === "function";
}

function defaultExport(module: unknown): unknown {
  return typeof module === "object" && module !== null && "default" in module ? module.default : undefined;
}

function approvedCode(path: string, revision: string): string {
  const bundle = stagedCustomBundle(path, revision);
  if (bundle?.status === "ready") return bundle.code;
  throw new CustomBlockError(bundleProblem(bundle, path));
}

async function loadComponent(path: string, revision: string): Promise<CustomComponent> {
  const code = approvedCode(path, revision);
  const { ensureRuntimePluginSupport } = await import("@opentui/react/runtime-plugin-support/configure");
  ensureRuntimePluginSupport();
  const loaded: unknown = await import(registerVirtualModule(code));
  const component = defaultExport(loaded);
  if (!isComponent(component))
    throw new CustomBlockError("the default export must be a React function component");
  return component;
}

export function describeError(error: unknown): string {
  if (error instanceof AggregateError) return error.errors.map(describeError).join("\n");
  if (error instanceof Error) return error.message;
  return String(error);
}

interface Entry {
  version: string;
  state: CustomModuleState;
  settled: Promise<CustomModuleState>;
  listeners: Set<() => void>;
}

const entries = new Map<string, Entry>();

type LiveEntry = Omit<Entry, "settled">;

function settle(entry: LiveEntry, state: CustomModuleState): CustomModuleState {
  entry.state = state;
  for (const listener of entry.listeners) listener();
  return state;
}

function entryFor(path: string, revision: string): Entry {
  const version = `${path}#${revision}`;
  const existing = entries.get(version);
  if (existing) return existing;
  const live: LiveEntry = { version, state: { status: "loading" }, listeners: new Set() };
  const settled = loadComponent(path, revision).then(
    (component) => settle(live, { status: "ready", component }),
    (error: unknown) => settle(live, { status: "error", message: describeError(error) }),
  );
  const entry: Entry = Object.assign(live, { settled });
  entries.set(version, entry);
  return entry;
}

export function preloadCustomBlock(path: string, revision: string): Promise<CustomModuleState> {
  return entryFor(path, revision).settled;
}

export interface CustomBlockLoad {
  version: string;
  state: CustomModuleState;
}

export function useCustomBlock(path: string, revision: string): CustomBlockLoad {
  const entry = entryFor(path, revision);
  const subscribe = useCallback(
    (listener: () => void) => {
      entry.listeners.add(listener);
      return () => {
        entry.listeners.delete(listener);
      };
    },
    [entry],
  );
  const state = useSyncExternalStore(subscribe, () => entry.state);
  return { version: entry.version, state };
}
