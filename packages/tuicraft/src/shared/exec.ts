import { execFile } from "node:child_process";
import type { Exec, ExecResult } from "../features/adapters/types.ts";

export const exec: Exec = (command, args) =>
  new Promise<ExecResult>((resolve) => {
    execFile(command, args, { maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error && typeof error.code === "string") {
        resolve({ stdout: "", stderr: `${command}: ${error.message}`, code: 127 });
        return;
      }
      const code = error ? (typeof error.code === "number" ? error.code : 1) : 0;
      resolve({ stdout: String(stdout), stderr: String(stderr), code });
    });
  });
