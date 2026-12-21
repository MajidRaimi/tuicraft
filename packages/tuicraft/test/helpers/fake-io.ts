import type { Exec } from "../../src/features/adapters/types.ts";
import type { Io } from "../../src/features/cli/io.ts";
import { fakeExec } from "./fake-exec.ts";
import { sandboxEnv } from "./sandbox.ts";

export interface FakeIoOptions {
  cwd: string;
  env?: NodeJS.ProcessEnv;
  stdin?: string;
  exec?: Exec;
}

export function fakeIo({ cwd, env = {}, stdin, exec }: FakeIoOptions) {
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = {
    out: (line) => out.push(line),
    err: (line) => err.push(line),
    env: sandboxEnv(env),
    cwd,
    readStdin: async () => stdin ?? "",
    stdinIsTty: stdin === undefined,
    self: ["bun", "tuicraft"],
    exec: exec ?? fakeExec().exec,
  };
  return { io, out, err, output: () => out.join("\n"), errors: () => err.join("\n") };
}
