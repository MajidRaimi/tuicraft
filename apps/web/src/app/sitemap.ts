import type { MetadataRoute } from "next";
import { DOCS_PATH, docPath } from "@/features/docs/doc-paths";
import { listDocs } from "@/features/docs/docs";
import { EXAMPLES_PATH, examplePath } from "@/features/examples/example-meta";
import { listExamples } from "@/shared/content/examples";
import { gitDatesOf, latestDate } from "@/shared/content/git-dates";
import { absoluteUrl } from "@/shared/seo/schema";

export const dynamic = "force-static";

const HOME_SOURCE = "apps/web/src/features/home";

interface SitemapPage {
  path: string;
  modified: string | undefined;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const builtAt = new Date().toISOString();
  const docs: SitemapPage[] = listDocs().map((doc) => ({
    path: docPath(doc.slug),
    modified: gitDatesOf(doc.path)?.modified,
  }));
  const examples: SitemapPage[] = listExamples().map((example) => ({
    path: examplePath(example.name),
    modified: gitDatesOf(example.path)?.modified,
  }));
  const pages: SitemapPage[] = [
    { path: "/", modified: gitDatesOf(HOME_SOURCE)?.modified },
    { path: DOCS_PATH, modified: latestDate(docs.map((doc) => doc.modified)) },
    { path: EXAMPLES_PATH, modified: latestDate(examples.map((example) => example.modified)) },
    ...docs,
    ...examples,
  ];
  return pages.map((page) => ({ url: absoluteUrl(page.path), lastModified: page.modified ?? builtAt }));
}
