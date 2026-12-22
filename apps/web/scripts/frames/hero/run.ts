import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const HERE = import.meta.dirname;
const MODE = "dark";

class FramesError extends Error {
  override name = "FramesError";
}

function step(args: string[]): void {
  const result = Bun.spawnSync(["bun", ...args], { stdout: "inherit", stderr: "inherit" });
  if (result.exitCode !== 0) throw new FramesError(`bun ${args.join(" ")} exited with ${result.exitCode}`);
}

const { values } = parseArgs({ options: { cli: { type: "string" } } });
const raw = join(tmpdir(), `tuicraft-hero-raw-${MODE}`);
const cliArgs = values.cli ? ["--cli", values.cli] : [];
step([join(HERE, "record.ts"), "--mode", MODE, "--raw", raw, ...cliArgs]);
step([join(HERE, "build.ts"), "--raw", raw]);
rmSync(raw, { recursive: true, force: true });
