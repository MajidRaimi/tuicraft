import { absoluteUrl } from "@/shared/seo/schema";
import { docPath } from "./doc-paths";
import type { Doc } from "./docs";
import { resolveDocHref } from "./links";

const FENCE = /^\s*(```|~~~)/;
const INLINE_LINK = /\]\(([^)\s]+)\)/g;

function absoluteHref(href: string, slug: string): string {
  if (href.startsWith("#")) return `${absoluteUrl(docPath(slug))}${href}`;
  const resolved = resolveDocHref(href) ?? href;
  return resolved.startsWith("/") ? absoluteUrl(resolved) : resolved;
}

function withAbsoluteLinks(markdown: string, slug: string): string {
  let fenced = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (FENCE.test(line)) fenced = !fenced;
      return fenced ? line : line.replace(INLINE_LINK, (_, href: string) => `](${absoluteHref(href, slug)})`);
    })
    .join("\n");
}

export function docMarkdown(doc: Doc): string {
  const body = withAbsoluteLinks(doc.content, doc.slug).trim();
  return [`# ${doc.title}`, `> ${doc.description}`, `Source: ${absoluteUrl(docPath(doc.slug))}`, body].join(
    "\n\n",
  );
}
