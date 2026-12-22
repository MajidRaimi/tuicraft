import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { localPrivatePatterns } from "./private-patterns";
import { plainText, THEME_LABEL } from "./terminal-text";

interface Rule {
  name: string;
  pattern: RegExp;
}

interface Hit {
  file: string;
  where: string;
  rule: string;
  excerpt: string;
}

const WEB = resolve(import.meta.dirname, "../..");
const FRAMES_DIR = join(WEB, "content", "frames");
const OUT_DIR = join(WEB, "out");
const TEXT_EXTENSIONS = new Set([
  ".html",
  ".txt",
  ".js",
  ".mjs",
  ".css",
  ".json",
  ".xml",
  ".svg",
  ".md",
  ".map",
]);
const EXCERPT_RADIUS = 30;
const EMAIL_RULE = "email address";

const RULES: readonly Rule[] = [
  { name: "home path", pattern: /\/home\// },
  ...localPrivatePatterns().map((pattern) => ({ name: `local private pattern ${pattern.source}`, pattern })),
  { name: EMAIL_RULE, pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/ },
  { name: "theme label", pattern: THEME_LABEL },
];

const LICENSE_FILE = /-LICENSE\.txt$/;

function rulesFor(file: string): readonly Rule[] {
  return LICENSE_FILE.test(file) ? RULES.filter((rule) => rule.name !== EMAIL_RULE) : RULES;
}

function excerpt(text: string, index: number, length: number): string {
  return text
    .slice(Math.max(0, index - EXCERPT_RADIUS), index + length + EXCERPT_RADIUS)
    .replace(/\s+/g, " ")
    .trim();
}

function scan(text: string, file: string, where: string): Hit[] {
  return rulesFor(file).flatMap((rule) => {
    const match = rule.pattern.exec(text);
    return match
      ? [{ file, where, rule: rule.name, excerpt: excerpt(text, match.index, match[0].length) }]
      : [];
  });
}

function collectStrings(value: unknown, path: string): { path: string; text: string }[] {
  if (typeof value === "string") return [{ path, text: value.includes("\u001b") ? plainText(value) : value }];
  if (Array.isArray(value)) return value.flatMap((item, index) => collectStrings(item, `${path}[${index}]`));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([key, item]) =>
      collectStrings(item, path ? `${path}.${key}` : key),
    );
  return [];
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function checkFrames(): { files: number; hits: Hit[] } {
  const files = walk(FRAMES_DIR).filter((file) => extname(file) === ".json");
  const hits = files.flatMap((file) => {
    const name = relative(WEB, file);
    const raw = readFileSync(file, "utf8");
    const strings = collectStrings(JSON.parse(raw), "");
    return [...scan(raw, name, "raw file"), ...strings.flatMap(({ path, text }) => scan(text, name, path))];
  });
  return { files: files.length, hits };
}

function checkOut(): { files: number; hits: Hit[] } | undefined {
  if (!existsSync(OUT_DIR)) return undefined;
  const files = walk(OUT_DIR).filter((file) => TEXT_EXTENSIONS.has(extname(file)));
  const hits = files.flatMap((file) => scan(readFileSync(file, "utf8"), relative(WEB, file), "file"));
  return { files: files.length, hits };
}

function write(text: string): void {
  process.stdout.write(`${text}\n`);
}

function report(label: string, result: { files: number; hits: Hit[] }): void {
  write(`${label}: ${result.files} files scanned, ${result.hits.length} problems`);
  for (const hit of result.hits) write(`  ${hit.file} (${hit.where}): ${hit.rule}: ${hit.excerpt}`);
}

function main(): number {
  const frames = checkFrames();
  report("frames", frames);
  const out = checkOut();
  if (out) report("out", out);
  else write("out: missing, run `bun run build` first to scan the static export");
  const failed = frames.hits.length > 0 || (out?.hits.length ?? 0) > 0;
  write(failed ? "frames:check failed" : "frames:check passed");
  return failed ? 1 : 0;
}

process.exit(main());
