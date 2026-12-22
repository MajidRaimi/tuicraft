import type { Metadata } from "next";
import type { FileDates } from "../content/git-dates";
import { AUTHOR_URL, OG_IMAGE, SITE_NAME } from "../site";

type PageType = "website" | "article";
type OpenGraph = NonNullable<Metadata["openGraph"]>;

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  type?: PageType;
  dates?: FileDates | undefined;
  markdownPath?: string | undefined;
}

function openGraphType(type: PageType, dates: FileDates | undefined): OpenGraph {
  if (type === "website") return { type };
  return {
    type,
    authors: [AUTHOR_URL],
    ...(dates ? { publishedTime: dates.created, modifiedTime: dates.modified } : {}),
  };
}

export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  dates,
  markdownPath,
}: PageMetadataInput): Metadata {
  const socialTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: {
      canonical: path,
      ...(markdownPath ? { types: { "text/markdown": markdownPath } } : {}),
    },
    openGraph: {
      siteName: SITE_NAME,
      url: path,
      title: socialTitle,
      description,
      images: [OG_IMAGE],
      ...openGraphType(type, dates),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [OG_IMAGE],
    },
  };
}
