import { createSlugger } from "./slugger";

export interface OutlineEntry {
  id: string;
  title: string;
  depth: number;
}

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*(```|~~~)/;
const LEADING_TITLE = /^\s*#\s+.+\n+/;

export function plainHeading(source: string): string {
  return source
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/\b_([^_]+)_\b/g, "$1")
    .trim();
}

export function withoutLeadingTitle(markdown: string): string {
  return markdown.replace(LEADING_TITLE, "");
}

export function outlineOf(markdown: string): OutlineEntry[] {
  const slug = createSlugger();
  const entries: OutlineEntry[] = [];
  let fenced = false;
  for (const line of markdown.split("\n")) {
    if (FENCE.test(line)) fenced = !fenced;
    const match = fenced ? null : HEADING.exec(line);
    if (!match) continue;
    const title = plainHeading(match[2] ?? "");
    entries.push({ id: slug(title), title, depth: match[1]?.length ?? 1 });
  }
  return entries;
}
