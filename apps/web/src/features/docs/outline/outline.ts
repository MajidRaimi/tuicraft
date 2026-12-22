import { createSlugger } from "./slugger";

export interface OutlineEntry {
  id: string;
  title: string;
  depth: number;
}

export interface MarkdownLine {
  text: string;
  inCode: boolean;
}

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*(```|~~~)/;
const LEADING_TITLE = /^\s*#\s+.+\n+/;

export function plainInline(source: string): string {
  return source
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/\b_([^_]+)_\b/g, "$1")
    .trim();
}

export function withoutLeadingTitle(markdown: string): string {
  return markdown.replace(LEADING_TITLE, "");
}

export function markdownLines(markdown: string): MarkdownLine[] {
  let inCode = false;
  return markdown.split("\n").map((text) => {
    const isFence = FENCE.test(text);
    if (isFence) inCode = !inCode;
    return { text, inCode: inCode || isFence };
  });
}

export function outlineOf(markdown: string): OutlineEntry[] {
  const slug = createSlugger();
  return markdownLines(markdown).flatMap(({ text, inCode }) => {
    const match = inCode ? null : HEADING.exec(text);
    if (!match) return [];
    const title = plainInline(match[2] ?? "");
    return [{ id: slug(title), title, depth: match[1]?.length ?? 1 }];
  });
}
