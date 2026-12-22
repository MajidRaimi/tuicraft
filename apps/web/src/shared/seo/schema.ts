import type { FileDates } from "../content/git-dates";
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  LICENSE_URL,
  OG_IMAGE,
  REPO_URL,
  SITE_DESCRIPTION,
  SITE_HOST,
  SITE_LANGUAGE,
  SITE_NAME,
  SITE_URL,
} from "../site";

export type SchemaNode = Record<string, unknown>;

export interface Crumb {
  name: string;
  path: string;
}

export interface ListedPage {
  name: string;
  path: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

interface PageInput {
  title: string;
  description: string;
  path: string;
  dates?: FileDates | undefined;
}

export const SCHEMA_CONTEXT = "https://schema.org";

export const SCHEMA_ID = {
  website: `${SITE_URL}/#website`,
  author: `${SITE_URL}/#author`,
  software: `${SITE_URL}/#software`,
} as const;

export const HOME_CRUMB: Crumb = { name: SITE_NAME, path: "/" };

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

export function schemaGraph(nodes: readonly SchemaNode[]): SchemaNode {
  return { "@context": SCHEMA_CONTEXT, "@graph": nodes };
}

export function reference(id: string): SchemaNode {
  return { "@id": id };
}

export function ogImageNode(): SchemaNode {
  return {
    "@type": "ImageObject",
    url: absoluteUrl(OG_IMAGE.url),
    width: OG_IMAGE.width,
    height: OG_IMAGE.height,
    caption: OG_IMAGE.alt,
  };
}

export function softwareReference(): SchemaNode {
  return {
    "@type": "SoftwareApplication",
    "@id": SCHEMA_ID.software,
    name: SITE_NAME,
    url: absoluteUrl("/"),
  };
}

function datesOf(dates: FileDates | undefined): SchemaNode {
  return dates ? { datePublished: dates.created, dateModified: dates.modified } : {};
}

function pageBase({ title, description, path }: PageInput): SchemaNode & { url: string } {
  const url = absoluteUrl(path);
  return {
    url,
    name: title,
    description,
    inLanguage: SITE_LANGUAGE,
    isPartOf: reference(SCHEMA_ID.website),
    about: softwareReference(),
  };
}

export function siteGraph(): SchemaNode {
  return schemaGraph([
    {
      "@type": "WebSite",
      "@id": SCHEMA_ID.website,
      name: SITE_NAME,
      alternateName: SITE_HOST,
      url: absoluteUrl("/"),
      description: SITE_DESCRIPTION,
      inLanguage: SITE_LANGUAGE,
      publisher: reference(SCHEMA_ID.author),
    },
    {
      "@type": "Person",
      "@id": SCHEMA_ID.author,
      name: AUTHOR_NAME,
      url: AUTHOR_URL,
      sameAs: [AUTHOR_URL],
    },
  ]);
}

export function breadcrumbNode(crumbs: readonly Crumb[]): SchemaNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

export function techArticleNode(input: PageInput): SchemaNode {
  const base = pageBase(input);
  return {
    "@type": "TechArticle",
    "@id": `${base.url}#article`,
    ...base,
    headline: input.title,
    mainEntityOfPage: base.url,
    image: ogImageNode(),
    author: reference(SCHEMA_ID.author),
    publisher: reference(SCHEMA_ID.author),
    ...datesOf(input.dates),
  };
}

export function faqPageNode(input: PageInput & { entries: readonly FaqEntry[] }): SchemaNode {
  const base = pageBase(input);
  return {
    "@type": "FAQPage",
    "@id": `${base.url}#faq`,
    ...base,
    author: reference(SCHEMA_ID.author),
    ...datesOf(input.dates),
    mainEntity: input.entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
    })),
  };
}

export function collectionPageNode(input: PageInput & { items: readonly ListedPage[] }): SchemaNode {
  const base = pageBase(input);
  return {
    "@type": "CollectionPage",
    "@id": `${base.url}#page`,
    ...base,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: input.items.length,
      itemListElement: input.items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}

export function sourceCodeNode(input: PageInput & { language: string; fileUrl: string }): SchemaNode {
  const base = pageBase(input);
  return {
    "@type": "SoftwareSourceCode",
    "@id": `${base.url}#source`,
    ...base,
    codeRepository: REPO_URL,
    codeSampleType: "full solution",
    programmingLanguage: input.language,
    license: LICENSE_URL,
    author: reference(SCHEMA_ID.author),
    targetProduct: softwareReference(),
    sameAs: input.fileUrl,
    ...datesOf(input.dates),
  };
}
