import type { BlockNode } from "../spec/schema.ts";
import { FOCUSABLE_TYPES } from "./types.ts";

type TabsNode = Extract<BlockNode, { kind: "tabs" }>;

export function childrenOf(node: BlockNode): BlockNode[] {
  if (node.kind === "leaf") return [];
  if (node.kind === "tabs") return node.tabs.flatMap((tab) => tab.children);
  return node.children;
}

export function walk(nodes: BlockNode[]): BlockNode[] {
  return nodes.flatMap((node) => [node, ...walk(childrenOf(node))]);
}

function isFocusable(node: BlockNode): boolean {
  return node.kind === "leaf" && (FOCUSABLE_TYPES as readonly string[]).includes(node.type);
}

export function focusOrder(nodes: BlockNode[]): string[] {
  return walk(nodes)
    .filter(isFocusable)
    .map((node) => node.id);
}

export function findNode(nodes: BlockNode[], id: string | undefined): BlockNode | undefined {
  return id === undefined ? undefined : walk(nodes).find((node) => node.id === id);
}

export function containsId(nodes: BlockNode[], id: string | undefined): boolean {
  return findNode(nodes, id) !== undefined;
}

export function tabIndexOf(node: TabsNode, id: string | undefined): number {
  return node.tabs.findIndex((tab) => containsId(tab.children, id));
}

export function keyboardTabsId(nodes: BlockNode[], focusedId: string | undefined): string | undefined {
  const tabs = walk(nodes).filter((node): node is TabsNode => node.kind === "tabs");
  const holding = tabs.filter((node) => tabIndexOf(node, focusedId) >= 0);
  return (holding.at(-1) ?? tabs[0])?.id;
}

export function capturesTyping(nodes: BlockNode[], focusedId: string | undefined): boolean {
  const node = findNode(nodes, focusedId);
  return node?.kind === "leaf" && node.type === "input";
}
