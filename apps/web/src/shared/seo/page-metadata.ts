import type { Metadata } from "next";
import type { FileDates } from "../content/git-dates";
import { AUTHOR_URL, OG_IMAGE, SITE_NAME } from "../site";

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  article?: { dates?: FileDates | undefined } | undefined;
  markdownPath?: string | undefined;
}

type OpenGraph = NonNullable<Metadata["openGraph"]>;

function articleGraph(dates: FileDates | undefined): OpenGraph {
  return {
    type: "article",
    authors: [AUTHOR_URL],
    ...(dates ? { publishedTime: dates.created, modifiedTime: dates.modified } : {}),
  };
}

export function pageMetadata({
  title,
  description,
  path,
  article,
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
      ...(article ? articleGraph(article.dates) : { type: "website" }),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [OG_IMAGE],
    },
  };
}
