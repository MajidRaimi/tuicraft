import { repoFileUrl } from "@/shared/site";
import { docPath } from "./doc-paths";

const DOC_LINK = /^\.?\/?([\w-]+)\.md(#[\w-]+)?$/;

export function resolveDocHref(href: string | undefined): string | undefined {
  if (!href || /^(https?:|mailto:|#)/.test(href)) return href;
  const doc = DOC_LINK.exec(href);
  if (doc?.[1]) return `${docPath(doc[1])}${doc[2] ?? ""}`;
  const repoPath = href.replace(/^(\.\.\/)+/, "").replace(/^\.\//, "");
  return repoFileUrl(repoPath);
}

export function isExternal(href: string | undefined): boolean {
  return Boolean(href && /^https?:/.test(href));
}
