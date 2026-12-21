import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import matter from "gray-matter";
import { cache } from "react";

const DOCS_DIR = join(process.cwd(), "..", "..", "docs");
const FALLBACK_ORDER = 1000;

export class MissingDocsError extends Error {
  override name = "MissingDocsError";
}

export interface Doc {
  slug: string;
  title: string;
  description: string;
  order: number;
  content: string;
}

function readDoc(file: string): Doc {
  const { data, content } = matter(readFileSync(join(DOCS_DIR, file), "utf8"));
  const slug = basename(file, ".md");
  return {
    slug,
    title: typeof data.title === "string" ? data.title : slug,
    description: typeof data.description === "string" ? data.description : "",
    order: typeof data.order === "number" ? data.order : FALLBACK_ORDER,
    content,
  };
}

export const listDocs = cache((): Doc[] => {
  if (!existsSync(DOCS_DIR)) throw new MissingDocsError(`no docs folder at ${DOCS_DIR}`);
  return readdirSync(DOCS_DIR)
    .filter((file) => file.endsWith(".md"))
    .map(readDoc)
    .sort((left, right) => left.order - right.order || left.title.localeCompare(right.title));
});

export function findDoc(slug: string): Doc | undefined {
  return listDocs().find((doc) => doc.slug === slug);
}

export interface DocNeighbours {
  previous?: Doc | undefined;
  next?: Doc | undefined;
}

export function neighbours(slug: string): DocNeighbours {
  const docs = listDocs();
  const index = docs.findIndex((doc) => doc.slug === slug);
  return { previous: docs[index - 1], next: index >= 0 ? docs[index + 1] : undefined };
}
