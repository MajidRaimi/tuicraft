import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { configDir } from "../../shared/paths.ts";

interface TrustFile {
  approved: Record<string, { title: string; approvedAt: string }>;
}

function trustPath(): string {
  return join(configDir(), "trust.json");
}

function read(): TrustFile {
  try {
    const data = JSON.parse(readFileSync(trustPath(), "utf8")) as Partial<TrustFile>;
    return { approved: data.approved ?? {} };
  } catch {
    return { approved: {} };
  }
}

export function isTrusted(hash: string): boolean {
  return hash in read().approved;
}

export function approve(hash: string, title: string): void {
  const data = read();
  data.approved[hash] = { title, approvedAt: new Date().toISOString() };
  writeFileSync(trustPath(), `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
}
