import { readFileSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { isFile } from "../../../shared/fs.ts";
import { parseCommandArgs } from "../args.ts";
import { CliError, type CommandRun, type Io } from "../io.ts";
import { openAppText } from "../launch.ts";

interface ShowInput {
  text: string;
  name: string;
}

const PATH_LIKE = /[/\\]|\.(ya?ml|json)$/i;

async function fromStdin(io: Io, name: string): Promise<ShowInput> {
  if (io.stdinIsTty) {
    throw new CliError("pipe an app spec on stdin, for example `tuicraft show - < app.yaml`, or pass a file");
  }
  const text = await io.readStdin();
  if (!text.trim()) throw new CliError("stdin was empty; pipe an app spec in YAML or JSON");
  return { text, name };
}

async function readInput(
  target: string | undefined,
  nameFlag: string | undefined,
  io: Io,
): Promise<ShowInput> {
  if (target === undefined || target === "-") return fromStdin(io, nameFlag ?? "show");
  const path = resolve(io.cwd, target);
  if (isFile(path))
    return { text: readFileSync(path, "utf8"), name: nameFlag ?? basename(path, extname(path)) };
  if (PATH_LIKE.test(target)) throw new CliError(`no file at ${target}`);
  return fromStdin(io, nameFlag ?? target);
}

export const showCommand: CommandRun = async (args, io) => {
  const { positionals, values } = parseCommandArgs(args, { name: { type: "string" } });
  const input = await readInput(positionals[0], values.name, io);
  return openAppText(input.text, input.name, io);
};
