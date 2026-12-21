import { REPO_URL } from "@/shared/site";

const DOC_LINK = /^\.?\/?([\w-]+)\.md(#[\w-]+)?$/;

export function resolveDocHref(href: string | undefined): string | undefined {
  if (!href || /^(https?:|mailto:|#)/.test(href)) return href;
  const doc = DOC_LINK.exec(href);
  if (doc) return `/docs/${doc[1]}/${doc[2] ?? ""}`;
  const repoPath = href.replace(/^(\.\.\/)+/, "").replace(/^\.\//, "");
  return `${REPO_URL}/blob/main/${repoPath}`;
}

export function isExternal(href: string | undefined): boolean {
  return Boolean(href && /^https?:/.test(href));
}
