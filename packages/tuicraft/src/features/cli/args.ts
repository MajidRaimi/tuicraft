import { type ParseArgsOptionsConfig, parseArgs } from "node:util";
import { errorMessage } from "../../shared/errors.ts";
import { CliError } from "./io.ts";

export function parseCommandArgs<const T extends ParseArgsOptionsConfig>(args: string[], options: T) {
  try {
    return parseArgs({ args, options, allowPositionals: true, strict: true });
  } catch (error) {
    throw new CliError(errorMessage(error));
  }
}
