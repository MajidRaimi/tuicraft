import { basename, extname } from "node:path";
import { parseCommandArgs } from "../args.ts";
import { findApp } from "../find-app.ts";
import { CliError, type CommandRun } from "../io.ts";
import { openAppText } from "../launch.ts";

export const openCommand: CommandRun = async (args, io) => {
  const { positionals } = parseCommandArgs(args, {});
  const ref = positionals[0];
  if (!ref) throw new CliError("tell me which app to open, for example `tuicraft open plan`");
  const found = findApp(ref, io.cwd, io.env);
  if (!found) {
    throw new CliError(
      `no app found for "${ref}"; looked for it as a path, in .tuicraft/apps and in the global apps folder (run \`tuicraft list\`)`,
    );
  }
  return openAppText(found.text, basename(found.path, extname(found.path)), io);
};
