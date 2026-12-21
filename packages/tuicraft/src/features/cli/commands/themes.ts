import { formatThemeList } from "../../themes/preview.ts";
import { listThemes } from "../../themes/registry.ts";
import { loadUserThemes } from "../../themes/user-themes.ts";
import { parseCommandArgs } from "../args.ts";
import type { CommandRun } from "../io.ts";

export const themesCommand: CommandRun = async (args, io) => {
  parseCommandArgs(args, {});
  const { issues } = loadUserThemes(io.cwd, io.env);
  io.out(formatThemeList(listThemes()));
  for (const issue of issues) io.err(`skipped theme ${issue.file}: ${issue.message}`);
  io.out("");
  io.out("Set one in an app with `theme: <id>`.");
  return 0;
};
