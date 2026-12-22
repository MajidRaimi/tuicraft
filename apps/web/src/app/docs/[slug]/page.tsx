import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocPage } from "@/features/docs/doc-page";
import { docMarkdownPath, docPath } from "@/features/docs/doc-paths";
import { docStructuredData } from "@/features/docs/doc-schema";
import { findDoc, listDocs } from "@/features/docs/docs";
import { gitDatesOf } from "@/shared/content/git-dates";
import { JsonLd } from "@/shared/seo/json-ld";
import { pageMetadata } from "@/shared/seo/page-metadata";

interface DocRouteProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return listDocs().map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: DocRouteProps): Promise<Metadata> {
  const doc = findDoc((await params).slug);
  if (!doc) return {};
  return pageMetadata({
    title: doc.title,
    description: doc.description,
    path: docPath(doc.slug),
    type: "article",
    dates: gitDatesOf(doc.path),
    markdownPath: docMarkdownPath(doc.slug),
  });
}

export default async function DocRoute({ params }: DocRouteProps) {
  const doc = findDoc((await params).slug);
  if (!doc) notFound();
  return (
    <>
      <JsonLd data={docStructuredData(doc)} />
      <DocPage doc={doc} />
    </>
  );
}
