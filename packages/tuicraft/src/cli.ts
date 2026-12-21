#!/usr/bin/env bun
import { type Io, openCommand, pushCommand, showCommand } from "./features/cli/commands.ts";

const VERSION = "0.0.0";

const HELP = `tuicraft ${VERSION}
Build any live terminal app and open it next to your agent session.

  tuicraft open <app.yaml | name>   open an app in the sidecar
  tuicraft show [name] < app.yaml   open an app from stdin
  tuicraft push <source> <json|->   update a push source in open apps
  tuicraft --version`;

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

function flag(args: string[], name: string): string {
  const index = args.indexOf(`--${name}`);
  const value = index >= 0 ? args[index + 1] : undefined;
  if (!value) throw new Error(`missing --${name}`);
  return value;
}

async function main(argv: string[]): Promise<number> {
  const [command, ...args] = argv;
  const io: Io = {
    out: (line) => process.stdout.write(`${line}\n`),
    err: (line) => process.stderr.write(`${line}\n`),
    env: process.env,
    cwd: process.cwd(),
    readStdin,
    self: [process.execPath, process.argv[1] ?? "tuicraft"],
  };
  switch (command) {
    case "open":
      return openCommand(args, io);
    case "show":
      return showCommand(args, io);
    case "push":
      return pushCommand(args, io);
    case "sidecar": {
      const { runSidecar } = await import("./features/sidecar/main.tsx");
      await runSidecar({
        key: flag(args, "key"),
        adapter: flag(args, "adapter"),
        origin: flag(args, "origin"),
      });
      return -1;
    }
    case "--version":
    case "-v":
      io.out(VERSION);
      return 0;
    default:
      io.out(HELP);
      return command && command !== "help" && command !== "--help" ? 1 : 0;
  }
}

main(process.argv.slice(2)).then(
  (code) => {
    if (code >= 0) process.exit(code);
  },
  (error: Error) => {
    process.stderr.write(`tuicraft: ${error.message}\n`);
    process.exit(1);
  },
);
