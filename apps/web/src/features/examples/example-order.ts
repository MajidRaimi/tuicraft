import type { ExampleApp } from "@/shared/content/examples";
import { SHOWCASE } from "@/shared/content/showcase";

const UNLISTED = Number.MAX_SAFE_INTEGER;

function rankOf(name: string): number {
  const index = SHOWCASE.findIndex((entry) => entry.name === name);
  return index < 0 ? UNLISTED : index;
}

export function orderedExamples(examples: readonly ExampleApp[]): ExampleApp[] {
  return [...examples].sort((left, right) => rankOf(left.name) - rankOf(right.name));
}

export interface ExampleNeighbours {
  previous?: ExampleApp | undefined;
  next?: ExampleApp | undefined;
}

export function exampleNeighbours(examples: readonly ExampleApp[], name: string): ExampleNeighbours {
  const ordered = orderedExamples(examples);
  const index = ordered.findIndex((example) => example.name === name);
  if (index < 0) return {};
  return { previous: ordered[index - 1], next: ordered[index + 1] };
}
