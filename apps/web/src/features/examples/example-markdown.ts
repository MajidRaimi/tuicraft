import type { ExampleApp } from "@/shared/content/examples";
import { findShowcase } from "@/shared/content/showcase";
import { codeFence } from "@/shared/seo/describe";
import { absoluteUrl } from "@/shared/seo/schema";
import { exampleFileUrl, exampleLabelOf, exampleOpenCommands, examplePath } from "./example-meta";

function fenced(code: string, language: string): string {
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
    fenced(exampleOpenCommands(example).join("\n"), "sh"),
    `## ${example.path}`,
    fenced(example.source, "yaml"),
  ].join("\n\n");
}
