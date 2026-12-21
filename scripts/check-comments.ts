import type { Dirent } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import { parseSync } from "oxc-parser";

interface Violation {
  file: string;
  line: number;
  message: string;
}

const REPO_ROOT = resolve(import.meta.dirname, "..");
const DEFAULT_ROOTS = ["apps", "packages"];
const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".mjs"]);
const SKIPPED_DIRECTORIES = new Set([
  "node_modules",
  "dist",
  "out",
  ".next",
  ".turbo",
  "coverage",
  "snapshots",
  "__snapshots__",
]);
const GENERATED_FILES = new Set(["next-env.d.ts"]);
const PREVIEW_LENGTH = 72;

function isMissingPath(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

async function listEntries(directory: string): Promise<Dirent[]> {
  try {
    return await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (isMissingPath(error)) return [];
    throw error;
  }
}

function isCheckedSource(entry: Dirent): boolean {
  return entry.isFile() && SOURCE_EXTENSIONS.has(extname(entry.name)) && !GENERATED_FILES.has(entry.name);
}

async function* walkSources(directory: string): AsyncGenerator<string> {
  for (const entry of await listEntries(directory)) {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && !SKIPPED_DIRECTORIES.has(entry.name)) yield* walkSources(path);
    else if (isCheckedSource(entry)) yield path;
  }
}

async function collectSources(roots: string[]): Promise<string[]> {
  const files: string[] = [];
  for (const root of roots) {
    for await (const file of walkSources(root)) files.push(file);
  }
  return files.sort();
}

function lineAt(source: string, offset: number): number {
  return source.slice(0, offset).split("\n").length;
}

function preview(text: string): string {
  const firstLine = text.split("\n", 1)[0]?.trim() ?? "";
  return firstLine.length > PREVIEW_LENGTH ? `${firstLine.slice(0, PREVIEW_LENGTH)}...` : firstLine;
}

function inspectSource(file: string, source: string): Violation[] {
  const result = parseSync(file, source);
  const parseErrors = result.errors.map((error) => ({
    file,
    line: lineAt(source, error.labels[0]?.start ?? 0),
    message: `parse error: ${error.message}`,
  }));
  const comments = result.comments.map((comment) => ({
    file,
    line: lineAt(source, comment.start),
    message: preview(source.slice(comment.start, comment.end)),
  }));
  return [...parseErrors, ...comments];
}

async function findViolations(files: string[]): Promise<Violation[]> {
  const reports = await Promise.all(
    files.map(async (file) => inspectSource(file, await readFile(file, "utf8"))),
  );
  return reports.flat();
}

function resolveRoots(requested: string[]): string[] {
  if (requested.length === 0) return DEFAULT_ROOTS.map((root) => resolve(REPO_ROOT, root));
  return requested.map((root) => resolve(process.cwd(), root));
}

function formatViolation(violation: Violation): string {
  return `${relative(process.cwd(), violation.file)}:${violation.line}  ${violation.message}`;
}

async function main(requested: string[]): Promise<number> {
  const files = await collectSources(resolveRoots(requested));
  const violations = await findViolations(files);
  if (violations.length === 0) {
    process.stdout.write(`No comments in ${files.length} source files.\n`);
    return 0;
  }
  const affected = new Set(violations.map((violation) => violation.file)).size;
  process.stderr.write(
    `${violations.map(formatViolation).join("\n")}\n\n${violations.length} violation(s) in ${affected} file(s). tuicraft code carries no comments: let names explain the code.\n`,
  );
  return 1;
}

process.exitCode = await main(process.argv.slice(2));
