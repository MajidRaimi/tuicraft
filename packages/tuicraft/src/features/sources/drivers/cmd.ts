import { spawn } from "node:child_process";
import type { z } from "zod";
import { toMs } from "../../../shared/duration.ts";
import type { cmdSource } from "../../spec/schema.ts";
import { decode } from "../decode.ts";
import type { SourceDriver } from "../types.ts";

type CmdSpec = z.infer<typeof cmdSource>;

function runOnce(spec: CmdSpec, cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn("sh", ["-c", spec.cmd], { cwd: spec.cwd ?? cwd, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), toMs(spec.timeout, 30_000));
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr.trim().split("\n").pop() || `exited with code ${code}`));
    });
  });
}

export const cmdDriver: SourceDriver<CmdSpec> = (spec, context) => {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const interval = spec.every ? toMs(spec.every, 5_000) : 0;
  const tick = async () => {
    try {
      const output = await runOnce(spec, context.cwd);
      if (!stopped) context.emit(decode(output, spec.parse));
    } catch (error) {
      if (!stopped) context.fail((error as Error).message);
    }
    if (!stopped && interval) timer = setTimeout(tick, interval);
  };
  void tick();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
};
