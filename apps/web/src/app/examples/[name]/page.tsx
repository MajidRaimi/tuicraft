import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  exampleLabelOf,
  exampleMarkdownPath,
  examplePath,
  exampleSearchDescription,
} from "@/features/examples/example-meta";
import { ExamplePage } from "@/features/examples/example-page";
import { exampleStructuredData } from "@/features/examples/example-schema";
import { findExample, listExamples } from "@/shared/content/examples";
import { JsonLd } from "@/shared/seo/json-ld";
import { pageMetadata } from "@/shared/seo/page-metadata";

interface ExampleRouteProps {
  params: Promise<{ name: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return listExamples().map((example) => ({ name: example.name }));
}

export async function generateMetadata({ params }: ExampleRouteProps): Promise<Metadata> {
  const example = findExample((await params).name);
  if (!example) return {};
  return pageMetadata({
    title: `${exampleLabelOf(example)} example`,
    description: exampleSearchDescription(example),
    path: examplePath(example.name),
    markdownPath: exampleMarkdownPath(example.name),
  });
}

export default async function ExampleRoute({ params }: ExampleRouteProps) {
  const example = findExample((await params).name);
  if (!example) notFound();
  return (
    <>
      <JsonLd data={exampleStructuredData(example)} />
      <ExamplePage example={example} />
    </>
  );
}
