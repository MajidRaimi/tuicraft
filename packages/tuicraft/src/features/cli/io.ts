import { exec } from "../../shared/exec.ts";
import type { Exec } from "../adapters/types.ts";

export interface Io {
  out(line: string): void;
  err(line: string): void;
  env: NodeJS.ProcessEnv;
  cwd: string;
  readStdin(): Promise<string>;
  stdinIsTty: boolean;
  self: string[];
  exec: Exec;
}

export type CommandRun = (args: string[], io: Io) => Promise<number>;

export class CliError extends Error {
  override name = "CliError";
}

async function readProcessStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

export function processIo(): Io {
  return {
    out: (line) => process.stdout.write(`${line}\n`),
    err: (line) => process.stderr.write(`${line}\n`),
    env: process.env,
    cwd: process.cwd(),
    readStdin: readProcessStdin,
    stdinIsTty: Boolean(process.stdin.isTTY),
    self: [process.execPath, process.argv[1] ?? "tuicraft"],
    exec,
  };
}
