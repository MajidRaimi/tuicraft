import { toMs } from "../../../shared/duration.ts";
import type { CmdSourceSpec } from "../../spec/schema.ts";
import { decode } from "../decode.ts";
import { spawnShell, stopShell } from "../shell.ts";
import type { SourceDriver } from "../types.ts";
import { poll } from "./poll.ts";

const DEFAULT_TIMEOUT_MS = 30_000;

function lastLine(text: string): string {
  return text.trim().split("\n").pop() ?? "";
}

function runOnce(spec: CmdSourceSpec, cwd: string, signal: AbortSignal): Promise<string> {
  return new Promise((done, reject) => {
    const child = spawnShell(spec.cmd, cwd, spec.cwd);
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const stop = () => stopShell(child);
    const timer = setTimeout(
      () => {
        timedOut = true;
        stop();
      },
      toMs(spec.timeout, DEFAULT_TIMEOUT_MS),
    );
    signal.addEventListener("abort", stop, { once: true });
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      if (code === 0) done(stdout);
      else if (timedOut) reject(new Error(`timed out after ${spec.timeout ?? "30s"}`));
      else reject(new Error(lastLine(stderr) || `exited with code ${code}`));
    });
  });
}

export const cmdDriver: SourceDriver<CmdSourceSpec> = (spec, context) =>
  poll(
    async (signal) => decode(await runOnce(spec, context.cwd, signal), spec.parse),
    spec.every ? toMs(spec.every, 5_000) : 0,
    context,
  );
