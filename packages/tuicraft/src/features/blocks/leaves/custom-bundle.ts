import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import type { BunPlugin } from "bun";
import { errorMessage } from "../../../shared/errors.ts";

export type CustomBundle =
  | { status: "ready"; code: string; digest: string }
  | { status: "missing" }
  | { status: "unsupported" }
  | { status: "error"; message: string };

export type CustomBundler = (path: string) => Promise<CustomBundle>;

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

function digestOf(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

async function build(path: string): Promise<CustomBundle> {
  const { runtimeModuleIdForSpecifier } = await import("@opentui/core/runtime-plugin");
  const result = await Bun.build({
    entrypoints: [path],
    target: "bun",
    format: "esm",
    throw: false,
    jsx: { runtime: "automatic", importSource: "react", development: false },
    plugins: [hostModulesPlugin(runtimeModuleIdForSpecifier)],
  });
  const output = result.outputs[0];
  if (!result.success || !output) {
    return {
      status: "error",
      message: result.logs.map(describeBuildLog).join("\n") || "the block did not build",
    };
  }
  const code = await output.text();
  return { status: "ready", code, digest: digestOf(code) };
}

export const bundleCustomBlock: CustomBundler = async (path) => {
  if (!process.versions.bun) return { status: "unsupported" };
  if (!existsSync(path)) return { status: "missing" };
  try {
    return await build(path);
  } catch (error) {
    return { status: "error", message: errorMessage(error) };
  }
};

const staged = new Map<string, CustomBundle>();

function stageKey(path: string, revision: string): string {
  return `${path}#${revision}`;
}

export function stageCustomBundles(revision: string, bundles: ReadonlyMap<string, CustomBundle>): void {
  for (const [path, bundle] of bundles) staged.set(stageKey(path, revision), bundle);
}

export function stagedCustomBundle(path: string, revision: string): CustomBundle | undefined {
  return staged.get(stageKey(path, revision));
}

type UnusableBundle = Exclude<CustomBundle, { status: "ready" }>;

export function bundleProblem(bundle: UnusableBundle | undefined, path: string): string {
  if (!bundle) return "this custom block was not part of the approved app";
  if (bundle.status === "missing") return `file not found: ${path}`;
  if (bundle.status === "unsupported") return "custom blocks need Bun, run tuicraft with bunx";
  return bundle.message;
}
