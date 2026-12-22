import { execFileSync } from "node:child_process";
import { join } from "node:path";

const REPO_ROOT = join(process.cwd(), "..", "..");
const MILLISECONDS_PER_SECOND = 1000;

export interface FileDates {
  created: string;
  modified: string;
}

function isGitFailure(error: unknown): boolean {
  return error instanceof Error && ("status" in error || "code" in error);
}

function git(args: readonly string[]): string | undefined {
  try {
    return execFileSync("git", args, {
      cwd: REPO_ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch (error) {
    if (isGitFailure(error)) return undefined;
    throw error;
  }
}

let fullHistory: boolean | undefined;

function hasFullHistory(): boolean {
  fullHistory ??= git(["rev-parse", "--is-shallow-repository"])?.trim() === "false";
  return fullHistory;
}

function isoFromUnixSeconds(seconds: string): string {
  return new Date(Number(seconds) * MILLISECONDS_PER_SECOND).toISOString();
}

function readDates(repoPath: string): FileDates | undefined {
  if (!hasFullHistory()) return undefined;
  const stamps = (git(["log", "--format=%ct", "--", repoPath]) ?? "").split("\n").filter(Boolean);
  const modified = stamps[0];
  const created = stamps.at(-1);
  return modified && created
    ? { created: isoFromUnixSeconds(created), modified: isoFromUnixSeconds(modified) }
    : undefined;
}

const datesByPath = new Map<string, FileDates | undefined>();

export function gitDatesOf(repoPath: string): FileDates | undefined {
  if (!datesByPath.has(repoPath)) datesByPath.set(repoPath, readDates(repoPath));
  return datesByPath.get(repoPath);
}

export function latestDate(dates: readonly (string | undefined)[]): string | undefined {
  return dates
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1);
}
