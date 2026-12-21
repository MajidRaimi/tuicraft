import { parseCommandArgs } from "../args.ts";
import { CliError, type CommandRun } from "../io.ts";

function required(value: string | undefined, flag: string): string {
  if (!value) throw new CliError(`missing --${flag}; the sidecar is started by \`tuicraft open\``);
  return value;
}

export const sidecarCommand: CommandRun = async (args) => {
  const { values } = parseCommandArgs(args, {
    key: { type: "string" },
    adapter: { type: "string" },
    origin: { type: "string" },
  });
  const { runSidecar } = await import("../../sidecar/main.tsx");
  const started = await runSidecar({
    key: required(values.key, "key"),
    adapter: required(values.adapter, "adapter"),
    origin: required(values.origin, "origin"),
  });
  return started ? -1 : 0;
};
