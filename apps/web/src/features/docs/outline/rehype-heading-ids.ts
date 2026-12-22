import { createSlugger } from "./slugger";

export interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const HEADING_TAG = /^h[1-6]$/;

export function hastText(node: HastNode | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(hastText).join("");
}

function headingsOf(node: HastNode): HastNode[] {
  const own = node.type === "element" && HEADING_TAG.test(node.tagName ?? "") ? [node] : [];
  return [...own, ...(node.children ?? []).flatMap(headingsOf)];
}

export function rehypeHeadingIds() {
  return (tree: HastNode) => {
    const slug = createSlugger();
    for (const heading of headingsOf(tree)) {
      heading.properties = { ...heading.properties, id: slug(hastText(heading).trim()) };
    }
  };
}
