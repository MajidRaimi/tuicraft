import type { ExampleApp } from "@/shared/content/examples";
import { findShowcase } from "@/shared/content/showcase";
import { clampToSentences } from "@/shared/seo/describe";
import { REPO_URL } from "@/shared/site";

export const EXAMPLES_PATH = "/examples/";

export function examplePath(name: string): string {
  return `${EXAMPLES_PATH}${name}/`;
}

export function exampleMarkdownPath(name: string): string {
  return `${examplePath(name)}index.html.md`;
}

export function exampleFileUrl(example: ExampleApp): string {
  return `${REPO_URL}/blob/main/${example.path}`;
}

export function exampleLabelOf(example: ExampleApp): string {
  return findShowcase(example.name)?.label ?? example.title;
}

export function exampleOpenCommands(example: ExampleApp): readonly string[] {
  return findShowcase(example.name)?.open ?? [`tuicraft open ${example.path}`];
}

export function exampleSearchDescription(example: ExampleApp): string {
  return clampToSentences(example.description);
}
