import { parseCommandArgs } from "../args.ts";
import { type AppScope, type CatalogEntry, catalogDirs, listApps } from "../catalog.ts";
import type { CommandRun, Io } from "../io.ts";

const SCOPE_LABELS: Record<AppScope, string> = { project: "Project apps", global: "Global apps" };

function formatRows(entries: CatalogEntry[]): string[] {
  const nameWidth = Math.max(...entries.map((entry) => entry.name.length));
  return entries.map((entry) => {
    const status = entry.valid ? `ok    ${entry.title ?? ""}` : `error ${entry.problem ?? ""}`;
    return `  ${entry.name.padEnd(nameWidth)}  ${status}`;
  });
}

function printScope(scope: AppScope, dir: string, entries: CatalogEntry[], io: Io): void {
  io.out(`${SCOPE_LABELS[scope]} (${dir})`);
  if (!entries.length) {
    io.out("  none yet");
    return;
  }
  for (const row of formatRows(entries)) io.out(row);
}

export const listCommand: CommandRun = async (args, io) => {
  const { values } = parseCommandArgs(args, { json: { type: "boolean" } });
  const entries = listApps(io.cwd, io.env);
  if (values.json) {
    io.out(JSON.stringify(entries, null, 2));
    return 0;
  }
  const dirs = catalogDirs(io.cwd, io.env);
  for (const scope of Object.keys(dirs) as AppScope[]) {
    printScope(
      scope,
      dirs[scope],
      entries.filter((entry) => entry.scope === scope),
      io,
    );
  }
  if (!entries.length) io.out("Create one with: tuicraft new <name>");
  return 0;
};
