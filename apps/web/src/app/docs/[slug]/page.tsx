import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocPage } from "@/features/docs/doc-page";
import { findDoc, listDocs } from "@/features/docs/docs";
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
  return pageMetadata({ title: doc.title, description: doc.description, path: `/docs/${doc.slug}/` });
}

export default async function DocRoute({ params }: DocRouteProps) {
  const doc = findDoc((await params).slug);
  if (!doc) notFound();
  return <DocPage doc={doc} />;
}
