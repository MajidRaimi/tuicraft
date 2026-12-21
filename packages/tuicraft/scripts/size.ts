import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { uiImportsOutsideSidecar } from "./ui-boundary.ts";

const KB = 1024;
const ENTRY_LIMIT = 40 * KB;
const TOTAL_LIMIT = 120 * KB;

const root = join(import.meta.dir, "..");
const dist = join(root, "dist");
const entry = join(dist, "cli.js");

interface Output {
  path: string;
  bytes: number;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    return item.isDirectory() ? walk(path) : [path];
  });
}

function outputs(): Output[] {
  try {
    return walk(dist)
      .filter((path) => path.endsWith(".js"))
      .map((path) => ({ path, bytes: statSync(path).size }))
      .sort((a, b) => b.bytes - a.bytes);
  } catch {
    return [];
  }
}

function kb(bytes: number): string {
  return `${(bytes / KB).toFixed(1)} KB`;
}

function row(label: string, size: string, limit = ""): string {
  return `${label.padEnd(48)} ${size.padStart(10)} ${limit.padStart(12)}`;
}

const files = outputs();
if (!files.length) {
  console.error("dist/ is empty; run `bun run build` first");
  process.exit(1);
}

const entryBytes = files.find((file) => file.path === entry)?.bytes ?? 0;
const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
const lines = [
  row("file", "size", "limit"),
  ...files.map((file) =>
    row(relative(root, file.path), kb(file.bytes), file.path === entry ? kb(ENTRY_LIMIT) : ""),
  ),
  row("total", kb(totalBytes), kb(TOTAL_LIMIT)),
];
process.stdout.write(`${lines.join("\n")}\n`);

const failures = [
  entryBytes === 0 ? "dist/cli.js is missing" : "",
  entryBytes > ENTRY_LIMIT ? `dist/cli.js is ${kb(entryBytes)}, over the ${kb(ENTRY_LIMIT)} budget` : "",
  totalBytes > TOTAL_LIMIT ? `our output is ${kb(totalBytes)}, over the ${kb(TOTAL_LIMIT)} budget` : "",
  ...(entryBytes ? uiImportsOutsideSidecar(entry) : []).map(
    (violation) => `only the sidecar may load the UI, but ${violation}`,
  ),
].filter(Boolean);

if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}
process.stdout.write("size budget ok, OpenTUI and React load only in the sidecar\n");
