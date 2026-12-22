import { gitDatesOf } from "@/shared/content/git-dates";
import {
  breadcrumbNode,
  type Crumb,
  collectionPageNode,
  faqPageNode,
  HOME_CRUMB,
  type SchemaNode,
  schemaGraph,
  techArticleNode,
} from "@/shared/seo/schema";
import { DOCS_PATH, docPath, FAQ_SLUG } from "./doc-paths";
import type { Doc } from "./docs";
import type { DocGroup } from "./docs-nav";
import { faqEntriesOf } from "./faq";

const DOCS_CRUMB: Crumb = { name: "Docs", path: DOCS_PATH };

interface DocsIndexInput {
  title: string;
  description: string;
  groups: readonly DocGroup[];
}

function docPageNode(doc: Doc): SchemaNode {
  const page = {
    title: doc.title,
    description: doc.description,
    path: docPath(doc.slug),
    dates: gitDatesOf(doc.path),
  };
  return doc.slug === FAQ_SLUG
    ? faqPageNode({ ...page, entries: faqEntriesOf(doc.content) })
    : techArticleNode(page);
}

export function docStructuredData(doc: Doc): SchemaNode {
  return schemaGraph([
    docPageNode(doc),
    breadcrumbNode([HOME_CRUMB, DOCS_CRUMB, { name: doc.title, path: docPath(doc.slug) }]),
  ]);
}

export function docsIndexStructuredData({ title, description, groups }: DocsIndexInput): SchemaNode {
  return schemaGraph([
    collectionPageNode({
      title,
      description,
      path: DOCS_PATH,
      items: groups.flatMap((group) =>
        group.docs.map((doc) => ({ name: doc.title, path: docPath(doc.slug) })),
      ),
    }),
    breadcrumbNode([HOME_CRUMB, DOCS_CRUMB]),
  ]);
}
