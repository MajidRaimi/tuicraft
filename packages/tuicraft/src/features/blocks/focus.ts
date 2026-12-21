import type { BlockNode } from "../spec/schema.ts";
import { FOCUSABLE_TYPES } from "./types.ts";

export function focusOrder(nodes: BlockNode[]): string[] {
  const ids: string[] = [];
  const visit = (list: BlockNode[]) => {
    for (const node of list) {
      if (node.kind === "leaf") {
        if ((FOCUSABLE_TYPES as readonly string[]).includes(node.type)) ids.push(node.id);
      } else if (node.kind === "tabs") {
        for (const tab of node.tabs) visit(tab.children);
      } else {
        visit(node.children);
      }
    }
  };
  visit(nodes);
  return ids;
}
