import type { ExampleApp } from "@/shared/content/examples";
import { listExamples } from "@/shared/content/examples";
import { findShowcase } from "@/shared/content/showcase";
import { codeFence } from "@/shared/seo/describe";
import type { LlmsLink } from "@/shared/seo/llms-txt";
import { absoluteUrl } from "@/shared/seo/schema";
import {
  exampleFileUrl,
  exampleLabelOf,
  exampleMarkdownPath,
  exampleOpenCommands,
  examplePath,
  exampleSearchDescription,
} from "./example-meta";
import { orderedExamples } from "./example-order";

function codeBlock(code: string, language: string): string {
  const fence = codeFence(code);
  return `${fence}${language}\n${code.replace(/\n+$/, "")}\n${fence}`;
}

export function exampleMarkdown(example: ExampleApp): string {
  const needs = findShowcase(example.name)?.needs;
  return [
    `# ${exampleLabelOf(example)}`,
    `> ${example.description}`,
    [
      `Source: ${absoluteUrl(examplePath(example.name))}`,
      `File: ${exampleFileUrl(example)}`,
      ...(needs ? [`Needs: ${needs}`] : []),
    ].join("\n"),
    "## Open it",
    "From a clone of the tuicraft repository, with the tuicraft CLI installed:",
    codeBlock(exampleOpenCommands(example).join("\n"), "sh"),
    `## ${example.path}`,
    codeBlock(example.source, "yaml"),
  ].join("\n\n");
}

export function exampleLlmsLinks(): LlmsLink[] {
  return orderedExamples(listExamples()).map((example) => ({
    title: exampleLabelOf(example),
    url: absoluteUrl(exampleMarkdownPath(example.name)),
    description: exampleSearchDescription(example),
  }));
}
