import { createHash } from "node:crypto";
import { resolve } from "node:path";
import {
  bundleCustomBlock,
  type CustomBundle,
  type CustomBundler,
  resolveBlockPath,
} from "../blocks/leaves/custom-bundle.ts";
import type { AppSpec, BlockNode, SourceSpec } from "../spec/schema.ts";

export interface TrustItem {
  kind: "command" | "stream" | "url" | "custom code" | "sends to agent";
  value: string;
  detail?: string;
  hidden?: string;
}

export type CustomDigests = ReadonlyMap<string, CustomBundle>;

const SHORT_DIGEST = 16;

function walk(nodes: BlockNode[], visit: (node: BlockNode) => void) {
  for (const node of nodes) {
    visit(node);
    if (node.kind === "tabs") for (const tab of node.tabs) walk(tab.children, visit);
    else if (node.kind !== "leaf") walk(node.children, visit);
  }
}

function customFiles(app: AppSpec): string[] {
  const files: string[] = [];
  walk(app.layout, (node) => {
    if (node.kind === "leaf" && node.type === "custom") files.push(node.props.file);
  });
  return files;
}

export async function customDigests(
  app: AppSpec,
  cwd: string,
  bundle: CustomBundler = bundleCustomBlock,
): Promise<CustomDigests> {
  const paths = [...new Set(customFiles(app).map((file) => resolveBlockPath(file, cwd)))];
  const bundles = await Promise.all(paths.map(async (path) => [path, await bundle(path)] as const));
  return new Map(bundles);
}

function bundleLabel(bundle: CustomBundle | undefined): string {
  if (!bundle) return "not bundled";
  if (bundle.status === "ready") return `bundle ${bundle.digest.slice(0, SHORT_DIGEST)}`;
  if (bundle.status === "missing") return "missing";
  if (bundle.status === "unsupported") return "unsupported without Bun";
  return "does not build";
}

function bundleHidden(bundle: CustomBundle | undefined): string | undefined {
  if (bundle?.status === "ready") return bundle.digest;
  return bundle?.status === "error" ? bundle.message : undefined;
}

function workingDirectory(cwd: string, subdir: string | undefined): string {
  return `in ${resolve(cwd, subdir ?? ".")}`;
}

function headerItems(headers: Record<string, string> | undefined): Pick<TrustItem, "detail" | "hidden"> {
  const entries = Object.entries(headers ?? {}).sort(([a], [b]) => a.localeCompare(b));
  if (!entries.length) return {};
  return {
    detail: `headers: ${entries.map(([name]) => name).join(", ")}`,
    hidden: JSON.stringify(entries),
  };
}

function sourceItem(name: string, spec: SourceSpec, cwd: string): TrustItem | undefined {
  if ("cmd" in spec)
    return { kind: "command", value: `${name}: ${spec.cmd}`, detail: workingDirectory(cwd, spec.cwd) };
  if ("stream" in spec)
    return { kind: "stream", value: `${name}: ${spec.stream}`, detail: workingDirectory(cwd, spec.cwd) };
  if ("http" in spec) return { kind: "url", value: `${name}: ${spec.http}`, ...headerItems(spec.headers) };
  return undefined;
}

function customItem(file: string, cwd: string, digests: CustomDigests): TrustItem {
  const bundle = digests.get(resolveBlockPath(file, cwd));
  const hidden = bundleHidden(bundle);
  return {
    kind: "custom code",
    value: `${file} (${bundleLabel(bundle)})`,
    ...(hidden === undefined ? {} : { hidden }),
  };
}

export function trustItems(app: AppSpec, cwd: string, digests: CustomDigests): TrustItem[] {
  const items: TrustItem[] = Object.entries(app.sources).flatMap(
    ([name, spec]) => sourceItem(name, spec, cwd) ?? [],
  );
  walk(app.layout, (node) => {
    if (node.kind !== "leaf") return;
    if (node.type === "custom") items.push(customItem(node.props.file, cwd, digests));
    const props = node.props as { send?: string; reject?: string };
    if (props.send) items.push({ kind: "sends to agent", value: props.send });
    if (props.reject) items.push({ kind: "sends to agent", value: props.reject });
  });
  return items;
}

export function fingerprint(items: TrustItem[]): string {
  const canonical = items
    .map((item) => [item.kind, item.value, item.detail ?? "", item.hidden ?? ""].join("\u0000"))
    .sort()
    .join("\u0001");
  return createHash("sha256").update(canonical).digest("hex");
}
