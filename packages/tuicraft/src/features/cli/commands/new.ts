import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { globalAppsDir, projectAppsDir } from "../../../shared/paths.ts";
import { parseCommandArgs } from "../args.ts";
import { CliError, type CommandRun } from "../io.ts";
import { APP_NAME_PATTERN, starterApp } from "../starter.ts";

export const newCommand: CommandRun = async (args, io) => {
  const { positionals, values } = parseCommandArgs(args, {
    global: { type: "boolean" },
    force: { type: "boolean" },
  });
  const name = positionals[0];
  if (!name) throw new CliError("give the app a name, for example `tuicraft new deploy-watch`");
  if (!APP_NAME_PATTERN.test(name)) {
    throw new CliError(`"${name}" is not a valid app name; use letters, digits, - and _`);
  }
  const dir = values.global ? globalAppsDir(io.env) : projectAppsDir(io.cwd);
  const path = join(dir, `${name}.yaml`);
  if (existsSync(path) && !values.force) {
    throw new CliError(`${path} already exists; pass --force to overwrite it`);
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(path, starterApp(name));
  const shown = values.global ? path : relative(io.cwd, path);
  io.out(`created ${shown}`);
  io.out(`edit it, then run: tuicraft open ${name}`);
  return 0;
};
