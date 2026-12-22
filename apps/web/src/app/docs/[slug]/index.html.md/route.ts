import { notFound } from "next/navigation";
import { docMarkdown } from "@/features/docs/doc-markdown";
import { findDoc, listDocs } from "@/features/docs/docs";
import { textResponse } from "@/shared/seo/text-response";

interface DocMarkdownRouteContext {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return listDocs().map((doc) => ({ slug: doc.slug }));
}

export async function GET(_request: Request, { params }: DocMarkdownRouteContext): Promise<Response> {
  const doc = findDoc((await params).slug);
  if (!doc) notFound();
  return textResponse(docMarkdown(doc), "text/markdown");
}
