import type { LlmsLink } from "@/shared/seo/llms-txt";
import { absoluteUrl } from "@/shared/seo/schema";
import { REPO_URL, SITE_NAME, SITE_SUMMARY } from "@/shared/site";
import { DOCS_PATH, docMarkdownPath, docPath } from "./doc-paths";
import type { Doc } from "./docs";
import { docGroups } from "./docs-nav";
import { resolveDocHref } from "./links";
import { markdownLines } from "./outline/outline";

const INLINE_LINK = /\]\(([^)\s]+)\)/g;
const BUNDLE_SEPARATOR = "\n\n---\n\n";

function absoluteHref(href: string, slug: string): string {
  if (href.startsWith("#")) return `${absoluteUrl(docPath(slug))}${href}`;
  const resolved = resolveDocHref(href) ?? href;
  return resolved.startsWith("/") ? absoluteUrl(resolved) : resolved;
}

function withAbsoluteLinks(markdown: string, slug: string): string {
  return markdownLines(markdown)
    .map(({ text, inCode }) =>
      inCode ? text : text.replace(INLINE_LINK, (_, href: string) => `](${absoluteHref(href, slug)})`),
    )
    .join("\n");
}

function readingOrder(): Doc[] {
  return docGroups().flatMap((group) => group.docs);
}

export function docMarkdown(doc: Doc): string {
  return [
    `# ${doc.title}`,
    `> ${doc.description}`,
    `Source: ${absoluteUrl(docPath(doc.slug))}`,
    withAbsoluteLinks(doc.content, doc.slug).trim(),
  ].join("\n\n");
}

export function docsBundleMarkdown(): string {
  const intro = [
    `# ${SITE_NAME} documentation`,
    `> ${SITE_SUMMARY}`,
    `Every page of the docs at ${absoluteUrl(DOCS_PATH)}, as markdown, in reading order. The source lives in the docs folder of ${REPO_URL}.`,
  ].join("\n\n");
  return [intro, ...readingOrder().map(docMarkdown)].join(BUNDLE_SEPARATOR);
}

export function docLlmsLinks(): LlmsLink[] {
  return readingOrder().map((doc) => ({
    title: doc.title,
    url: absoluteUrl(docMarkdownPath(doc.slug)),
    description: doc.description,
  }));
}
