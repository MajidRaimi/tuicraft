import type { LeafProps } from "../../spec/schema.ts";
import type { Row } from "./row.ts";
import { chartColumnWidth, chartTree, MIN_CHART_COLUMN } from "./tree-chart.ts";
import { indentTree, type TreeStyle } from "./tree-indent.ts";
import { childrenOf, type TreeNode } from "./tree-model.ts";

export type TreeLayoutChoice = NonNullable<LeafProps<"tree">["layout"]>;
export type TreeShape = Exclude<TreeLayoutChoice, "auto">;

export function resolveTreeShape(root: TreeNode, width: number, choice: TreeLayoutChoice): TreeShape {
  if (choice !== "auto") return choice;
  const count = childrenOf(root).length;
  return count > 0 && chartColumnWidth(count, width) >= MIN_CHART_COLUMN ? "chart" : "indent";
}

export function drawTree(root: TreeNode, width: number, choice: TreeLayoutChoice, style: TreeStyle): Row[] {
  return resolveTreeShape(root, width, choice) === "chart"
    ? chartTree(root, width, style)
    : indentTree(root, width, style);
}
