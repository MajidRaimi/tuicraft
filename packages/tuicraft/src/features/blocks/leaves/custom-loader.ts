import { existsSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import type { BunPlugin } from "bun";
import { type ReactNode, useCallback, useSyncExternalStore } from "react";
import type { ResolvedTheme } from "../../themes/types.ts";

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

export class CustomBlockError extends Error {
  override readonly name = "CustomBlockError";
}

const HOST_MODULES = [
  "react",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "@opentui/react",
  "@opentui/react/jsx-runtime",
  "@opentui/react/jsx-dev-runtime",
  "@opentui/core",
] as const;

const HOST_MODULE_FILTER = new RegExp(
  `^(${HOST_MODULES.map((name) => name.replaceAll("/", "\\/")).join("|")})$`,
);

export function resolveBlockPath(file: string, cwd: string = process.cwd()): string {
  return isAbsolute(file) ? file : resolve(cwd, file);
}

function hostModulesPlugin(runtimeId: (specifier: string) => string): BunPlugin {
  return {
    name: "tuicraft-host-modules",
    setup(build) {
      build.onResolve({ filter: HOST_MODULE_FILTER }, (args) => ({
        path: runtimeId(args.path),
        external: true,
      }));
    },
  };
}

function describeBuildLog(log: BuildMessage | ResolveMessage): string {
  const position = log.position ? ` (line ${log.position.line}, column ${log.position.column})` : "";
  return `${log.message}${position}`;
}

async function bundle(path: string, runtimeId: (specifier: string) => string): Promise<string> {
  const result = await Bun.build({
    entrypoints: [path],
    target: "bun",
    format: "esm",
    throw: false,
    jsx: { runtime: "automatic", importSource: "react", development: false },
    plugins: [hostModulesPlugin(runtimeId)],
  });
  const output = result.outputs[0];
  if (!result.success || !output) {
    throw new CustomBlockError(result.logs.map(describeBuildLog).join("\n") || "the block did not build");
  }
  return output.text();
}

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

async function loadComponent(path: string): Promise<CustomComponent> {
  if (!process.versions.bun) throw new CustomBlockError("custom blocks need Bun, run tuicraft with bunx");
  if (!existsSync(path)) throw new CustomBlockError(`file not found: ${path}`);
  const { ensureRuntimePluginSupport } = await import("@opentui/react/runtime-plugin-support/configure");
  ensureRuntimePluginSupport();
  const { runtimeModuleIdForSpecifier } = await import("@opentui/core/runtime-plugin");
  const loaded: unknown = await import(
    registerVirtualModule(await bundle(path, runtimeModuleIdForSpecifier))
  );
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
  const settled = loadComponent(path).then(
    (component) => settle(live, { status: "ready", component }),
    (error: unknown) => settle(live, { status: "error", message: describeError(error) }),
  );
  const entry: Entry = Object.assign(live, { settled });
  entries.set(version, entry);
  return entry;
}

export function preloadCustomBlock(path: string, revision = "preload"): Promise<CustomModuleState> {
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
