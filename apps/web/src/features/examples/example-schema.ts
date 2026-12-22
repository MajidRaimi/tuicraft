import type { ExampleApp } from "@/shared/content/examples";
import { gitDatesOf } from "@/shared/content/git-dates";
import {
  breadcrumbNode,
  type Crumb,
  collectionPageNode,
  HOME_CRUMB,
  type SchemaNode,
  schemaGraph,
  sourceCodeNode,
} from "@/shared/seo/schema";
import {
  EXAMPLES_PATH,
  exampleFileUrl,
  exampleLabelOf,
  examplePath,
  exampleSearchDescription,
} from "./example-meta";

const EXAMPLES_CRUMB: Crumb = { name: "Examples", path: EXAMPLES_PATH };

interface ExamplesIndexInput {
  title: string;
  description: string;
  examples: readonly ExampleApp[];
}

export function examplesIndexStructuredData({
  title,
  description,
  examples,
}: ExamplesIndexInput): SchemaNode {
  return schemaGraph([
    collectionPageNode({
      title,
      description,
      path: EXAMPLES_PATH,
      items: examples.map((example) => ({ name: exampleLabelOf(example), path: examplePath(example.name) })),
    }),
    breadcrumbNode([HOME_CRUMB, EXAMPLES_CRUMB]),
  ]);
}

export function exampleStructuredData(example: ExampleApp): SchemaNode {
  const path = examplePath(example.name);
  const label = exampleLabelOf(example);
  return schemaGraph([
    sourceCodeNode({
      title: label,
      description: exampleSearchDescription(example),
      path,
      dates: gitDatesOf(example.path),
      language: "YAML",
      fileUrl: exampleFileUrl(example),
    }),
    breadcrumbNode([HOME_CRUMB, EXAMPLES_CRUMB, { name: label, path }]),
  ]);
}
