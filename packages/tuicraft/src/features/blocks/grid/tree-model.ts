import { z } from "zod";
import { nodeStatus, type treeNode } from "../../spec/schema.ts";
import type { NodeStatus } from "./status.ts";

export type TreeNode = z.infer<typeof treeNode>;

const boundNode: z.ZodType<TreeNode> = z.lazy(() =>
  z.object({
    label: z.union([z.string(), z.number().transform(String)]),
    status: nodeStatus.optional().catch(undefined),
    detail: z.string().optional().catch(undefined),
    children: z.array(boundNode).optional(),
  }),
);

const boundTree = z.union([boundNode, z.array(boundNode)]);

export function toTreeRoots(value: unknown): TreeNode[] {
  const parsed = boundTree.safeParse(value);
  if (!parsed.success) return [];
  return Array.isArray(parsed.data) ? parsed.data : [parsed.data];
}

export const childrenOf = (node: TreeNode): TreeNode[] => node.children ?? [];

export function hasWorking(node: TreeNode): boolean {
  return node.status === "working" || childrenOf(node).some(hasWorking);
}

const URGENT: readonly NodeStatus[] = ["working", "waiting", "failed"];

export function effectiveStatus(node: TreeNode): NodeStatus | undefined {
  if (node.status) return node.status;
  const statuses = childrenOf(node).map(effectiveStatus);
  const urgent = URGENT.find((status) => statuses.includes(status));
  if (urgent) return urgent;
  if (statuses.length > 0 && statuses.every((status) => status === "done")) return "done";
  return statuses.some((status) => status !== undefined) ? "idle" : undefined;
}

export function doneCount(nodes: readonly TreeNode[]): number {
  return nodes.filter((node) => effectiveStatus(node) === "done").length;
}
