import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { cache } from "react";
import { parse } from "yaml";

const EXAMPLES_DIR = join(process.cwd(), "..", "..", "packages", "tuicraft", "examples");

export interface ExampleApp {
  name: string;
  title: string;
  description: string;
  source: string;
  sources: string[];
  path: string;
}

interface ExampleSpec {
  title?: unknown;
  description?: unknown;
  sources?: unknown;
}

function readExample(file: string): ExampleApp {
  const source = readFileSync(join(EXAMPLES_DIR, file), "utf8");
  const spec = parse(source) as ExampleSpec;
  const sources = spec.sources && typeof spec.sources === "object" ? Object.keys(spec.sources) : [];
  return {
    name: basename(file, ".yaml"),
    title: typeof spec.title === "string" ? spec.title : basename(file, ".yaml"),
    description: typeof spec.description === "string" ? spec.description : "",
    source,
    sources,
    path: `packages/tuicraft/examples/${file}`,
  };
}

export const listExamples = cache((): ExampleApp[] =>
  readdirSync(EXAMPLES_DIR)
    .filter((file) => file.endsWith(".yaml"))
    .sort()
    .map(readExample),
);

export function findExample(name: string): ExampleApp | undefined {
  return listExamples().find((example) => example.name === name);
}
