import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import type { AppSpec, BlockNode } from "../spec/schema.ts";

export interface TrustItem {
  kind: "command" | "stream" | "url" | "custom code" | "sends to agent";
  value: string;
}

function walk(nodes: BlockNode[], visit: (node: BlockNode) => void) {
  for (const node of nodes) {
    visit(node);
    if (node.kind === "tabs") for (const tab of node.tabs) walk(tab.children, visit);
    else if (node.kind !== "leaf") walk(node.children, visit);
  }
}

const SOURCE_FILE = /\.(tsx?|jsx?|mjs|cjs|json)$/;
const SKIPPED_FOLDERS = new Set(["node_modules", ".git", "dist"]);
const MAX_SOURCE_FILES = 500;

function sourceFiles(folder: string, found: string[] = []): string[] {
  let entries: import("node:fs").Dirent[];
  try {
    entries = readdirSync(folder, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (found.length >= MAX_SOURCE_FILES) break;
    const path = join(folder, entry.name);
    if (entry.isDirectory() && !SKIPPED_FOLDERS.has(entry.name)) sourceFiles(path, found);
    else if (entry.isFile() && SOURCE_FILE.test(entry.name)) found.push(path);
  }
  return found;
}

function codeDigest(entry: string): string {
  const folder = dirname(entry);
  const hash = createHash("sha256");
  let read = 0;
  for (const path of [entry, ...sourceFiles(folder).filter((file) => file !== entry)]) {
    try {
      hash.update(relative(folder, path)).update("\u0000").update(readFileSync(path));
      read += 1;
    } catch {
      hash.update(`${relative(folder, path)}\u0000missing`);
    }
  }
  return read ? hash.digest("hex").slice(0, 16) : "missing";
}

export function trustItems(app: AppSpec, cwd: string): TrustItem[] {
  const items: TrustItem[] = [];
  for (const [name, spec] of Object.entries(app.sources)) {
    if ("cmd" in spec) items.push({ kind: "command", value: `${name}: ${spec.cmd}` });
    if ("stream" in spec) items.push({ kind: "stream", value: `${name}: ${spec.stream}` });
    if ("http" in spec) items.push({ kind: "url", value: `${name}: ${spec.http}` });
  }
  walk(app.layout, (node) => {
    if (node.kind !== "leaf") return;
    if (node.type === "custom") {
      const path = resolve(cwd, node.props.file);
      items.push({ kind: "custom code", value: `${node.props.file} and its folder (${codeDigest(path)})` });
    }
    const props = node.props as { send?: string; reject?: string };
    if (props.send) items.push({ kind: "sends to agent", value: props.send });
    if (props.reject) items.push({ kind: "sends to agent", value: props.reject });
  });
  return items;
}

export function fingerprint(items: TrustItem[]): string {
  const canonical = items
    .map((item) => `${item.kind}\u0000${item.value}`)
    .sort()
    .join("\u0001");
  return createHash("sha256").update(canonical).digest("hex");
}
