import { chmodSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const outdir = join(root, "dist");
const entry = join(outdir, "cli.js");
const SHEBANG = "#!/usr/bin/env bun";

function ensureShebang(path: string): void {
  const code = readFileSync(path, "utf8");
  if (code.startsWith(`${SHEBANG}\n`)) return;
  const body = code.startsWith("#!") ? code.slice(code.indexOf("\n") + 1) : code;
  writeFileSync(path, `${SHEBANG}\n${body}`);
}

rmSync(outdir, { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: [join(root, "src", "cli.ts")],
  outdir,
  target: "bun",
  format: "esm",
  splitting: true,
  minify: true,
  packages: "external",
  naming: { entry: "[name].[ext]", chunk: "chunks/[name]-[hash].[ext]" },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

ensureShebang(entry);
chmodSync(entry, 0o755);

process.stdout.write(`built ${result.outputs.length} files into dist/\n`);
