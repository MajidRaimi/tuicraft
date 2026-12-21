import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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

function fileDigest(path: string): string {
  try {
    return createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 16);
  } catch {
    return "missing";
  }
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
      items.push({ kind: "custom code", value: `${node.props.file} (${fileDigest(path)})` });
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
