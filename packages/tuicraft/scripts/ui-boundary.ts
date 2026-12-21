import { readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

const STATIC_IMPORT = /(?:^|[;}\s])(?:import|export)\s*(?:[\w$*{}\s,]*?from\s*)?["']([^"']+)["']/g;
const DYNAMIC_IMPORT = /import\(\s*["']([^"']+)["']\s*\)/g;
const UI_PACKAGES = /^(@opentui\/|react($|\/))/;
const UI_ENTRY_CHUNK = "sidecar-";

function specifiers(code: string, pattern: RegExp): string[] {
  return [...code.matchAll(pattern)].map((match) => match[1] ?? "").filter(Boolean);
}

function isRelative(specifier: string): boolean {
  return specifier.startsWith("./") || specifier.startsWith("../");
}

function dynamicRoots(entry: string): string[] {
  return specifiers(readFileSync(entry, "utf8"), DYNAMIC_IMPORT)
    .filter(isRelative)
    .map((specifier) => resolve(dirname(entry), specifier))
    .filter((path) => !basename(path).startsWith(UI_ENTRY_CHUNK));
}

export function uiImportsOutsideSidecar(entry: string): string[] {
  const pending = [entry, ...dynamicRoots(entry)];
  const seen = new Set<string>();
  const violations: string[] = [];
  while (pending.length) {
    const file = pending.pop();
    if (!file || seen.has(file)) continue;
    seen.add(file);
    for (const specifier of specifiers(readFileSync(file, "utf8"), STATIC_IMPORT)) {
      if (isRelative(specifier)) pending.push(resolve(dirname(file), specifier));
      else if (UI_PACKAGES.test(specifier)) violations.push(`${basename(file)} imports ${specifier}`);
    }
  }
  return violations;
}
