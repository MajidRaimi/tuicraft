import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamplePage } from "@/features/examples/example-page";
import { findExample, listExamples } from "@/shared/content/examples";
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
    title: `${example.title} example`,
    description: example.description,
    path: `/examples/${example.name}/`,
  });
}

export default async function ExampleRoute({ params }: ExampleRouteProps) {
  const example = findExample((await params).name);
  if (!example) notFound();
  return <ExamplePage example={example} />;
}
