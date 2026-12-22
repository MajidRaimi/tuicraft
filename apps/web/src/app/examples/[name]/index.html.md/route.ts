import { notFound } from "next/navigation";
import { exampleMarkdown } from "@/features/examples/example-markdown";
import { findExample, listExamples } from "@/shared/content/examples";
import { textResponse } from "@/shared/seo/text-response";

interface ExampleMarkdownRouteContext {
  params: Promise<{ name: string }>;
}

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return listExamples().map((example) => ({ name: example.name }));
}

export async function GET(_request: Request, { params }: ExampleMarkdownRouteContext): Promise<Response> {
  const example = findExample((await params).name);
  if (!example) notFound();
  return textResponse(exampleMarkdown(example), "text/markdown");
}
