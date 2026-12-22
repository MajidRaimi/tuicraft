export const DOCS_PATH = "/docs/";
export const FAQ_SLUG = "faq";

export function docPath(slug: string): string {
  return `${DOCS_PATH}${slug}/`;
}

export function docMarkdownPath(slug: string): string {
  return `${docPath(slug)}index.html.md`;
}
