#!/usr/bin/env bun
import { processIo } from "./features/cli/io.ts";
import { runCli } from "./features/cli/router.ts";

runCli(process.argv.slice(2), processIo()).then(
  (code) => {
    if (code >= 0) process.exit(code);
  },
  (error: unknown) => {
    process.stderr.write(`tuicraft: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  },
);
